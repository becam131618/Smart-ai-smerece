"""Theo dõi khách từ bài đã duyệt và quay lại tư vấn trên điện thoại."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6500)
    def tap(label):
        p.get_by_text(label,exact=True).first.tap()
    p.goto("http://localhost:4173/#noi-dung")
    tap("Tạo bản nháp")
    tap("Duyệt nội dung")
    tap("Thử tư vấn từ bài này")
    tap("Lưu tóm tắt & hẹn chăm sóc")
    form=p.locator(".modal")
    assert "Lưu nguồn bài" in form.inner_text()
    form.locator("[name=name]").fill("Khách thử")
    form.locator("[name=budget]").fill("300000")
    form.locator("[name=follow]").fill("2025-01-01")
    tap("Lưu hồ sơ mới")
    tap("← Xưởng nội dung")
    p.reload()
    tap("Hồ sơ từ bài này (1) · 1 đến hẹn")
    tap("Khách thử")
    p.get_by_text("Xem nội dung bài",exact=True).wait_for()
    assert "vượt ngân sách" in p.locator(".article-context").inner_text()
    assert not p.locator(".article-context a").count()
    for width in [320,360,430]:
        p.set_viewport_size({"width":width,"height":790})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    tap("Cuộc trò chuyện mới")
    assert not p.locator(".article-context").count()
    assert not p.locator(".session-summary").count()
    print("CARE PASS")
