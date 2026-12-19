"""Đối chiếu tiếp thị, thử sửa liên kết và mở báo cáo theo đúng mã."""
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
    def marketing():
        p.locator(".mobile").tap()
        p.locator("nav button").nth(5).tap()
    marketing()
    form=p.locator("#affiliate-form")
    form.locator("select").select_option("SH-12-34")
    form.locator("[name=network]").fill("Shopee")
    link=form.locator("[name=url]")
    link.fill("https://shopee.vn/product/12/35?ref=test")
    tap("Kiểm tra trước khi lưu")
    p.get_by_text("Mã trên liên kết khác",exact=False).wait_for()
    assert not p.get_by_text("Chọn SH-12-34",exact=True).count()
    link.fill("https://shopee.vn/product/12/34?ref=test")
    tap("Kiểm tra trước khi lưu")
    tap("Chọn SH-12-34")
    p.once("dialog",lambda d:d.accept())
    tap("Áp dụng (1)")
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    p.goto("http://localhost:4173/#marketing")
    p.reload()

    box=p.locator("#link-check")
    def inspect(status):
        box.get_by_text(status,exact=True).first.tap()
        box.locator(".item").first.tap()
    inspect("Khớp mã")
    assert "SH-12-34" in box.inner_text()
    p.get_by_title("Đổi giao diện").tap()
    for width in [320,360,430]:
        p.set_viewport_size({"width":width,"height":800})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
        if width==360:box.screenshot(path="/tmp/link74.png")
    tap("Sửa liên kết")
    assert form.locator("select").input_value()=="SH-12-34"
    link.fill("https://vn.shp.ee/test")
    tap("Kiểm tra trước khi lưu")
    tap("Chọn SH-12-34")
    dialogs=[]
    def confirm(d):
        dialogs.append(d.message)
        d.accept()
    p.once("dialog",confirm)
    tap("Áp dụng (1)")
    assert "chưa đủ mã" in dialogs[0]
    inspect("Cần đối chiếu")
    tap("Báo cáo sản phẩm")
    assert "SH-12-34" in p.locator("main").inner_text()
    print("LINK CHECK PASS")
