"""Kiểm tra đồng thời URL lỗi và tệp tốt trên điện thoại."""
from datetime import datetime, timedelta, timezone
import shutil
from playwright.sync_api import sync_playwright

day=(datetime.now(timezone(timedelta(hours=7))).date()-timedelta(days=1)).isoformat()
url="https://example.org/source.csv"
img="https://example.org/photo.jpg"
def csv(link):
    return ("SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End\n"
            f"A,Đèn,{link},120000,{img},10%,20,40,{day}")

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7500)
    calls=[]
    def respond(route):
        if route.request.url==url:
            calls.append(url)
            route.fulfill(status=403 if len(calls)==2 else 200,body=csv("https://shop.tiktok.com/view/product/12345678"),headers={"Access-Control-Allow-Origin":"*"})
        elif route.request.url==img:
            route.fulfill(path="public/icon-192.png")
        else:
            route.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(text):
        hub.get_by_text(text,exact=True).tap()
    tap("Lazada")
    hub.locator("input[type=file]").set_input_files({"name":"laz.csv","mimeType":"text/csv","buffer":csv("https://lazada.vn/products/den-i123.html").encode()})
    hub.get_by_text("Đã lưu nguồn Lazada",exact=False).wait_for()
    tap("TikTok Shop")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    tap("Kiểm tra và lưu URL")
    hub.get_by_text("Đã lưu nguồn TikTok Shop",exact=False).wait_for()
    p.reload()
    hub.locator(".source-card").get_by_text("URL đã lưu",exact=True).wait_for()
    tap("Kiểm tra tất cả nguồn đã lưu")
    hub.get_by_text("Đọc được 1/2 nguồn đã lưu · 1 lỗi").wait_for()
    tap("TikTok Shop ✓")
    assert "HTTP 403" in hub.inner_text()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
        if w==360:
            hub.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            p.screenshot(path="/tmp/overview88.png")
    tap("Kiểm tra tất cả nguồn đã lưu")
    hub.get_by_text("Đọc được 2/2 nguồn đã lưu · 0 lỗi").wait_for()
    tap("Lazada ✓")
    tap("Tìm hàng tăng lượt bán trên Lazada")
    p.locator("#offer-status").get_by_text("1 sản phẩm mới phù hợp").wait_for()
    assert len(calls)==3
    p.once("dialog",lambda d:d.accept())
    tap("Gỡ nguồn Lazada")
    hub.get_by_text("Đã gỡ nguồn Lazada.").wait_for()
    assert "Lazada · Chưa có danh mục" in hub.inner_text()
    b.close()
