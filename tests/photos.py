"""Kiểm thử nguồn ảnh giả lập ở 360 px, không truy cập sàn thật."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True)
    p.set_default_timeout(6000)
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    def tap(text):
        p.get_by_text(text,exact=True).first.tap()
    def dock(index):
        p.locator(".dock button").nth(index).tap()
    def image(name,src):
        img=p.get_by_role("button",name="Xem ảnh "+name,exact=True).first.locator("img")
        img.scroll_into_view_if_needed()
        assert img.get_attribute("src")==src
        assert img.evaluate("async e=>{await e.decode();return e.naturalWidth}") == 192
        assert p.evaluate("document.documentElement.scrollWidth")<=360
    shop="https://shop.example.org"
    page=shop+"/p/111"
    one=shop+"/img/1.png"
    two=shop+"/img/2.png"
    def route(r):
        assert 'referer' not in r.request.headers
        if r.request.url in [one,two]:
            r.fulfill(path="public/icon-192.png")
        elif r.request.url==shop+"/bad.png":
            r.abort()
        elif r.request.url==page:
            r.fulfill(body='<meta property="og:image" content="/img/1.png"><script>window.oops=true</script><img src="/unrelated">',content_type="text/html",headers={"Access-Control-Allow-Origin":"*"})
        else:
            errors.append(r.request.url)
            r.abort()
    p.route(shop+"/**",route)
    p.goto("http://localhost:4173/")
    dock(1)
    p.get_by_placeholder("Tên, ngành hàng",exact=False).evaluate("e=>e.scrollIntoView({block:'center'})")
    first=p.locator('button.product-image img.sheet:visible').first
    first.evaluate("e=>e.decode()")
    p.screenshot(path="/tmp/products-360.png")
    p.locator("button.product-image:visible").first.tap()
    p.locator("dialog[open] img").wait_for()
    p.get_by_label("Đóng ảnh").tap()
    tap("Dán bảng từ Google Sheets")
    cells=p.get_by_placeholder("Mã sản phẩm, Tên",exact=False)
    table="Mã sản phẩm\tTên sản phẩm\tGiá bán\tẢnh sản phẩm\tLink sản phẩm\nA1\tQuạt A1\t50000\t"+one+"\t"+shop+"/p/1"
    cells.fill(table)
    tap("Quét bảng đã dán")
    image("Quạt A1",one)
    tap("+ Lưu vào kho")
    cells.fill(table.replace(one,two))
    tap("Quét bảng đã dán")
    tap("Ảnh mới cho 1 sản phẩm trong kho")
    tap("Cập nhật ảnh kho")
    dock(2)
    image("Quạt A1",two)
    p.reload()
    dock(4)
    p.locator("[name=q]").fill("A1")
    p.get_by_title("Gửi thử").tap()
    image("Quạt A1",two)
    dock(1)
    p.locator("textarea:visible").first.fill("Tai nghe X với giá 123.000đ "+page)
    tap("Nhận diện và điền thông tin")
    p.locator(".modal img.thumb").wait_for()
    assert p.locator(".modal [name=photo]").input_value()==one
    assert not p.evaluate("!!window.oops")
    tap("Lưu")
    p.get_by_title("Đổi giao diện").tap()
    image("Tai nghe X",one)
    p.get_by_role("button",name="Xem ảnh Tai nghe X",exact=True).first.tap()
    p.get_by_text("Ảnh từ shop.example.org").wait_for()
    p.get_by_label("Đóng ảnh").tap()
    tap("Dán bảng từ Google Sheets")
    cells.fill(table.replace("A1","B2").replace(one,shop+"/bad.png").replace(shop+"/p/1",page+"?b"))
    tap("Quét bảng đã dán")
    p.locator("#scout-results").scroll_into_view_if_needed()
    p.route(page+"?b",lambda r:r.fulfill(body='<script type="application/ld+json">{"@type":"Product","image":"/img/2.png"}</script>',content_type="text/html",headers={"Access-Control-Allow-Origin":"*"}))
    tap("Lấy lại ảnh")
    p.locator(".modal img.thumb").evaluate("e=>e.decode()")
    tap("Dùng ảnh này")
    image("Quạt B2",two)
    tap("+ Lưu vào kho")
    dock(2)
    image("Quạt B2",two)
    assert not errors,errors
    print("PHOTOS PASS")
