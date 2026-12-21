"""Theo dõi giá từ trang công khai giả lập, kiểm tra lại sau khi tải trang."""
import shutil
from playwright.sync_api import sync_playwright

img="https://down-vn.img.susercontent.com/file/test"
shop="https://shopee.vn/product/12/34"
laz="https://www.lazada.vn/products/tai-nghe-i123-s456.html"
other="https://vn-live.slatic.net/p/test.jpg"
html=f'<a href="{shop}?ref=test"><img alt="Tai nghe xanh" src="{img}">₫150.000</a><a href="{laz}"><img alt="Tai nghe tím" src="{other}">₫120.000</a>'
calls=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6500)
    def respond(r):
        address=r.request.url
        if address in (img,other):
            return r.fulfill(path="public/icon-192.png")
        calls.append(address)
        if address==shop and calls.count(shop)==1:
            return r.fulfill(body=html.replace("150.000","110.000"),headers={"Access-Control-Allow-Origin":"*"})
        r.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#tim-hang")
    def tap(text):
        p.get_by_text(text,exact=True).first.tap()
    tap("Đọc nhiều sản phẩm từ Safari")
    def paste(body):
        p.get_by_placeholder("Chạm và giữ để dán",exact=True).evaluate("""(e,html)=>{
            const d=new DataTransfer()
            d.setData("text/html",html)
            e.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:d}))
        }""",body)
    paste(html)
    for n in (1,2):
        tap("Theo dõi giá")
        p.get_by_text(f"Giá đang theo dõi · {n}/5",exact=True).wait_for()
    p.reload()
    tap("Giá đang theo dõi · 2/5")
    assert calls==[]
    check="Kiểm tra lại giá cả danh sách"
    tap(check)
    status=p.locator("#offer-status")
    status.get_by_text("Giảm 40.000",exact=False).wait_for()
    assert "Chưa đọc được giá" in status.inner_text()
    assert sorted(calls)==sorted([shop,laz]),calls
    assert p.locator(".offer").count()==1
    assert "Giảm 40.000" in p.locator(".offer").inner_text()
    tap(check)
    p.get_by_role("alert").get_by_text("Thử mở nguồn",exact=False).wait_for()
    assert p.locator(".offer").count()==0
    tap("Đọc nhiều sản phẩm từ Safari")
    paste(html.replace("150.000","140.000"))
    p.locator(".offer .sales-evidence").filter(has_text="Giảm 10.000").first.wait_for()
    assert len(calls)==4
    p.get_by_title("Đổi giao diện").tap()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    tap("Bỏ theo dõi")
    p.get_by_text("Giá đang theo dõi · 1/5",exact=True).wait_for()
    tap("Bỏ theo dõi")
    p.get_by_text("Giá đang theo dõi · 1/5",exact=True).wait_for(state="detached")
    b.close()
