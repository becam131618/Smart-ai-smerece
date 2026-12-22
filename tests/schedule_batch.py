"""Hai sàn giả lập, ba lịch, đọc công khai và phục hồi bằng bản lưu."""
import json
import shutil
import time
from playwright.sync_api import sync_playwright

shop = "https://shopee.vn/product/12/34"
laz = "https://www.lazada.vn/products/den-i456-s700.html"
def html(url, price, status):
    image = "https://vn-live.slatic.net/p/den.jpg" if url == laz else "https://down-vn.img.susercontent.com/file/item"
    item = {"@type":"Product", "name":"Đèn bàn", "url":url, "image":image,
            "offers":{"price":price,"priceCurrency":"VND","availability":"https://schema.org/"+status}}
    return f'<link rel="canonical" href="{url}"><script type="application/ld+json">{json.dumps(item)}</script>'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7500)
    calls=[]
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    def respond(route):
        calls.append(route.request.url)
        if route.request.url==shop:
            return route.fulfill(body=html(shop,150000,"OutOfStock"),headers={"Access-Control-Allow-Origin":"*"})
        route.abort()
    p.route("https://*/**",respond)
    base="http://localhost:4173/"
    p.goto(base+"#dong-bo")
    with p.expect_download() as saved:
        p.get_by_text("Xuất sao lưu",exact=True).tap()
    data=json.loads(saved.value.path().read_text())
    for code,url in [("A",shop),("B",laz)]:
        product=dict(code=code,name="Đèn bàn "+code,price=150000,category="Gia dụng",url=url)
        data["products"].append(product)
        draft=dict(**product,link=url,id=code,body="Đèn",approved=True,updated=10,sample=False,affiliate=False,format="Bài Facebook")
        for channel in (["Facebook","Zalo"] if code=="A" else ["TikTok"]):
            data["posts"].append(dict(id=channel,channel=channel,source=draft,approved=True,at=int(time.time()*1000)+3600000))
        data["drafts"].append(draft)
    p.once("dialog",lambda d:d.accept())
    p.get_by_label("Nhập sao lưu JSON").set_input_files(dict(name="test.json",mimeType="application/json",buffer=json.dumps(data).encode()))
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for()
    p.goto(base+"#lich-dang")
    batch=p.get_by_role("region",name="Kiểm tra hàng loạt")
    batch.get_by_text("Kiểm tra 2 sản phẩm",exact=True).tap()
    batch.get_by_text("Đã đọc 1/2",exact=False).wait_for()
    assert calls==[shop,laz],calls
    assert "2 lịch tạm dừng" in batch.inner_text()
    batch.locator("button").filter(has_text="Đèn bàn B").tap()
    assert p.get_by_label("Sản phẩm trong lịch").input_value()=="B"
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    batch.locator("input").set_input_files([
        dict(name=str(i)+".html",mimeType="text/html",buffer=html(url,price,"InStock").encode())
        for i,(url,price) in enumerate([(shop,150000),(laz,160000)])])
    batch.get_by_text("Đã đọc 2/2",exact=False).wait_for()
    assert "khác giá kho" in batch.inner_text()
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for(state="hidden")
    p.reload()
    p.locator("article").get_by_text("Chờ duyệt",exact=True).first.wait_for()
    assert p.locator("article").get_by_text("Chờ duyệt",exact=True).count()==2
    assert p.locator("article").get_by_text("Cần kiểm tra nguồn",exact=True).count()==1
    assert not errors,errors
    browser.close()
