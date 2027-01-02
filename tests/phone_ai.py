"""Chạy sau pnpm run build trên Linux, giả lập Tailscale và Ollama."""
import os, shutil, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from local_ai import Mock, HTTPServer, Thread

with tempfile.TemporaryDirectory() as folder, HTTPServer(('127.0.0.1',11434), Mock) as server, sync_playwright() as pw:
    cli = Path(folder)/'tailscale'
    cli.write_text("""#!/bin/sh
echo '{"BackendState":"Running","Self":{"DNSName":"pc.test.ts.net."}}'
""")
    cli.chmod(0o700)
    Thread(target=server.handle_request,daemon=True).start()
    proc=subprocess.Popen(['node','server/local.mjs','--phone'],stdout=subprocess.PIPE,text=True,
                          env=dict(os.environ,PATH=folder+os.pathsep+os.environ['PATH'],OLLAMA_MODEL="mock"))
    try:
        token=next(line for line in proc.stdout if 'Mã ghép' in line).split()[-1]
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
        p=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
        p.set_default_timeout(6000)
        def proxy(route):
            dest="http://127.0.0.1:4317"+urlsplit(route.request.url).path
            response=route.fetch(url=dest,headers=route.request.headers)
            route.fulfill(response=response)
        p.route("https://pc.test.ts.net/**",proxy)
        p.goto("https://pc.test.ts.net/")
        p.locator(".mobile").tap()
        p.locator("nav button").nth(4).tap()
        p.get_by_text("Tạo bản nháp",exact=True).tap()
        code=p.get_by_label("Mã ghép nối trên laptop")
        submit=p.get_by_text("Biên tập với Ollama",exact=True)
        code.fill("wrong")
        submit.tap()
        p.get_by_text("Kiểm tra mã ghép nối",exact=False).wait_for()
        code.fill(token)
        submit.tap()
        p.get_by_text("Dùng đề xuất",exact=True).tap()
        assert p.locator("#preview textarea").input_value()=="Đề xuất thử nghiệm"
        assert p.evaluate("document.documentElement.scrollWidth")<=360
        print("PHONE MOCK PASS")
    finally:
        proc.terminate()
        proc.wait()
