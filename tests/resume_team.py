"""Tiếp tục đội đang làm, kiểm tra liên kết giữa các màn hình trên điện thoại."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},has_touch=True,is_mobile=True,service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**",lambda r:r.abort())
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    home="http://localhost:4173/"
    card=p.locator("#resume-team")
    def tap(text,root=p):
        root.get_by_text(text,exact=True).first.tap()
    def check():
        assert not errors,errors
        assert p.evaluate("document.documentElement.scrollWidth")<=p.viewport_size["width"]
    for code in ["SP002","SP001"]:
        p.goto(home+"#van-phong")
        p.get_by_label("Sản phẩm trong kho",exact=True).select_option(code)
        tap("Xem phân công")
        tap("Bắt đầu giao việc")
        p.get_by_text("Duyệt và chuyển cho Linh").first.wait_for()
        p.locator(".dock button").first.tap()
        card.wait_for()
    card.locator("select").select_option(index=1)
    p.reload()
    assert "SP002" in card.locator("select option:checked").inner_text()
    tap("Mở phân công",card)
    for name in ["Linh","Huy","An","Vy","Nam","Hà"]:
        tap("Duyệt và chuyển cho "+name)
    tap("Duyệt bước cuối")
    p.locator(".dock button").first.tap()
    tap("Kiểm tra nội dung",card)
    assert "SP002" in p.locator("#preview").inner_text()
    tap("Duyệt nội dung")
    tap("← Việc hôm nay")
    tap("Tư vấn thử",card)
    assert "SP002" in p.locator(".article-context").inner_text()
    tap("← Việc hôm nay")
    tap("Marketing",card)
    assert p.locator("[name=sku]").input_value()=="SP002"
    tap("← Việc hôm nay")
    p.get_by_title("Đổi giao diện").tap()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        check()
        if w==360:card.screenshot(path="/tmp/card73.png")
    tap("Báo cáo",card)
    p.get_by_text("Báo cáo sản phẩm",exact=True).wait_for()
    check()
    tap("Ghi đơn")
    assert p.locator(".modal [name=item]").input_value().startswith("SP002 · ")
    print("RESUME PASS")
