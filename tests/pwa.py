from playwright.sync_api import sync_playwright
import shutil
import sys

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    context = b.new_context(viewport={"width":390, "height":844},is_mobile=True,has_touch=True)
    p = context.new_page()
    p.set_default_timeout(8000)
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:4173/')
    p.wait_for_selector("h1")
    p.wait_for_function("!!navigator.serviceWorker.controller")
    p.evaluate("document.fonts.ready")
    p.screenshot(path="/tmp/pwa-home.png")
    p.locator('.dock button').nth(2).click()
    p.get_by_title("Sửa",exact=True).first.click()
    p.locator('input[type=file]').set_input_files('public/icon-192.png')
    p.wait_for_selector("form img.thumb")
    p.get_by_text("Lưu sản phẩm",exact=True).click()
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    context.set_offline(True)
    p.reload()
    p.wait_for_selector("h1")
    p.locator('.dock button').nth(2).click()
    p.wait_for_selector("img.thumb")
    assert p.locator("img.thumb").first.evaluate("e=>e.naturalWidth") == 192
    assert p.evaluate("document.documentElement.scrollWidth") <=390
    p.get_by_title("Sửa",exact=True).first.click()
    p.get_by_text("Gỡ ảnh").click()
    p.get_by_text("Lưu sản phẩm").click()
    assert p.locator("img.thumb").count()==0
    print("PWA PASS")
