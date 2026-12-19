"""Kiểm tra kế hoạch ngày và mở đúng bộ lọc trong trình duyệt cô lập."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},has_touch=True,is_mobile=True,service_workers="block")
    p.set_default_timeout(8000)
    p.route("https://*/**",lambda r:r.abort())
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    def tap(label):
        p.get_by_text(label,exact=True).first.tap()
    home="http://localhost:4173/"
    p.goto(home+"#marketing")
    form=p.locator("#affiliate-form")
    form.locator("[name=network]").fill("Shopee")
    form.locator("[name=rate]").fill("10")
    form.locator("[name=url]").fill("https://vn.shp.ee/test")
    tap("Kiểm tra trước khi lưu")
    tap("Chọn SP001")
    p.once("dialog",lambda d:d.accept())
    tap("Áp dụng (1)")
    p.get_by_text("Đã lưu trên thiết bị").wait_for()
    p.goto(home+"#bao-cao")
    for ref,status in [("PAY","Hoàn tất"),("WAIT","Chờ xác nhận")]:
        tap("Ghi đơn")
        for k,v in {"ref":ref,"item":"Đèn","amount":"100000","commission":"12000","cost":"0"}.items():
            p.locator(".modal [name="+k+"]").fill(v)
        p.locator(".modal [name=status]").select_option(status)
        tap("Lưu đơn")
        p.locator("article").filter(has_text=ref).wait_for()
    p.goto(home+"#dieu-hanh")
    p.reload()
    desk=p.locator(".control-desk")
    day=desk.locator(".day-plan")
    day.wait_for()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
        if w==360:desk.screenshot(path="/tmp/day76.png")
    tap("Liên kết cần đối chiếu · 1")
    p.locator("#link-check .item").filter(has_text="SP001").wait_for()
    tap("← Việc hôm nay")
    tap("Hoa hồng chờ thanh toán · 1")
    p.locator("#settlement .item").filter(has_text="PAY").tap()
    p.locator(".modal [name=paid]").check()
    tap("Lưu đơn")
    tap("← Việc hôm nay")
    day.wait_for()
    assert "chờ thanh toán" not in day.inner_text()
    tap("Hoa hồng chờ duyệt · 1")
    p.locator("#settlement .item").filter(has_text="WAIT").wait_for()
    assert not errors,errors
    print("DAY PLAN PASS")
