"""Kế hoạch ngày, quản lý nhân viên và xử lý cảnh báo trên điện thoại."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":800}, is_mobile=True, has_touch=True, service_workers="block")
    p.set_default_timeout(8000)
    p.route("https://*/**", lambda r:r.abort())
    p.goto("http://localhost:4173/#bao-cao")
    def tap(t):
        p.get_by_text(t, exact=True).first.tap()
    def tab(t):
        p.locator(".desk-tabs button").filter(has_text=t).tap()
    tap("Ghi đơn")
    for k,v in {"ref":"UNIT60","item":"Kiểm thử","amount":"50000","commission":"3000"}.items():
        p.locator(".modal [name="+k+"]").fill(v)
    tap("Lưu đơn")
    p.locator(".dock button").first.tap()
    desk=p.locator(".control-desk")
    tap("Bắt đầu ngày làm việc")
    desk.locator(".desk-next").filter(has_text="thiếu chi phí").wait_for()
    report=desk.get_by_role("region",name="Báo cáo đầu ngày")
    for w in (320,360,430):
        p.set_viewport_size({"width":w,"height":800})
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    report.get_by_role("button").filter(has_text="UNIT60").tap()
    assert p.locator(".modal [name=ref]").input_value()=="UNIT60"
    p.locator(".modal [name=cost]").fill("0")
    tap("Lưu đơn")
    p.locator(".dock button").first.tap()
    assert "thiếu chi phí" not in report.inner_text()
    tab("Cảnh báo")
    assert "thiếu chi phí" not in desk.inner_text()
    p.locator(".desk-alerts button").filter(has_text="Đối chiếu kho").tap()
    assert p.locator(".performance select").input_value()=="Đối chiếu kho"
    p.locator(".dock button").first.tap()
    tab("Nhân viên")
    for w in [320,360,430,768]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    p.set_viewport_size({"width":360,"height":800})
    desk.screenshot(path="/tmp/desk60.png")
    desk.locator(".desk-roster button").last.tap()
    p.locator(".modal [name=active]").uncheck()
    tap("Lưu nhân viên")
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    p.reload()
    tab("Nhân viên")
    assert "6/7" in desk.locator(".desk-tabs").inner_text()
    assert "Tạm dừng" in desk.locator(".desk-roster button").last.inner_text()
    tab("Cảnh báo")
    assert "Đối chiếu kho" not in desk.inner_text()
    browser.close()
