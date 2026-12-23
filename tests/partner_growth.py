"""Hai URL mô phỏng, cùng SKU, hai sản phẩm trên hai sàn."""
import shutil
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

feeds = {
    "Lazada": ("https://example.org/laz.csv","https://www.lazada.vn/products/den-i123-s456.html"),
    "TikTok Shop": ("https://example.org/tt.csv","https://shop.tiktok.com/view/product/12345678"),
}
start = datetime(2026,3,1,4,tzinfo=timezone.utc)
stamp, sales = start, 100

def respond(route):
    for name,(url,product) in feeds.items():
        if route.request.url == url:
            csv = ("SKU,Product Name,Sale Price,Product URL,Main Image,Lifetime Units Sold,Source Updated At\n"
                   f"A,Đèn {name},120000,{product},https://example.org/p.jpg,{sales},{stamp.isoformat()}")
            route.fulfill(body=csv, headers={"Access-Control-Allow-Origin":"*"})
            return
    if route.request.url == "https://example.org/p.jpg":
        route.fulfill(path="public/icon-192.png")
    else:
        route.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    p.route("https://*/**",respond)
    p.clock.set_fixed_time(start)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    for name,(url,_) in feeds.items():
        hub.get_by_text(name,exact=True).tap()
        hub.get_by_text(f"Theo dõi lượt bán {name} từ URL",exact=True).tap()
        hub.locator("select").select_option("url")
        hub.locator("input").fill(url)
        hub.get_by_text("Kiểm tra và lưu URL",exact=True).tap()
        hub.get_by_text("Đã lưu nguồn "+name,exact=False).wait_for()
    status=p.locator("#offer-status")
    def scan(n):
        p.get_by_text("Tìm hàng tăng lượt bán",exact=True).first.tap()
        status.get_by_text(f"{n} sản phẩm mới phù hợp").wait_for()
    for day,sales,width in [(0,100,320),(7,120,360),(14,160,430),(15,163,360)]:
        stamp=start+timedelta(days=day)
        p.clock.set_fixed_time(stamp)
        p.reload()
        p.locator(".hunt-options summary").first.tap()
        p.set_viewport_size({"width":width,"height":800})
        if day==7:
            p.get_by_title("Đổi giao diện").tap()
        scan(2 if day==15 else 0)
        assert "2 mốc mới" in status.inner_text(),status.inner_text()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    assert p.locator(".offer").count()==2
    for card in p.locator(".offer").all():
        assert "20 → 40 (+100%)" in card.inner_text() and "Tiki" not in card.inner_text()
    p.get_by_label("Yêu cầu tìm hàng").fill("Lazada")
    scan(1)
    assert "0 mốc mới" in status.inner_text()
    p.once("dialog",lambda d:d.accept())
    p.get_by_text("Xóa mốc tự động",exact=True).tap()
    scan(0)
    browser.close()
