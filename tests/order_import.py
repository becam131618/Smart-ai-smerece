"""Đối chiếu Shopee trong trình duyệt cô lập, dùng CSV kiểm thử cục bộ."""
import shutil
from playwright.sync_api import sync_playwright

header = "Mã đơn hàng,Ngày đặt hàng,Tên sản phẩm,Giá trị đơn hàng,Hoa hồng,Trạng thái hoa hồng"
row = "TEST01,12/03/2025,Sản phẩm kiểm thử,100000,12500,Chờ xác nhận"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":800}, is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    errors = []
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.route("https://*/**",lambda r:r.abort())
    p.goto("http://localhost:4173/#bao-cao")
    box = p.locator(".order-import")
    def tap(label):
        box.get_by_text(label,exact=True).tap()
    def upload(text):
        box.locator("input[type=file]").set_input_files({"name":"test.csv","mimeType":"text/csv","buffer":text.encode()})
    def commit():
        p.once("dialog",lambda d:d.accept())
        tap("Ghi 1 đơn vào sổ")
        p.get_by_text("Đã lưu trên thiết bị").wait_for()
    tap("Nhập báo cáo Shopee Affiliate")
    upload(header+"\n"+row+"\n"+row.replace("TEST01","ERR").replace("12500","-250"))
    box.get_by_text("1 mới · 0 thay đổi · 1 bỏ qua").wait_for()
    tap("Chỉ xem dòng bỏ qua")
    assert "ERR" in box.inner_text() and "TEST01" not in box.inner_text()
    tap("Hiện tất cả")
    tap("Chọn tất cả đơn mới")
    p.once("dialog",lambda d:d.dismiss())
    tap("Ghi 1 đơn vào sổ")
    assert p.locator("article").count()==0
    commit()
    p.reload()
    tap("Nhập báo cáo Shopee Affiliate")
    upload(header+"\n"+row)
    box.get_by_text("Đã có trong sổ, không đổi.").wait_for()
    upload(header+",Net Commission,Mã chiến dịch\n"+row.replace("Chờ xác nhận","Hoàn tất")+",11250,Test-01")
    box.get_by_text("Chọn cột riêng cho Hoa hồng.").wait_for()
    box.get_by_role("combobox",name="Hoa hồng",exact=True).select_option("net commission")
    tap("Xem trước theo cột đã chọn")
    box.get_by_label("Cập nhật TEST01").check()
    assert "11.250 ₫" in box.inner_text()
    assert "Chiến dịch Test-01" in box.inner_text()
    for w in (320,360,430):
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    commit()
    p.reload()
    p.locator("article").first.get_by_text("Shopee CSV",exact=False).wait_for()
    assert p.locator("article").count()==1
    assert "11.250 ₫ (chưa nhận)" in p.locator("article").inner_text()
    assert "11.250 ₫" in p.locator(".finance .row").filter(has_text="Chưa nhận").inner_text()
    p.get_by_text("Sửa đơn",exact=True).tap()
    ref=p.locator(".modal [name=ref]")
    assert not ref.is_editable()
    p.locator(".modal [name=cost]").fill("550")
    p.get_by_text("Lưu đơn",exact=True).tap()
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    p.reload()
    tap("Nhập báo cáo Shopee Affiliate")
    upload(header+"\n"+row.replace("Chờ xác nhận","Hoàn tất").replace("12500","11250"))
    box.get_by_text("Đã có trong sổ, không đổi.").wait_for()
    assert p.locator("article").count()==1
    assert "10.700 ₫" in p.locator(".performance").inner_text()
    assert p.locator("#campaign-comparison select").input_value()=="Test-01"
    assert not errors,errors
    print("ORDER IMPORT PASS")
