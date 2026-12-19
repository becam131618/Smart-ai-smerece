"""Hai danh mục mô phỏng, một sàn lỗi và phục hồi sau khi tải lại."""
from datetime import datetime, timedelta, timezone
import shutil
from playwright.sync_api import sync_playwright

day = (datetime.now(timezone(timedelta(hours=7))).date()-timedelta(days=1)).isoformat()
sources = {"Shopee":"https://shopee.vn/product/12/34",
           "Lazada":"https://www.lazada.vn/products/den-i123-s456.html"}
phase = 0

def respond(route):
    name = route.request.url.split("/")[-1]
    if name not in sources or (phase == 1 and name == "Lazada"):
        return route.abort()
    price = 100000 + phase*10000
    body = ("Mã sản phẩm,Tên sản phẩm,Giá bán,Ngành hàng,Nhà bán,Hoa hồng,Link sản phẩm,Ảnh sản phẩm,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\n"
            f"{name},Đèn {name},{price},Gia dụng,Shop,5%,{sources[name]},https://example.org/img,10,20,{day}")
    route.fulfill(body=body,headers={"Access-Control-Allow-Origin":"*"})

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    for name in sources:
        hub.get_by_text(name,exact=True).tap()
        hub.locator("select").select_option("url")
        hub.locator("input").fill("https://example.org/"+name)
        hub.get_by_text("Kiểm tra và lưu URL").tap()
        hub.get_by_text("Đã lưu nguồn "+name,exact=False).wait_for()
    hub.get_by_text("Săn hàng mỗi ngày",exact=True).tap()
    box=p.locator(".daily-watch")
    def tap(label):
        box.get_by_text(label,exact=True).tap()
    tap("Thiết lập")
    box.locator("select").select_option("feeds")
    tap("Quét và lưu theo dõi")
    tap("Tăng theo tuần và có hoa hồng · 2")
    assert box.locator(".offer").count()==2
    phase=1
    tap("Quét lại nguồn")
    box.get_by_text("Lazada · Chưa cập nhật").wait_for()
    tap("Biến động · 1")
    assert "Đèn Shopee" in box.locator(".offer").inner_text()
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    p.reload()
    box.get_by_text("Lazada · Chưa cập nhật").wait_for()
    p.get_by_title("Đổi giao diện").tap()
    phase=2
    tap("Quét lại nguồn")
    tap("Biến động · 2")
    assert "Mới · 0" in box.inner_text()
    assert "100.000 → 120.000" in box.inner_text()
    assert "110.000 → 120.000" in box.inner_text()
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    print("DAILY MARKETS PASS")
