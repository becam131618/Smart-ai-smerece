"""Quét lại URL giả lập trong 16 ngày, kiểm tra bộ lọc ngoài kho."""
import shutil
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

url = "https://example.org/products.csv"
photo = "https://down-vn.img.susercontent.com/file/test"
sales = 100
calls = []

def respond(route):
    calls.append(route.request.url)
    if route.request.url == url:
        csv = ("Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Sales,Rating Star\n"
               f"12,34,Tai nghe thử,125000,{photo},https://shopee.vn/product/12/34,10%,{sales},4.8")
        route.fulfill(body=csv, headers={"Access-Control-Allow-Origin":"*"})
    elif route.request.url == photo:
        route.fulfill(path="public/icon-192.png")
    else:
        route.abort()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6500)
    p.route("https://*/**",respond)
    start = datetime(2026, 3, 1, 4, tzinfo=timezone.utc)
    p.clock.set_fixed_time(start)
    p.goto("http://localhost:4173/#tim-hang")
    def tap(label):
        p.get_by_text(label,exact=True).first.tap()
    status = p.locator("#offer-status")
    hub = p.locator("#nguon-san")
    growth = "Tìm hàng tăng lượt bán"
    p.locator(".hunt-options summary").first.tap()
    tap(growth)
    tap("Chọn nguồn để tìm theo lượt bán →")
    hub.locator("select").select_option("url")
    hub.locator('input[type=url],input:not([type])').first.fill(url)
    tap("Kiểm tra và lưu URL")
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    for day, sales, width in [(0,100,320),(7,120,360),(14,160,430),(15,161,360)]:
        p.clock.set_fixed_time(start + timedelta(days=day))
        p.reload()
        p.locator(".hunt-options summary").first.tap()
        p.set_viewport_size({"width":width,"height":800})
        if day == 7:
            p.get_by_title("Đổi giao diện").tap()
        if day == 15:
            p.get_by_label("Yêu cầu tìm hàng").fill("Tai nghe dưới 150k hoa hồng từ 9%")
        tap(growth)
        status.get_by_text("Đã ghi 1 mốc",exact=False).wait_for()
        assert str(int(day==15))+" sản phẩm mới phù hợp" in status.inner_text(),status.inner_text()
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert "20 → 40 (+100%)" in p.locator(".offer").first.inner_text()
    assert set(calls) <= {url,photo} and calls.count(url)==5,calls
    p.once("dialog",lambda d:d.accept())
    tap("Xóa mốc tự động")
    tap(growth)
    status.get_by_text("0 sản phẩm mới phù hợp").wait_for()
    b.close()
