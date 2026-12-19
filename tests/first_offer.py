"""Hồ sơ tự ghi nhận, nguồn mô phỏng và bài Shopee đầu tiên trên điện thoại."""
import shutil
from playwright.sync_api import sync_playwright

photo = "https://down-vn.img.susercontent.com/file/1"
csv = ("Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate\n"
       f"12,34,Đèn đọc sách,125000,{photo},https://shopee.vn/product/12/34,10%")

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(8000)
    p.route("https://*/**",lambda r:r.abort())
    p.route(photo,lambda r:r.fulfill(path="public/icon-192.png"))
    p.goto("http://localhost:4173")
    def tap(label):
        p.get_by_text(label,exact=True).first.tap()
    tap("Bắt đầu trên điện thoại")
    tap("Bắt đầu với Shopee Affiliate →")
    with p.expect_file_chooser() as fc:
        tap("Chọn tệp sản phẩm")
    fc.value.set_files({"name":"offers.csv","mimeType":"text/csv","buffer":csv.encode()})
    tap("Duyệt vào kho")
    tap("Xác nhận lưu kho")
    tap("Kiểm tra hoa hồng · SH-12-34")
    box=p.locator("#first-offer")
    box.get_by_text("Soạn với liên kết gốc").wait_for()
    tap("Shopee · Chưa đăng ký")
    p.get_by_label("Tiến độ Shopee").select_option(label="Đã được duyệt")
    box.get_by_label("Gắn liên kết Shopee Affiliate").check()
    link=box.get_by_label("Liên kết tiếp thị Shopee")
    link.fill("https://shopee.vn/product/12/35?ref=test")
    verified=box.locator("[name=verified]")
    verified.check()
    tap("Lưu liên kết và tạo bản nháp")
    box.get_by_text("Kiểm tra liên kết tiếp thị Shopee.",exact=False).wait_for()
    link.fill("https://s.shopee.vn/test")
    assert not verified.is_checked()
    assert "12.500" in box.inner_text()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    verified.check()
    tap("Lưu liên kết và tạo bản nháp")
    preview=p.locator("#preview")
    preview.get_by_text("Bài Facebook · SH-12-34",exact=True).wait_for()
    assert "https://s.shopee.vn/test" in preview.inner_text()
    assert "hoa hồng" in preview.inner_text()
    p.goto("http://localhost:4173/#shopee-affiliate")
    p.reload()
    box.get_by_text("Mở lại bản nháp khớp sản phẩm").tap()
    preview.get_by_text("Bài Facebook · SH-12-34",exact=True).wait_for()
    print("FIRST OFFER PASS")
