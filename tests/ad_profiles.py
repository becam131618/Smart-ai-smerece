"""Mẫu nhập quảng cáo trên trình duyệt di động cô lập."""
import shutil
from playwright.sync_api import sync_playwright

header="Transaction ID,Date,Campaign ID,Description,Cost,Amount"
line="TX1,2025-04-15,FB,Thử,12000,35000"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**",lambda r:r.abort())
    p.goto("http://localhost:4173/#bao-cao")
    box=p.locator("#ad-import")
    def tap(label):
        box.get_by_text(label,exact=True).tap()
    def upload(h=header,row=line):
        with p.expect_file_chooser() as choice:
            tap("Chọn tệp chi quảng cáo")
        choice.value.set_files({"name":"ads.csv","mimeType":"text/csv","buffer":(h+"\n"+row).encode()})
        amount.wait_for()
    def save(name):
        currency.check()
        tap("Xem trước theo cột đã chọn")
        tap("Lưu cách ghép cột cho lần sau")
        box.get_by_label("Tên nguồn báo cáo").fill(name)
        tap("Lưu mẫu cột")
        box.get_by_text("Đã thêm mẫu "+name,exact=False).wait_for()
    amount=box.get_by_role("combobox",name="Số tiền",exact=True)
    profile=box.get_by_role("combobox",name="Mẫu nguồn phù hợp",exact=True)
    currency=box.get_by_label("Tôi đã kiểm tra",exact=False)
    title="Nhập chi phí quảng cáo từ CSV"
    tap(title)
    upload()
    amount.select_option(label="Cost")
    save("Nguồn A")
    p.get_by_text("Đã lưu trên thiết bị",exact=True).wait_for()
    p.reload()
    tap(title)
    upload("Amount,Cost,Description,Campaign ID,Date,Transaction ID","35000,12000,Thử,FB,2025-04-15,TX1")
    assert profile.input_value()=="Nguồn A" and amount.input_value()=="1"
    assert not currency.is_checked()
    amount.select_option(label="Amount")
    save("Nguồn B")
    tap("Đóng bản xem")
    upload()
    assert profile.input_value()=="" and amount.input_value()=="-1"
    profile.select_option(label="Nguồn B")
    currency.check()
    tap("Xem trước theo cột đã chọn")
    box.get_by_label("Chọn TX1").check()
    box.get_by_text("Ghi 1 khoản · 35.000 ₫",exact=True).wait_for()
    profile.select_option(label="Nguồn A")
    assert not currency.is_checked()
    assert not box.get_by_label("Chọn TX1").count()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
        if w==360:box.screenshot(path="/tmp/profile85.png")
    tap("Đóng tệp")
    upload(header.replace("Cost","Cost (USD)"))
    box.get_by_text("Không có mẫu khớp",exact=False).wait_for()
    assert not profile.count()
    tap("Đóng tệp")
    tap("Mẫu cột đã lưu (2)")
    p.once("dialog",lambda d:d.accept())
    tap("Xóa mẫu · Nguồn A")
    box.get_by_text("Mẫu cột đã lưu (1)",exact=True).wait_for()
    assert p.locator(".finance .text-xl").inner_text()=="0 ₫"
    print("AD PROFILE PASS")
