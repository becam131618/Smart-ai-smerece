"""Kiểm tra lấy đúng sản phẩm bằng URL, phản hồi giả lập."""
import shutil
from playwright.sync_api import sync_playwright

url="https://shopee.vn/product/12/34"
img="https://down-vn.img.susercontent.com/file/test"
html=f'''<link rel="canonical" href="https://shopee.vn/den-i.12.34">
<meta property="og:title" content="Đèn đọc sách">
<meta property="og:image" content="{img}">
<meta property="product:price:currency" content="VND">
<meta property="product:price:amount" content="215000">
<a href="/product/12/39"><img alt="Đèn gợi ý" src="{img}">₫500.000</a>'''
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    calls=[]
    def respond(r):
        if r.request.url==img:
            return r.fulfill(path="public/icon-192.png")
        calls.append(r.request.url)
        r.fulfill(body=html,headers={"Access-Control-Allow-Origin":"*"})
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(t):
        hub.get_by_text(t,exact=True).tap()
    tap("Thử Shopee không cần Affiliate")
    tap("Thử một liên kết Shopee")
    field=hub.get_by_label("Liên kết sản phẩm Shopee",exact=True)
    field.fill("https://vn.shp.ee/rgvqk7an")
    hub.get_by_text("Đây là liên kết rút gọn",exact=False).wait_for()
    assert hub.get_by_text("Đọc đúng sản phẩm này").count()==0 and not calls
    field.fill(url+"?ref=123")
    tap("Đọc đúng sản phẩm này")
    rows=p.locator(".offer")
    rows.get_by_text("Đèn đọc sách",exact=True).first.wait_for()
    assert rows.count()==1 and "215.000" in rows.inner_text()
    assert calls==[url]
    file=hub.get_by_label("Đối chiếu bản lưu với liên kết")
    def upload(body):
        file.set_input_files({"name":"page.html","mimeType":"text/html","buffer":body.encode()})
    upload(html.replace("12.34","12.35"))
    hub.get_by_text("Không có sản phẩm khớp mã",exact=False).wait_for()
    upload(html+'<meta property="og:url" content="/product/10/30">')
    hub.get_by_text("Mã sản phẩm trên trang không khớp",exact=False).wait_for()
    upload(html)
    rows.get_by_text("Đèn đọc sách",exact=True).first.wait_for()
    assert rows.count()==1 and calls==[url]
    p.get_by_title("Đổi giao diện").tap()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    query=p.get_by_label("Yêu cầu tìm hàng")
    def paste(value):
        query.evaluate("""(el, value) => {
          const data=new DataTransfer()
          data.setData("text/plain", value)
          el.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,bubbles:true,cancelable:true}))
        }""",value)
    paste("Chia sẻ https://vn.shp.ee/rgvqk7an?tracking=xyz")
    p.get_by_text("Liên kết rút gọn chưa có mã",exact=False).wait_for()
    assert query.input_value()=="https://vn.shp.ee/rgvqk7an" and calls==[url]
    paste("Xem trên Shopee "+url+"?tracking="+"a"*300)
    assert query.input_value()==url
    for theme in ("dark","light"):
        if theme=="light":
            p.get_by_title("Đổi giao diện").tap()
        for width in (320,360,430):
            p.set_viewport_size({"width":width,"height":780})
            assert p.evaluate("document.documentElement.scrollWidth")<=width
    p.get_by_text("Đọc sản phẩm Shopee",exact=True).tap()
    rows.first.wait_for()
    assert calls==[url,url]
    paste(url)
    file=p.get_by_label("Đối chiếu bản lưu Shopee",exact=True)
    partial='<script type="application/ld+json">{"@type":"Product","name":"Đèn bàn mới","offers":{"price":170000,"priceCurrency":"VND"}}</script>'
    upload(html+partial.replace("VND","USD"))
    p.locator("#finder-message").wait_for()
    assert rows.count()==0
    upload(html+partial)
    rows.get_by_text("Đèn bàn mới",exact=True).first.wait_for()
    assert "170.000" in rows.inner_text() and rows.locator("img").first.get_attribute("src")==img
    assert calls==[url,url]
    paste("https://vn.shp.ee/rgvqk7an")
    # The primary search form and the market panel both support archives.
    source=p.locator("#finder form").first.get_by_label("Chọn tệp nguồn Shopee")
    def preview(name,body):
        source.set_input_files({"name":name,"mimeType":"application/octet-stream","buffer":body})
    import plistlib
    def webarchive(link):
        return plistlib.dumps({"WebMainResource":{"WebResourceURL":link,"WebResourceMIMEType":"text/html","WebResourceData":html.encode()}},fmt=plistlib.FMT_BINARY)
    preview("page.webarchive",webarchive("https://shopee.vn/product/12/36"))
    p.get_by_text("Mã sản phẩm trên trang không khớp",exact=False).first.wait_for()
    preview("page.webarchive",webarchive(url+"?tracking=removed"))
    confirm=p.get_by_text("Đúng sản phẩm · Xem phân tích",exact=True)
    confirm.wait_for()
    assert p.get_by_text("Xem trang gốc theo mã ↗").get_attribute("href")==url
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    confirm.tap()
    rows.get_by_text("Đèn đọc sách",exact=True).first.wait_for()
    assert rows.count()==1
    paste("https://vn.shp.ee/rgvqk7an")
    csv="Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Offer Link,Commission Rate\n"
    csv+=f"12,34,Loa thử,200000,{img},{url},https://vn.shp.ee/rgvqk7an,10%"
    preview("feed.csv",csv.encode())
    confirm.tap()
    rows.get_by_text("Loa thử",exact=True).first.wait_for()
    assert rows.count()==1 and "200.000" in rows.inner_text()
    assert calls==[url,url],calls
    b.close()
