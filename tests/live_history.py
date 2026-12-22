"""Mốc giá theo ngày trên điện thoại, nguồn công khai mô phỏng."""
from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    p.clock.set_fixed_time("2026-04-30T16:59:00Z")
    price = 150000
    def respond(route):
        if route.request.resource_type=="image":
            return route.fulfill(path="public/icon-192.png")
        if route.request.url.startswith("https://shopee.vn/search?"):
            return route.fulfill(body=f'<a href="/product/12/34"><img alt="Tai nghe xanh" src="https://down-vn.img.susercontent.com/file/test">₫{price} Đã bán 123</a>',headers={"Access-Control-Allow-Origin":"*"})
        route.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#tim-hang")
    p.get_by_role("group",name="Nguồn tìm hàng").get_by_text("Shopee",exact=True).tap()
    def search(count):
        p.get_by_label("Yêu cầu tìm hàng").fill("tai nghe")
        p.get_by_text("Tìm hàng",exact=True).first.tap()
        p.get_by_text(f"Lịch sử giá · {count} ngày có dữ liệu",exact=True).tap()
    search(1)
    p.reload()
    p.clock.set_fixed_time("2026-04-30T17:01:00Z")
    price=120000
    search(2)
    table=p.locator(".offer table")
    assert "30/04/2026" in table.inner_text() and "01/05/2026" in table.inner_text()
    assert "150.000" in table.inner_text() and "120.000" in table.inner_text()
    assert "123" in table.inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
        if width==360:
            table.locator("..").screenshot(path="/tmp/live842.png")
    for date,price,count in [("2026-05-01T17:01:00Z",130000,3),("2026-05-02T17:01:00Z",104000,4)]:
        p.reload()
        p.clock.set_fixed_time(date)
        search(count)
        assert p.get_by_text("Giá giảm đáng xem hôm nay",exact=True).count()==int(count==4)
    p.get_by_text("Lịch sử giá · 4 ngày có dữ liệu",exact=True).tap()
    assert not table.is_visible()
    p.get_by_role("button",name="Đối chiếu giá",exact=True).tap()
    table.wait_for()
    assert "Giảm 20% so với trung vị 130.000 ₫" in p.locator("body").inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    p.once("dialog",lambda d:d.accept())
    p.get_by_text("Xóa mốc tự động",exact=True).tap()
    p.get_by_text("Đã xóa mốc bộ đếm tự động.",exact=True).wait_for()
    search(1)
    assert "150.000" not in table.inner_text()
    browser.close()
