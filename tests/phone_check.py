"""Kiểm tra trên trình duyệt di động với phản hồi cô lập, không truy cập sàn."""
import shutil
from playwright.sync_api import sync_playwright

image = "https://down-vn.img.susercontent.com/file/probe"
product = "https://shopee.vn/product/12/34"
search = f'<a href="/product/12/34"><img alt="Tai nghe thử" src="{image}">₫150.000</a>'
detail = f'''<link rel="canonical" href="{product}">
<meta property="og:title" content="Tai nghe thử">
<meta property="og:image" content="{image}">
<meta property="product:price:currency" content="VND">
<meta property="product:price:amount" content="150000">'''
calls = []
def respond(route):
    url = route.request.url
    calls.append(url)
    if url == image:
        return route.fulfill(path="public/icon-192.png")
    if url.startswith("https://www.lazada.vn/catalog/"):
        return route.fulfill(status=403, headers={"Access-Control-Allow-Origin":"*"})
    if url.startswith("https://shopee.vn/search?") or url == product:
        return route.fulfill(body=detail if url==product else search, headers={"Access-Control-Allow-Origin":"*"})
    route.abort()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**", respond)
    p.goto("http://localhost:4173/#kiem-tra-san")
    box=p.locator("#kiem-tra-san")
    start=box.get_by_text("Kiểm tra hai sàn",exact=True)
    start.wait_for()
    p.wait_for_timeout(300)
    assert 0 < start.bounding_box()["y"] < 690, start.bounding_box()
    assert calls==[]
    start.tap()
    box.get_by_text("Khớp mã và giá trên hai trang.",exact=True).wait_for()
    box.get_by_text("Đã tải ảnh nguồn",exact=True).wait_for()
    assert "Máy chủ từ chối truy cập" in box.inner_text()
    assert len(calls)==4 and calls.count(product)==1, calls
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    p.context.grant_permissions(["clipboard-read","clipboard-write"])
    box.get_by_text("Sao chép kết quả",exact=True).tap()
    box.get_by_text("Đã sao chép kết quả",exact=False).wait_for()
    text=p.evaluate("navigator.clipboard.readText()")
    assert "SH-12-34" in text and "Lazada" in text and "https://" not in text
    detail=detail.replace("150000","190000")
    box.get_by_text("Kiểm tra lại",exact=True).tap()
    box.get_by_text("190.000",exact=False).wait_for()
    assert "Khớp mã và giá" not in box.inner_text()
    detail=detail.replace("12/34","12/35")
    box.get_by_text("Kiểm tra lại",exact=True).tap()
    box.get_by_text("Mã sản phẩm không khớp",exact=False).wait_for()
    b.close()
