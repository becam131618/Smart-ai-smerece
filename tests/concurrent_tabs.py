"""Thẻ cũ không được ghi đè kho và vẫn có thể xuất phần chưa lưu."""
import json
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    ctx = browser.new_context(
        viewport={"width": 360, "height": 800},
        is_mobile=True,
        has_touch=True,
        service_workers="block",
    )
    first, second = ctx.new_page(), ctx.new_page()
    for page in [first, second]:
        page.set_default_timeout(7000)
        page.goto("http://localhost:4173/#noi-dung")
        page.get_by_text("Thư viện (0)").wait_for()

    first.get_by_text("Tạo bản nháp", exact=True).tap()
    first.get_by_text("Đã lưu trên thiết bị").wait_for()
    second.get_by_title("Đổi giao diện").tap()
    second.locator(".toast").filter(has_text="thẻ khác").wait_for()
    first.reload()
    first.get_by_text("Thư viện (1)").wait_for()

    second.get_by_title("Menu").tap()
    second.locator("aside").get_by_text("Cài đặt và kết nối").tap()
    assert second.get_by_label("Nhập sao lưu JSON").is_disabled()
    with second.expect_download() as download:
        second.get_by_text("Xuất sao lưu", exact=True).tap()
    local = json.loads(download.value.path().read_text())
    assert local["dark"] and not local["drafts"]

    second.goto("http://localhost:4173/#noi-dung")
    second.reload()
    second.get_by_text("Thư viện (1)").wait_for()
    second.get_by_title("Đổi giao diện").tap()
    second.get_by_text("Đã lưu trên thiết bị").wait_for()
    print("TABS PASS")
