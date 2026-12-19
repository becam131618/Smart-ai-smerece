"""Kiểm tra trên trình duyệt cô lập, không gửi dữ liệu ra ngoài."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":360,"height":800}, has_touch=True,
                            is_mobile=True, service_workers="block")
    page.set_default_timeout(8000)
    page.route("https://*/**",lambda route:route.abort())
    page.goto("http://localhost:4173/#bao-cao")
    box = page.locator(".performance")
    box.get_by_text("Chưa có đơn Affiliate",exact=False).wait_for()
    page.get_by_text("Ghi đơn",exact=True).tap()
    for name,value in dict(ref="TEST1",item="Kiểm thử",amount="100000",commission="12000").items():
        page.locator(f".modal [name={name}]").fill(value)
    page.locator("[name=status]").select_option(label="Hoàn tất")
    page.get_by_text("Lưu đơn",exact=True).tap()
    box.locator("strong",has_text="Đối chiếu kho").wait_for()
    box.locator("select").select_option(label="Đối chiếu kho")
    box.locator("summary").tap()
    box.get_by_text("Mở đơn TEST1").tap()
    page.locator(".modal [name=cost]").fill("2000")
    page.get_by_text("Lưu đơn",exact=True).tap()
    box.get_by_text("10.000 ₫",exact=True).wait_for()
    page.reload()
    box.get_by_text("10.000 ₫",exact=True).wait_for()
    box.locator("summary").tap()
    for w in [320,360,430]:
        page.set_viewport_size({"width":w,"height":800})
        page.get_by_title("Đổi giao diện").tap()
        assert page.evaluate("document.documentElement.scrollWidth")<=w
    page.locator("input[type=month]").first.fill("2001-01")
    box.get_by_text("Chưa có đơn Affiliate",exact=False).wait_for()
    page.goto("http://localhost:4173/")
    page.reload()
    def tap(label):
        page.get_by_text(label,exact=True).first.tap()
    tap("Bắt đầu trên điện thoại")
    tap("Bắt đầu với Shopee Affiliate →")
    with page.expect_file_chooser() as fc:
        tap("Chọn tệp sản phẩm")
    csv = ("Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate\n"
           "12,34,Đèn thử,125000,https://down-vn.img.susercontent.com/file/1,https://shopee.vn/product/12/34,10%")
    fc.value.set_files({"name":"offers.csv","mimeType":"text/csv","buffer":csv.encode()})
    tap("Duyệt vào kho")
    tap("Xác nhận lưu kho")
    page.get_by_text("Kiểm tra hoa hồng · SH-12-34").wait_for()
    page.goto("http://localhost:4173/#bao-cao")
    page.reload()
    box.locator("summary").tap()
    box.get_by_text("Mở đơn TEST1").tap()
    page.locator(".modal [name=item]").fill("SH-12-34 · Đèn thử")
    tap("Lưu đơn")
    box.locator("strong",has_text="Theo dõi").wait_for()
    page.set_viewport_size({"width":320,"height":800})
    assert page.evaluate("document.documentElement.scrollWidth")<=320
    box.get_by_text("Mở trong Văn phòng AI →").tap()
    page.locator(".team-board").get_by_text("Phân công 7 nhân viên").wait_for()
    browser.close()
