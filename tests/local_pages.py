"""Đọc trang Safari giả lập, kiểm tra lọc sàn, giá và quyền riêng tư."""
import plistlib
import shutil
from playwright.sync_api import sync_playwright

photo = "https://down-vn.img.susercontent.com/file/test"
other = "https://vn-live.slatic.net/p/x.jpg"
shop = f'<a href="https://shopee.vn/product/12/34"><img alt="Tai nghe xanh" src="{photo}">₫150.000</a>'
laz = f'<a href="https://www.lazada.vn/products/tai-nghe-i321-s456.html"><img alt="Tai nghe tím" src="{other}">₫180.000</a>'
def archive(body):
    data = plistlib.dumps({"WebMainResource": {
        "WebResourceURL":"https://shopee.vn/search?keyword=test",
        "WebResourceMIMEType":"text/html",
        "WebResourceData":body.encode(),
    }},fmt=plistlib.FMT_BINARY)
    return dict(name="page.webarchive",mimeType="application/x-webarchive",buffer=data)
def html(body):
    return dict(name="test.html",mimeType="text/html",buffer=body.encode())

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    calls = []
    def intercept(r):
        calls.append(r.request.url)
        r.fulfill(path="public/icon-192.png")
    p.route("https://*/**",intercept)
    p.goto("http://localhost:4173/#tim-hang")
    p.get_by_label("Yêu cầu tìm hàng").fill("tai nghe dưới 200k")
    p.get_by_text("Đọc nhiều sản phẩm từ Safari",exact=True).tap()
    field = p.get_by_label("Chọn tối đa 5 trang Safari")
    status = p.locator("#offer-status")
    offers = p.locator(".finder .offer")
    bad = html("<script>window.ran=true</script>")
    page = html('<link rel="canonical" href="https://www.lazada.vn/catalog/">'+laz)
    field.set_input_files([archive(shop),page,bad,archive(shop),archive(shop.replace("12/34","12/35").replace("150.000","250.000"))])
    status.get_by_text("2 sản phẩm mới phù hợp",exact=True).wait_for()
    assert "Trang 3" in status.inner_text() and "Đã gộp 1" in status.inner_text()
    assert offers.count()==2 and not p.evaluate("!!window.ran")
    field.set_input_files([archive(shop),page,archive(shop.replace("150.000","190.000"))])
    status.get_by_text("Bỏ 1 mã",exact=False).wait_for()
    assert offers.count()==1 and "Tai nghe tím" in offers.inner_text()
    p.get_by_title("Đổi giao diện").tap()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":790})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    p.get_by_role("group",name="Nguồn tìm hàng").get_by_text("Shopee",exact=True).tap()
    p.get_by_placeholder("Chạm và giữ để dán",exact=True).evaluate("""(e,html)=>{
        const d=new DataTransfer();
        d.setData("text/html",html);
        e.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:d}));
    }""",shop+laz)
    offers.first.wait_for()
    assert offers.count()==1 and "Tai nghe xanh" in offers.inner_text()
    assert not set(calls)-{photo,other},calls
    b.close()
