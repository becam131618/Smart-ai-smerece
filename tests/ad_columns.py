"""Kiểm tra đối chiếu cột và tiền tệ trong trình duyệt cô lập."""
import shutil
from playwright.sync_api import sync_playwright

header="Transaction ID,Day,Campaign ID,Campaign name,Amount spent,Cost,Clicks"
line="AD1,2025-04-15,FB,Chi thử,12000,35000,5"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6500)
    p.route("https://*/**",lambda r:r.abort())
    p.goto("http://localhost:4173/#bao-cao")
    box=p.locator("#ad-import")
    def tap(text):
        box.get_by_text(text,exact=True).tap()
    def upload(text):
        with p.expect_file_chooser() as choice:
            tap("Chọn tệp chi quảng cáo")
        choice.value.set_files({"name":"report.csv","mimeType":"text/csv","buffer":text.encode()})
    tap("Nhập chi phí quảng cáo từ CSV")
    upload(header+"\n"+line)
    amount=box.get_by_role("combobox",name="Số tiền",exact=True)
    assert amount.input_value()=="-1"
    amount.select_option(label="Amount spent")
    check="Xem trước theo cột đã chọn"
    tap(check)
    box.get_by_text("Xác nhận số tiền trong tệp là VND trước khi xem.",exact=True).wait_for()
    box.get_by_label("Tôi đã kiểm tra",exact=False).check()
    tap(check)
    box.get_by_label("Chọn AD1").check()
    amount.select_option(label="Cost")
    assert not box.get_by_label("Chọn AD1").count()
    assert not box.get_by_label("Tôi đã kiểm tra",exact=False).is_checked()
    upload(header.replace("Cost","Currency")+"\n"+line.replace("35000","USD")+"\n"+line.replace("AD1","AD2").replace("35000","VND"))
    box.get_by_text("Kiểm tra VND theo tất cả cột",exact=False).wait_for()
    for width in [320,360,430]:
        p.set_viewport_size({"width":width,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
        if width==360:box.screenshot(path="/tmp/columns84.png")
    tap(check)
    box.get_by_text("Không quy đổi.",exact=False).wait_for()
    assert not box.get_by_label("Chọn AD1").count()
    box.get_by_label("Chọn AD2").check()
    p.once("dialog",lambda d:d.accept())
    tap("Ghi 1 khoản · 12.000 ₫")
    p.reload()
    p.locator(".finance .text-xl").wait_for()
    assert p.locator(".finance .text-xl").inner_text()=="-12.000 ₫"
    print("AD COLUMNS PASS")
