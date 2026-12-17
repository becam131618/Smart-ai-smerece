"""Chạy với bản preview ở cổng 4173."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    p.set_default_timeout(5000)
    p.goto("http://localhost:4173")
    dock = p.locator(".dock button")
    dock.nth(2).tap()
    p.get_by_text("Soạn nội dung",exact=True).nth(1).tap()
    assert p.locator("select").first.input_value()=="SP002"
    p.get_by_text("Tạo bản nháp",exact=True).tap()
    edit=p.locator("#preview textarea")
    original=edit.input_value()
    edit.fill("Đang sửa trên iPhone")
    dock.nth(1).tap()
    p.get_by_text("Báo cáo nghiên cứu ·",exact=False).tap()
    p.get_by_text("Xem báo cáo mẫu").tap()
    p.get_by_text("Duyệt ý tưởng và tạo nháp").first.tap()
    p.get_by_text("Mở bản nháp TikTok").first.tap()
    p.locator("#preview h2").get_by_text("Kịch bản TikTok",exact=False).wait_for()
    p.locator("button.item").last.tap()
    assert edit.input_value()=="Đang sửa trên iPhone"
    p.reload()
    dock.nth(3).tap()
    assert edit.input_value()=="Đang sửa trên iPhone"
    p.once("dialog",lambda d:d.accept())
    p.get_by_text("Bỏ chỉnh sửa",exact=True).tap()
    assert edit.input_value()==original
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    print("RESUME PASS")
