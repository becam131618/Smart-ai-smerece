"""Thử nhập chi quảng cáo trên trình duyệt cô lập."""
import shutil
from playwright.sync_api import sync_playwright

header="Mã giao dịch,Ngày chi,Mã chiến dịch,Nội dung chi,Số tiền"
line="TEST1,2025-04-15,FB,Quảng cáo thử,12000"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    p.route("https://*/**",lambda r:r.abort())
    p.goto("http://localhost:4173/#bao-cao")
    box=p.locator("#ad-import")
    panel=p.locator("#campaign-comparison")
    def upload(*lines):
        with p.expect_file_chooser() as choice:
            tap("Chọn tệp chi quảng cáo")
        choice.value.set_files({"name":"ads.csv","mimeType":"text/csv","buffer":"\n".join([header,*lines]).encode()})
    def tap(text):
        box.get_by_text(text,exact=True).tap()
    tap("Nhập chi phí quảng cáo từ CSV")
    upload(line)
    box.get_by_label("Chọn TEST1").check()
    p.once("dialog",lambda d:d.dismiss())
    tap("Ghi 1 khoản · 12.000 ₫")
    assert not panel.locator("select").count()
    p.once("dialog",lambda d:d.accept())
    tap("Ghi 1 khoản · 12.000 ₫")
    panel.get_by_text("FB · Tạm thiếu 12.000 ₫",exact=True).wait_for()
    p.reload()
    tap("Nhập chi phí quảng cáo từ CSV")
    upload(line,line.replace("TEST1","TEST2"),line.replace("TEST1","TEST3").replace("12000","14000"))
    box.get_by_text("1 mới · 1 cần kiểm tra · 1 bỏ qua",exact=True).wait_for()
    tap("Chọn các khoản mới (1)")
    assert not box.get_by_label("Chọn TEST2").is_checked()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
        if width==360:box.screenshot(path="/tmp/ads83.png")
    p.once("dialog",lambda d:d.accept())
    tap("Ghi 1 khoản · 14.000 ₫")
    panel.get_by_text("FB · Tạm thiếu 26.000 ₫",exact=True).tap()
    assert p.locator(".finance .text-xl").inner_text()=="-26.000 ₫"
    assert panel.locator("select").first.input_value()=="FB"
    print("ADS PASS")
