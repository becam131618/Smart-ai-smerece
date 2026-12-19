"""Hai trình duyệt độc lập, máy chủ thật và chuyển tiếp Tailscale giả lập."""
from pathlib import Path
from urllib.parse import urlsplit
import shutil, tempfile, os, subprocess
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    cli=Path(folder)/"tailscale"
    cli.write_text('#!/bin/sh\necho \'{"BackendState":"Running","Self":{"DNSName":"pc.test.ts.net."}}\'\n')
    cli.chmod(0o700)
    proc=subprocess.Popen(["node","server/local.mjs","--phone"],stdout=subprocess.PIPE,text=True,
        env=dict(os.environ,HOME=folder,PATH=folder+os.pathsep+os.environ["PATH"]))
    try:
        token=next(line for line in proc.stdout if "Mã ghép" in line).split()[-1]
        b=pw.chromium.launch(executable_path=shutil.which("chromium"))
        password="Mật khẩu thử nghiệm"
        def proxy(route):
            path=urlsplit(route.request.url).path
            if path=="/api/sync":
                assert password not in route.request.post_data
                assert "products" not in route.request.post_data
            route.fulfill(response=route.fetch(url="http://127.0.0.1:4317"+path,headers=route.request.headers))
        def start(private=True):
            p=b.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
            p.set_default_timeout(7000)
            p.route("https://pc.test.ts.net/**",proxy)
            p.on("dialog",lambda d:d.accept())
            p.goto(("https://pc.test.ts.net/" if private else "http://localhost:4173/")+"#dong-bo")
            p.get_by_label("Mật khẩu mã hóa riêng").fill(password)
            if private:
                p.get_by_label("Mã ghép nối từ laptop").fill(token)
            else:
                assert not p.get_by_text("Kiểm tra bản chung").count()
            assert p.evaluate("document.documentElement.scrollWidth")<=360
            return p
        def tap(p,text):
            p.get_by_text(text,exact=True).first.tap()
        public=start(False)
        public.get_by_title("Đổi giao diện").tap()
        with public.expect_download() as result:
            tap(public,"Tải sao lưu mã hóa")
        phone=start()
        phone.get_by_label("Đọc tệp mã hóa").set_input_files(result.value.path())
        tap(phone,"Thay dữ liệu thiết bị này")
        phone.locator(".dark").wait_for()
        phone.get_by_label("Mật khẩu mã hóa riêng").fill(password)
        phone.get_by_label("Mã ghép nối từ laptop").fill(token)
        laptop=start()
        for device in [phone,laptop]:
            tap(device,"Kiểm tra bản chung")
            device.get_by_text("Chưa có bản chung",exact=True).wait_for()
        tap(phone,"Gửi bản này lên laptop")
        phone.get_by_text("Đã lưu bản chung số 1",exact=False).wait_for()
        tap(laptop,"Gửi bản này lên laptop")
        laptop.get_by_text("Bản chung vừa thay đổi",exact=False).wait_for()
        tap(laptop,"Kiểm tra bản chung")
        tap(laptop,"Thay dữ liệu thiết bị này")
        laptop.locator(".dark").wait_for()
        laptop.reload()
        laptop.locator(".dark").wait_for()
        assert laptop.get_by_label("Mật khẩu mã hóa riêng").input_value()==""
        assert laptop.get_by_label("Mã ghép nối từ laptop").input_value()==""
        print("SYNC PASS")
    finally:
        proc.terminate()
        proc.wait()
