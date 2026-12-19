"""Từ cài đặt đến theo dõi Shopee trên màn hình nhỏ, không gọi sàn."""
import shutil
from playwright.sync_api import sync_playwright

url = "https://example.org/shopee.csv"
photo = "https://down-vn.img.susercontent.com/file/1"
csv = ("Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Affiliate Link\n"
       f"12,34,Đèn đọc sách,125000,{photo},https://shopee.vn/product/12/34,10%,https://s.shopee.vn/test")
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780}, is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7500)
    p.route("https://*/**",lambda r:r.abort())
    p.route(photo,lambda r:r.fulfill(path="public/icon-192.png"))
    calls = []
    def feed(r):
        calls.append(1)
        if len(calls)==2:
            r.abort()
        else:
            r.fulfill(body=csv,headers={"Access-Control-Allow-Origin":"*"})
    p.route(url,feed)
    p.goto("http://localhost:4173/#dong-bo")
    p.get_by_text("Mở trung tâm nguồn hàng", exact=False).tap()
    hub=p.locator("#nguon-san")
    def tap(label):
        hub.get_by_text(label,exact=True).tap()
    hub.locator("input[type=file]").set_input_files({"name":"shop.csv","mimeType":"text/csv","buffer":csv.encode()})
    hub.get_by_text("1 sản phẩm hợp lệ · 1 ngoài kho",exact=False).wait_for()
    hub.locator("img").first.evaluate("e=>e.decode()")
    assert "1 liên kết tiếp thị" in hub.inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    tap("Dùng tệp để theo dõi hôm nay")
    p.locator(".daily-watch").get_by_text("Phù hợp · 1").wait_for()
    p.goto("http://localhost:4173/#nguon-san")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    p.once("dialog",lambda d:d.accept())
    tap("Kiểm tra và lưu URL")
    hub.get_by_text("Đã đọc URL",exact=False).wait_for()
    tap("Kiểm tra nguồn Shopee")
    hub.get_by_text("Vẫn giữ nguồn cũ",exact=False).wait_for()
    assert not hub.get_by_text("Theo dõi URL mỗi ngày").count()
    tap("Kiểm tra nguồn Shopee")
    p.once("dialog",lambda d:d.accept())
    tap("Theo dõi URL mỗi ngày")
    p.locator(".daily-watch").get_by_text("Phù hợp · 1").wait_for()
    p.reload()
    box=p.locator(".daily-watch")
    box.get_by_text("URL theo sàn",exact=False).wait_for()
    box.get_by_text("Quét lại nguồn").tap()
    box.get_by_text("So với ",exact=False).wait_for()
    assert len(calls)==4
    print("SOURCE CHECK PASS")
