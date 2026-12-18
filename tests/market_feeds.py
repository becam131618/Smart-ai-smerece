"""Kiểm tra nguồn sàn trên điện thoại với tệp và phản hồi giả lập."""
import shutil
from playwright.sync_api import sync_playwright

url = "https://example.org/partner.csv"
photo = "https://example.org/photo.jpg"
requests = []

def csv(name, link, price=125000):
    return f"SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate\nA,{name},{link},{price},{photo},12%\n"

def feed(route):
    requests.append(1)
    if len(requests) in (3, 5):
        route.abort()
    else:
        route.fulfill(body=csv("Đèn TikTok", "https://shop.tiktok.com/view/product/1234567", 90000+len(requests)*1000),
                      headers={"Access-Control-Allow-Origin": "*"})

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**",lambda r:r.abort())
    p.route(url,feed)
    p.route(photo,lambda r:r.fulfill(path="public/icon-192.png"))
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(label):
        hub.get_by_text(label,exact=True).tap()
    def upload(link):
        hub.locator("input[type=file]").set_input_files({"name":"laz.csv","mimeType":"text/csv","buffer":csv("Đèn Lazada",link).encode()})
    tap("Lazada")
    upload("https://www.lazada.vn/products/den-i123-s456.html")
    hub.get_by_text("Đã lưu nguồn Lazada",exact=False).wait_for()
    p.once("dialog",lambda d:d.accept())
    upload("https://shopee.vn/product/1/2")
    hub.get_by_text("Vẫn giữ nguồn cũ",exact=False).wait_for()
    tap("TikTok Shop")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    tap("Kiểm tra và lưu URL")
    hub.get_by_text("Đã lưu nguồn TikTok",exact=False).wait_for()
    p.reload()
    hub.get_by_text("Danh mục theo sàn · 2/4",exact=False).wait_for()
    tap("Tìm trong nguồn đã lưu")
    p.locator("#offer-status").get_by_text("2 sản phẩm mới phù hợp").wait_for()
    assert "92.000" in p.locator(".finder").inner_text()
    assert p.locator(".finder .offer").count()==2
    for width in [320,360,430]:
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    tap("Tìm trong nguồn đã lưu")
    p.locator("#offer-status").get_by_text("Chưa đọc được danh mục",exact=False).wait_for()
    assert "Đèn Lazada" in p.locator(".finder .offer").inner_text()
    p.get_by_label("Yêu cầu tìm hàng").fill("Lazada dưới 200k")
    p.get_by_text("Tìm hàng",exact=True).first.tap()
    p.locator("#offer-status").get_by_text("1 sản phẩm mới phù hợp").wait_for()
    assert len(requests)==3
    hub.get_by_text("Lazada ✓",exact=True).tap()
    p.once("dialog",lambda d:d.accept())
    tap("Gỡ nguồn Lazada")
    p.reload()
    hub.get_by_text("Danh mục theo sàn · 1/4",exact=False).wait_for()
    hub.get_by_text("Săn hàng mỗi ngày", exact=True).tap()
    box=p.locator(".daily-watch")
    box.get_by_text("Thiết lập", exact=True).tap()
    box.locator("select").select_option("feeds")
    box.get_by_text("Quét và lưu theo dõi", exact=True).tap()
    box.get_by_text("Phù hợp · 1").wait_for()
    assert "94.000" in box.inner_text()
    box.get_by_text("Quét lại nguồn", exact=True).tap()
    box.get_by_text("Vẫn giữ lần quét trước.", exact=False).wait_for()
    assert "94.000" in box.inner_text()
    box.get_by_text("Quét lại nguồn", exact=True).tap()
    box.get_by_text("Biến động · 1").wait_for()
    assert "96.000" in box.inner_text()
    print("MARKET FEEDS PASS")
