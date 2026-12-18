"""Quét danh sách từ bản lưu Safari, xếp hạng, chọn biến thể và mở quy trình."""
import json
import plistlib
import shutil
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

day = datetime.now(timezone(timedelta(hours=7))).date() - timedelta(days=1)
img = "https://down-vn.img.susercontent.com/file/"
ld = {"@type":"ItemList","itemListElement":[{"item":{"@type":"Product",
      "url":"/product/13/32","name":"Tai nghe xanh","image":img+"green",
      "offers":{"priceCurrency":"VND","price":"135000"}}}]}
html = f'''
<script>window.ran=true</script><img src="https://example.org/reject">
<script type="application/ld+json">{json.dumps(ld)}</script>
<a href="/Tai-nghe-i.12.34?tracking=1"><img alt="Tai nghe trắng" src="{img}white">
<del>₫450.000</del><div><span>₫</span><b>250.000</b><small>Đã bán 235</small></div></a>
<a href="/product/12/34"><img alt="Tai nghe trắng" src="{img}white">₫250.000</a>
<a href="/product/12/35"><img alt="Ảnh bên ngoài" src="https://example.org/x">₫250.000</a>
<a href="/product/12/36"><img alt="Giá không rõ" src="{img}skip">₫100.000 - ₫200.000</a>
<a href="https://shopee.vn.evil.test/product/12/37"><img alt="Sai trang" src="{img}skip">₫250.000</a>
<a href="/product/12/38"><img alt="Giá bên ngoài" src="{img}skip"></a><div>₫300.000</div>'''
archive = plistlib.dumps({"WebMainResource":{"WebResourceMIMEType":"text/html",
    "WebResourceURL":"https://shopee.vn/search?keyword=test",
    "WebResourceData":html.encode()}},fmt=plistlib.FMT_BINARY)
csv = f"""Shop ID,Item ID,Product Name,Product Link,Image URL,Price Min,Price Max,Sales,Rating Star,Commission Rate,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày
12,35,Tai nghe khác,https://shopee.vn/product/12/35,{img}white,99000,99000,7000,4.0,30%,10,200,{day}
12,34,Tai nghe trắng,https://shopee.vn/product/12/34,{img}white,120000,250000,235,4.8,12%,20,50,{day}"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":800}, is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    errors=[]
    p.on("pageerror", lambda e:errors.append(str(e)))
    calls=[]
    def respond(r):
        calls.append(r.request.url)
        if r.request.url in [img+"green",img+"white"]:
            r.fulfill(path="public/icon-192.png")
        else:
            r.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#shopee-affiliate")
    def tap(name):
        p.get_by_text(name,exact=True).first.tap()
    def fits():
        assert not errors,errors
        assert p.evaluate("document.documentElement.scrollWidth")<=360
    def upload(label,name,content,mime):
        with p.expect_file_chooser() as fc:
            tap(label)
        fc.value.set_files({"name":name,"buffer":content,"mimeType":mime})
    upload("Quét trang Shopee đã lưu","store.webarchive",archive,"application/x-webarchive")
    p.get_by_text("2 sản phẩm mới phù hợp",exact=True).wait_for()
    rows=p.locator(".offer")
    assert rows.count()==2
    assert rows.first.locator("a").get_attribute("href")=="https://shopee.vn/Tai-nghe-i.12.34"
    assert "235 theo trang Shopee" in rows.first.inner_text()
    assert "Cần kiểm chứng sức mua" in rows.first.inner_text()
    rows.first.locator("img").evaluate("e=>e.decode()")
    assert not p.evaluate("!!window.ran")
    fits()
    search=p.get_by_label("Yêu cầu tìm hàng")
    search.fill("tai nghe dưới 200k")
    tap("Lọc lại trên danh sách Shopee vừa đọc")
    p.get_by_text("1 sản phẩm mới phù hợp",exact=True).wait_for()
    assert "SH-13-32" in rows.first.inner_text()
    assert rows.first.locator("img").get_attribute("src")==img+"green"
    assert not set(calls)-{img+"white",img+"green"}, calls
    upload("Chọn tệp sản phẩm","products.csv",csv.encode(),"text/csv")
    p.get_by_text("Ưu tiên đối chiếu",exact=True).wait_for()
    assert "SH-12-34" in rows.first.inner_text()
    tap("Ưu tiên đối chiếu")
    fits()
    rows.first.screenshot(path="/tmp/offer370.png")
    tap("Duyệt vào kho")
    dialog=p.locator(".offer-review")
    dialog.locator("[name=variant]").fill("Màu trắng")
    dialog.locator("[name=price]").fill("220000")
    tap("Lưu kho và mở phân công 7 nhân viên")
    assert dialog.is_visible()
    dialog.locator("[name=price]").fill("150000")
    assert "18.000" in dialog.inner_text()
    assert dialog.evaluate("e=>e.scrollWidth<=e.clientWidth")
    tap("Lưu kho và mở phân công 7 nhân viên")
    board=p.locator(".team-board")
    board.get_by_text("Dữ liệu Shopee khi lưu kho").wait_for()
    assert "Màu trắng" in board.inner_text()
    assert "150.000" in board.inner_text()
    tap("Bắt đầu giao việc")
    tap("Duyệt và chuyển cho Linh")
    assert "20 → 50" in board.locator(".team-result").last.inner_text()
    p.get_by_title("Đổi giao diện").tap()
    p.goto("http://localhost:4173/#van-phong")
    p.reload()
    p.locator("main section").first.get_by_text("Tai nghe trắng · Màu trắng",exact=True).tap()
    assert "4,8/5" in board.inner_text() and "12%" in board.inner_text()
    fits()
    p.screenshot(path="/tmp/office370.png")
    print("SHOPEE PHONE PASS")
