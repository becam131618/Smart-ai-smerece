from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,
                   permissions=["clipboard-read","clipboard-write"])
    p.set_default_timeout(5000)
    p.goto("http://localhost:4173")
    def tap(text):
        p.get_by_text(text, exact=True).tap()
    dock = p.locator(".dock button")
    dock.nth(1).tap()
    p.get_by_text("Báo cáo nghiên cứu ·",exact=False).tap()
    tap("Xem báo cáo mẫu")
    tap("Phân tích cùng ChatGPT")
    tap("Sao chép yêu cầu")
    p.get_by_text("Đã sao chép.",exact=False).wait_for()
    assert "Dữ liệu mô phỏng" in p.evaluate("navigator.clipboard.readText()")
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    dock.nth(3).tap()
    tap("Tạo bản nháp")
    tap("Biên tập cùng ChatGPT")
    tap("Sao chép yêu cầu")
    p.get_by_text("Đã sao chép.",exact=False).wait_for()
    assert p.locator("#preview a").get_attribute("href")=="https://chatgpt.com/"
    answer=p.get_by_label("3. Dán bản sửa từ ChatGPT")
    answer.fill("https://example.org")
    assert p.get_by_text("Dùng bản sửa",exact=True).is_disabled()
    answer.fill("Nội dung thử")
    tap("Dùng bản sửa")
    assert p.locator("#preview textarea").first.input_value()=="Nội dung thử"
    tap("Lưu chỉnh sửa")
    p.get_by_text("Duyệt nội dung",exact=True).wait_for()
    print("ASSIST PASS")
