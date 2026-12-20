"""Dán danh sách sản phẩm trên điện thoại, không gửi nội dung sang dịch vụ."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    calls=[]
    def intercept(r):
        calls.append(r.request.url)
        r.fulfill(path="public/icon-192.png")
    p.route("https://*/**",intercept)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(label):
        hub.get_by_text(label,exact=True).tap()
    def paste(market,html):
        hub.get_by_label("Dán sản phẩm "+market).evaluate("""(e,html)=>{
        const d=new DataTransfer();
        d.setData("text/plain","https://vn.shp.ee/short");
        if(html)d.setData("text/html",html);
        e.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:d}));
        }""",html)
    tap("Shopee")
    tap("Thử Shopee không cần Affiliate")
    tap("Dán nhiều sản phẩm từ Shopee")
    paste("Shopee","")
    hub.get_by_text("Bản sao chỉ có văn bản",exact=False).wait_for()
    img="https://down-vn.img.susercontent.com/file/x"
    card=f'<a href="https://shopee.vn/product/1/2?ref=x"><img alt="Tai nghe xanh" src="{img}">₫150.000</a>'
    paste("Shopee",card.replace("https://shopee.vn",""))
    hub.get_by_text("Không thấy liên kết",exact=False).wait_for()
    paste("Shopee",card.replace("₫150.000",""))
    hub.get_by_text("1 giá không rõ",exact=False).wait_for()
    paste("Shopee",card+card+card.replace("1/2","1/3").replace("xanh","đỏ")+card.replace(img,"https://example.org/x").replace("1/2","1/4")+'<script>window.ran=true</script>')
    p.get_by_text("2 sản phẩm mới phù hợp",exact=True).wait_for()
    assert p.locator(".offer").count()==2
    assert not p.evaluate("!!window.ran")
    assert "Nội dung đã dán" in p.locator("#offer-status").inner_text()
    tap("Lazada")
    tap("Thử Lazada không cần Affiliate")
    tap("Dán nhiều sản phẩm từ Lazada")
    other="https://vn-live.slatic.net/p/x.jpg"
    paste("Lazada",f'<a href="https://www.lazada.vn/products/den-i123.html"><img title="Đèn bàn" src="{other}">230.000 ₫</a>')
    p.locator(".offer").get_by_text("Đèn bàn",exact=True).first.wait_for()
    p.get_by_title("Đổi giao diện").tap()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    assert not set(calls)-{img,other},calls
    b.close()
