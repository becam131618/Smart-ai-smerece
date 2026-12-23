"""Săn riêng Shopee với phản hồi giả lập. Không gửi yêu cầu ra ngoài."""
import shutil
from playwright.sync_api import sync_playwright
url="https://example.org/shopee.csv"
photo="https://down-vn.img.susercontent.com/file/test"
csv=("Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Sales,Rating Star\n"
     f"12,34,Tai nghe thử,125000,{photo},https://shopee.vn/product/12/34,10%,200,4.8")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(8000)
    calls=[]
    def respond(route):
        calls.append(route.request.url)
        if route.request.url==url:
            route.fulfill(body=csv, headers={"Access-Control-Allow-Origin":"*"})
        elif route.request.url==photo:
            route.fulfill(path="public/icon-192.png")
        else:
            route.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#tim-hang")
    def tap(label):
        p.get_by_text(label,exact=True).first.tap()
    status=p.locator("#offer-status")
    hub=p.locator("#nguon-san")
    p.locator(".hunt-options summary").first.tap()
    tap("Săn riêng Shopee")
    status.get_by_text("Chưa có nguồn Shopee",exact=False).wait_for()
    tap("Thiết lập danh mục Shopee →")
    hub.locator("input[type=file]").set_input_files({"name":"test.csv","mimeType":"text/csv","buffer":csv.encode()})
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    p.reload()
    p.locator(".hunt-options summary").first.tap()
    p.locator(".shopee-run").get_by_text("Tệp trên máy",exact=False).wait_for()
    p.get_by_label("Yêu cầu tìm hàng").fill("Tai nghe dưới 150k hoa hồng từ 9%")
    tap("Săn riêng Shopee")
    status.get_by_text("1 sản phẩm mới phù hợp").wait_for()
    assert "Tệp nhập" in status.inner_text() and "bộ đếm trực tuyến" not in status.inner_text()
    tap("Quản lý nguồn Shopee")
    hub.locator("select").select_option("url")
    hub.locator('input[type=url],input:not([type])').first.fill(url)
    p.once("dialog",lambda d:d.accept())
    tap("Kiểm tra và lưu URL")
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    tap("Săn riêng Shopee")
    status.get_by_text("Đã ghi 1 mốc",exact=False).wait_for()
    assert "URL vừa đọc" in status.inner_text()
    assert calls.count(url)==2 and set(calls)<={url,photo},calls
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    p.set_viewport_size({"width":360,"height":800})
    p.locator("#finder form").first.screenshot(path="/tmp/shopee70.png")
    assert p.locator(".offer img").first.get_attribute("src")==photo
    tap("Duyệt vào kho")
    tap("Xác nhận lưu kho")
    tap("Giao việc cho 7 nhân viên AI")
    p.locator(".team-board").get_by_text("Phân công 7 nhân viên").wait_for()
    b.close()
