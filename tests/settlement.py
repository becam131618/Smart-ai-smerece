"""Kiểm tra tiền thực nhận với sổ cô lập, không gửi dữ liệu ra ngoài."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    p.route("https://*/**",lambda r:r.abort())
    p.goto("http://localhost:4173/#bao-cao")
    source=p.locator(".order-import")
    panel=p.locator("#settlement")
    receipts=p.locator("#receipt-import")
    def upload(box,text):
        box.locator("input[type=file]").set_input_files(dict(name="test.csv",mimeType="text/csv",buffer=text.encode()))
    source.get_by_text("Nhập báo cáo Shopee Affiliate").tap()
    statuses=["Hoàn tất","Hoàn tất","Chờ xác nhận","Đã hủy","Hoàn trả"]
    upload(source,"Mã đơn hàng,Ngày đặt hàng,Tên sản phẩm,Giá trị đơn hàng,Hoa hồng,Trạng thái hoa hồng\n"+"\n".join(f"QA{i},12/03/2025,Đèn,100000,12000,{s}" for i,s in enumerate(statuses)))
    source.get_by_text("Chọn tất cả đơn mới").tap()
    p.once("dialog",lambda d:d.accept())
    source.get_by_text("Ghi 5 đơn vào sổ").tap()
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    p.reload()
    panel.get_by_text("Chờ thanh toán · 2").tap()
    assert panel.get_by_text("Xem đơn").count()==2
    receipts.locator("summary").tap()
    file="Mã đơn hàng,Hoa hồng thực nhận\nQA0,12000\nQA1,11000\nQA2,12000\nQA3,12000\nQA4,12000"
    with p.expect_file_chooser() as fc:
        receipts.get_by_text("Chọn tệp tiền thực nhận").tap()
    fc.value.set_files(dict(name="test.csv",mimeType="text/csv",buffer=file.encode()))
    receipts.get_by_text("1 khớp · 4 bỏ qua").wait_for()
    assert "Lệch số tiền" in receipts.inner_text()
    receipts.get_by_label("Chọn QA0").check()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
        if w==360:panel.screenshot(path="/tmp/settlement75.png")
    confirm=receipts.get_by_text("Xác nhận đã nhận",exact=False)
    p.once("dialog",lambda d:d.dismiss())
    confirm.tap()
    assert "Chờ thanh toán · 2" in panel.inner_text()
    p.once("dialog",lambda d:d.accept())
    confirm.tap()
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    p.reload()
    panel.get_by_text("Đã nhận đủ · 1").wait_for()
    receipts.locator("summary").tap()
    upload(receipts,file)
    receipts.get_by_text("0 khớp · 5 bỏ qua").wait_for()
    assert not confirm.count()
    p.locator('input[type=month]').first.fill("2025-04")
    panel.get_by_text("Đã nhận đủ · 0").wait_for()
    assert not receipts.count()
    print("SETTLEMENT PASS")
