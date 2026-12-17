from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    p.set_default_timeout(5000)
    p.goto("http://localhost:4173")
    def marketing():
        p.locator(".mobile").tap()
        p.locator("nav button").nth(5).tap()
    def tap(text):
        p.get_by_text(text,exact=True).tap()
    marketing()
    tap("Tạo chiến dịch")
    p.get_by_label("Sản phẩm chiến dịch").select_option("SP002")
    tap("Tạo 4 bản nháp")
    tap("YouTube Shorts · Mở nháp")
    p.locator("#preview h2").get_by_text("YouTube Shorts · SP002").wait_for()
    tap("Duyệt nội dung")
    tap("← Marketing")
    tap("Thêm vào lịch mô phỏng")
    p.get_by_text("Chờ duyệt ·",exact=False).first.wait_for()
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    p.reload()
    marketing()
    p.get_by_text("YouTube Shorts · Đã duyệt").wait_for()
    assert p.get_by_text("Thêm vào lịch mô phỏng").count()==0
    print("CAMPAIGN PASS")
