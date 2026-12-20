"""Kiểm tra cảnh báo, giao việc và quay lại đúng sàn. Không gọi mạng thật."""
import shutil
from datetime import datetime,timedelta,timezone
from playwright.sync_api import sync_playwright

day=(datetime.now(timezone(timedelta(hours=7))).date()-timedelta(days=1)).isoformat()
home="http://localhost:4173/"
url="https://example.org/tiktok.csv"
def csv(link):
    return ("SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End\n"
            f"A,Đèn,{link},120000,https://example.org/test.jpg,10%,20,40,{day}")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    requests=[]
    def respond(route):
        if route.request.url==url:
            requests.append(url)
            route.fulfill(status=200 if len(requests)==1 else 403,body=csv("https://shop.tiktok.com/view/product/12345678"),headers={"Access-Control-Allow-Origin":"*"})
        else:
            route.abort()
    p.route("https://*/**",respond)
    p.goto(home+"#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(text):
        hub.get_by_text(text,exact=True).tap()
    tap("Lazada")
    hub.locator("input[type=file]").set_input_files({"name":"laz.csv","mimeType":"text/csv","buffer":csv("https://lazada.vn/products/den-i123.html").encode()})
    hub.get_by_text("Đã lưu nguồn Lazada",exact=False).wait_for()
    tap("TikTok Shop")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    tap("Kiểm tra và lưu URL")
    hub.get_by_text("Đã lưu nguồn TikTok Shop",exact=False).wait_for()
    tap("Kiểm tra tất cả nguồn đã lưu")
    hub.get_by_text("Đọc được 1/2 nguồn đã lưu · 1 lỗi").wait_for()
    p.goto(home+"#dieu-hanh")
    brief=p.locator(".source-brief")
    brief.locator("summary").tap()
    assert "Khắc phục lỗi nguồn" in brief.locator("summary").inner_text(),brief.inner_text()
    assert "HTTP 403" in brief.inner_text() and "20 → 40" in brief.inner_text()
    for w in (320,360,430):
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    brief.get_by_text("Giao Linh nghiên cứu · Lazada",exact=True).tap()
    brief.get_by_text("Xem nhiệm vụ Lazada").wait_for()
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for()
    p.reload()
    brief.locator("summary").tap()
    brief.get_by_text("Xem nhiệm vụ Lazada").tap()
    modal=p.locator(".modal")
    assert modal.locator("textarea").first.input_value()=="Lazada · Đánh giá A · Đèn"
    modal.get_by_text("Mở danh mục Lazada →").tap()
    hub.locator(".source-card[aria-pressed=true]").get_by_text("Lazada ✓").wait_for()
    assert len(requests)==2
    browser.close()
