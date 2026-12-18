"""Nhập bản lưu Safari nhị phân và trang HTML trên thiết bị mô phỏng."""
import json
import plistlib
import shutil
from playwright.sync_api import sync_playwright

url = "https://shopee.vn/product/123/456"
photo = "https://down-vn.img.susercontent.com/file/vn-123-456"
product = {"@type": "Product", "name": "Tai nghe xanh", "image": photo,
           "offers": {"priceCurrency": "VND", "price": "259000.00"}}
html = ('<img src="https://unexpected.example.org/other">'
        '<script>window.ran=true</script><script type="application/ld+json">'
        + json.dumps(product) + '</script>')
archive = plistlib.dumps({
    "WebMainResource": {
        "WebResourceURL": url + "?tracking=skip#skip",
        "WebResourceMIMEType": "text/html",
        "WebResourceData": html.encode(),
    },
    "WebSubresources": [{"WebResourceURL": f"https://ignored.example.org/{i}"} for i in range(350)],
}, fmt=plistlib.FMT_BINARY)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 360, "height": 796}, is_mobile=True, has_touch=True)
    page.set_default_timeout(6500)
    calls = []
    def route(r):
        calls.append(r.request.url)
        if r.request.url == photo:
            r.fulfill(path="public/icon-192.png")
        elif r.request.url == url:
            r.fulfill(body=html, content_type="text/html", headers={"Access-Control-Allow-Origin": "*"})
        else:
            r.abort()

    page.route("https://*/**", route)
    page.goto("http://localhost:4173/#shopee/Example")
    def tap(label):
        page.get_by_text(label, exact=True).first.tap()
    def value(key):
        return page.locator(f".modal [name={key}]").input_value()

    tap("Nhập trang từ Safari")
    picker = page.locator(".safari-source input").first
    def load(data, name="shop.webarchive"):
        picker.set_input_files({"name": name, "mimeType": "application/x-webarchive", "buffer": data})

    load(b"bplist00")
    page.get_by_text("Tệp lưu trang Safari không hợp lệ.").wait_for()
    load(b'<link rel="canonical" href="https://shopee.vn/product/1/2"><h1>Test</h1>', "none.html")
    page.get_by_text("Trang chưa có ảnh sản phẩm", exact=False).wait_for()
    assert not calls, calls
    load(archive)
    page.locator(".modal img.thumb").evaluate("e=>e.decode()")
    assert value("url") == url
    assert value("code") == "SH-123-456"
    assert value("photo") == photo
    assert value("name") == "Tai nghe xanh"
    assert value("category") == "Công nghệ"
    assert value("price") == "259000"
    assert not page.evaluate("!!window.ran")
    assert calls == [photo], calls
    assert page.evaluate("document.documentElement.scrollWidth") <= 360
    assert page.locator(".modal").evaluate("e=>e.scrollWidth<=e.clientWidth")
    tap("Hủy")
    page.get_by_title("Đổi giao diện").tap()
    page.locator(".dark").wait_for()
    page.screenshot(path="../scratch/safari250.png")
    load(('<link rel="canonical" href="'+url+'"><meta property="og:title" content="Máy xay">' +
          '<img alt="Máy xay" src="'+photo+'"><img alt="other" src="https://unexpected.example.org/other">').encode(), "demo.html")
    page.locator(".modal img.thumb").evaluate("e=>e.decode()")
    assert value("name") == "Máy xay"
    assert value("price") == ""
    tap("Hủy")
    page.get_by_label("Nội dung chia sẻ sản phẩm").fill(url)
    tap("Nhận diện và điền thông tin")
    page.locator(".modal img.thumb").evaluate("e=>e.decode()")
    assert value("price") == "259000"
    assert value("name") == "Tai nghe xanh"
    assert value("photo") == photo
    assert set(calls) == {url,photo}, calls
    tap("Lưu")
    page.get_by_text("Sản phẩm đã có trong kho", exact=True).wait_for()
    page.reload()
    page.locator(".dock button").nth(2).tap()
    saved = page.locator(".item .product-image img").first
    saved.scroll_into_view_if_needed()
    saved.evaluate("e=>e.decode()")
    assert saved.get_attribute("src") == photo
    page.unroute_all(behavior="wait")
    browser.close()
    print("SAFARI IMPORT PASS")
