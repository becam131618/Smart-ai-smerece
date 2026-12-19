"""Thử sổ tài chính trong ngữ cảnh trình duyệt cô lập."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":790},has_touch=True,is_mobile=True,service_workers="block")
    p.set_default_timeout(5000)
    p.goto("http://localhost:4173/#bao-cao")
    def tap(t):
        p.get_by_text(t,exact=True).first.tap()
    def fill(name,value):
        p.locator(".modal [name="+name+"]").fill(value)
    def profit(text):
        p.locator(".finance .text-xl").wait_for()
        assert p.locator(".finance .text-xl").inner_text()==text
    tap("Ghi đơn")
    fill("ref","TEST01")
    fill("item","Ví dụ")
    fill("amount","100000")
    fill("commission","12000")
    p.locator("[name=status]").select_option(label="Hoàn tất")
    p.locator("[name=paid]").check()
    tap("Lưu đơn")
    profit("Chưa đủ dữ liệu")
    tap("Sửa đơn")
    fill("cost","2000")
    tap("Lưu đơn")
    profit("10.000 ₫")
    tap("+ Ghi chi phí chung")
    fill("label","Quảng cáo")
    fill("amount","3000")
    tap("Lưu khoản chi")
    profit("7.000 ₫")
    p.reload()
    profit("7.000 ₫")
    tap("Sửa chi")
    fill("amount","4000")
    tap("Lưu khoản chi")
    profit("6.000 ₫")
    tap("Sửa đơn")
    p.locator("[name=status]").select_option(label="Hoàn trả")
    tap("Lưu đơn")
    profit("-6.000 ₫")
    p.get_by_title("Đổi giao diện").tap()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    p.once("dialog",lambda d:d.accept())
    tap("Xóa chi")
    profit("-2.000 ₫")
    print("FINANCE PASS")
