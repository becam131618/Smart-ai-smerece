"""Kiểm thử chạm từ báo cáo đến chiến dịch, chỉ dùng mẫu nội bộ."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780}, is_mobile=True, has_touch=True)
    p.set_default_timeout(5000)
    p.goto("http://localhost:4173")
    def tap(text):
        p.get_by_text(text, exact=True).first.tap()

    p.locator(".dock button").nth(1).tap()
    tap("Quét thử 3 mẫu")
    tap("+ Lưu vào kho")
    p.get_by_text("Mô phỏng · 2 ứng viên mới").wait_for()
    p.get_by_text("Báo cáo nghiên cứu ·",exact=False).tap()
    tap("Xem báo cáo mẫu")
    cost = p.get_by_label("Chi phí dự kiến mỗi đơn")
    cost.fill("10.000")
    p.get_by_text("Chỉ nhập chữ số",exact=False).wait_for()
    cost.fill("44250")
    tap("Tạm hoãn")
    p.locator("article").get_by_text("Tai nghe thể thao · DEMO-01").wait_for()
    cost.fill("10000")
    tap("Đáng thử")
    assert p.locator("article").count()==1
    tap("Xem lại phiếu chấm")
    assert p.locator(".modal [name=now]").input_value()=="1100"
    tap("Hủy")
    assert p.evaluate("document.documentElement.scrollWidth") <= 360
    tap("Mở chiến dịch cho DEMO-01 →")
    assert p.get_by_label("Sản phẩm chiến dịch").input_value()=="DEMO-01"
    p.get_by_text("Tạo 4 bản nháp",exact=True).wait_for()
    assert p.get_by_text("Kịch bản TikTok · Mở nháp",exact=True).count()==0
    tap("Tạo 4 bản nháp")
    p.get_by_text("Kịch bản TikTok · Mở nháp",exact=True).wait_for()
    print("OPPORTUNITIES PASS")
