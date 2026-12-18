"""Tạo, duyệt và xuất bộ văn bản trên điện thoại."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":360,"height":800}, has_touch=True, is_mobile=True,service_workers="block")
    page.set_default_timeout(5500)
    page.goto("http://localhost:4173/#noi-dung")
    def tap(name):
        page.get_by_text(name,exact=True).first.tap()
    tap("Trọn bộ 7 mục")
    page.locator("[name=feature]").fill("Điểm thử")
    tap("Tạo bộ 7 bản nháp")
    nav=page.locator(".pack-review")
    nav.get_by_text("Đã duyệt 0/7 mục").wait_for()
    for width in [320,360,430]:
        page.set_viewport_size({"width":width,"height":800})
        assert page.evaluate("document.documentElement.scrollWidth")<=width
    page.get_by_title("Đổi giao diện").tap()
    editor=page.locator("#preview textarea").first
    editor.fill("Bản sửa đang làm")
    buttons=nav.locator("button")
    buttons.nth(1).tap()
    buttons.first.tap()
    assert editor.input_value()=="Bản sửa đang làm"
    tap("Lưu chỉnh sửa")
    for i in range(7):
        buttons.nth(i).tap()
        tap("Duyệt nội dung")
    page.reload()
    nav.get_by_text("Đã duyệt 7/7 mục").wait_for()
    with page.expect_download() as result:
        tap("Tải bộ nội dung (.txt)")
    text=result.value.path().read_text(encoding="utf-8-sig")
    assert "Bản sửa đang làm" in text and "Câu lệnh tạo video" in text
    editor.fill("Thay đổi")
    assert "Tải bộ nội dung" not in nav.inner_text()
    print("PACK PASS")
