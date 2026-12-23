"""Nguồn Shopee giả lập. Không gọi sàn thật hoặc gửi từ khóa cho đối tác."""
from datetime import datetime, timedelta, timezone
import shutil
from playwright.sync_api import sync_playwright

url = "https://example.org/feed.csv"
img = "https://down-vn.img.susercontent.com/file/test"
end = datetime.now(timezone(timedelta(hours=7))).date() - timedelta(days=1)
calls = []

def respond(route):
    address = route.request.url
    if address == img:
        return route.fulfill(path="public/icon-192.png")
    calls.append(address)
    if address != url:
        return route.abort()
    price = 120000 + 1000 * calls.count(url)
    csv = f"""Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Sold Previous 7d,Sold 7d,Period End
12,34,Tai nghe xanh,{price},{img},https://shopee.vn/product/12/34,10%,20,35,{end}
12,35,Tai nghe đen,300000,{img},https://shopee.vn/product/12/35,4%,20,12,{end}
"""
    route.fulfill(body=csv, headers={"Access-Control-Allow-Origin":"*"})

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6500)
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#nguon-san")
    hub = p.locator("#nguon-san")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    hub.get_by_text("Kiểm tra và lưu URL", exact=True).tap()
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    status = p.locator("#offer-status")
    group = p.get_by_role("group",name="Nguồn tìm hàng")
    offers = p.locator(".finder .offer")
    def hunt(text, count):
        p.get_by_label("Yêu cầu tìm hàng").fill(text)
        p.get_by_text("Tìm hàng",exact=True).first.tap()
        status.get_by_text(f"{count} sản phẩm mới phù hợp",exact=True).wait_for()
        assert offers.count() == count
    group.get_by_text("Shopee",exact=True).tap()
    hunt("",2)
    assert calls == [url,url] and "122.000" in offers.first.inner_text()
    hunt("tai nghe dưới 200k",1)
    assert "Đã chuyển sang danh mục" in status.inner_text()
    assert "123.000" in offers.first.inner_text()
    assert calls[2:] == ["https://shopee.vn/search?keyword=tai%20nghe",url],calls
    p.get_by_title("Đổi giao diện").tap()
    group.get_by_text("Shopee + Lazada",exact=True).tap()
    hunt("tai nghe lượt bán tăng, hoa hồng từ 5%",1)
    assert "Chưa có danh mục Lazada" in status.inner_text()
    assert calls[4:] == [url] and "20 → 35" in offers.first.inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    group.get_by_text("Lazada",exact=True).tap()
    p.get_by_text("Tìm hàng",exact=True).first.tap()
    p.locator("#finder-message").get_by_text("Cần danh mục",exact=False).wait_for()
    assert calls[4:] == [url] and offers.count()==0
    b.close()
