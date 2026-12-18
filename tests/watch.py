"""Theo dõi nguồn trên điện thoại, tự quét và phục hồi khi nguồn lỗi."""
import shutil
from playwright.sync_api import sync_playwright

url="https://example.org/watch.csv"
calls=[]
def feed(route):
    calls.append(1)
    if len(calls)>2:
        route.abort()
        return
    data="Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Sales\n"
    for i in range(1,len(calls)+1):
        price,rate,sales=(180000,10,100) if len(calls)==1 else (150000,12,120)
        data+=f"12,{i},Tai nghe {i},{price},https://down-vn.img.susercontent.com/file/{i},https://shopee.vn/product/12/{i},{rate}%,{sales}\n"
    route.fulfill(body=data,headers={"Access-Control-Allow-Origin":"*"})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800}, is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6500)
    p.route(url,feed)
    p.route("https://down-vn.img.susercontent.com/**",lambda r:r.fulfill(path="public/icon-192.png"))
    p.clock.install()
    p.goto("http://localhost:4173/#san-moi")
    box=p.locator(".daily-watch")
    def tap(label):
        box.get_by_text(label,exact=True).tap()
    tap("Thiết lập")
    box.locator("select").select_option("url")
    box.locator("[name=url]").fill(url)
    box.locator("[name=query]").fill("Tai nghe dưới 200k")
    tap("Quét và lưu theo dõi")
    box.get_by_text("Phù hợp · 1").wait_for()
    assert "Mới · 0" in box.inner_text()
    p.reload()
    box.get_by_text("Phù hợp · 1").wait_for()
    assert len(calls)==1
    p.clock.fast_forward(86400000)
    box.get_by_text("Mới · 1").wait_for()
    assert len(calls)==2
    pick=p.locator(".control-desk .desk-pick")
    assert "Tai nghe 2" in pick.inner_text()
    pick.tap()
    assert box.locator(".offer").count()==1
    assert "SH-12-2" in box.locator(".offer").inner_text()
    tap("← Trở về danh sách phù hợp")
    assert box.locator(".offer").count()==2
    tap("Biến động · 1")
    text=box.locator(".offer").inner_text()
    assert "180.000 → 150.000" in text and "10% → 12%" in text and "100 → 120" in text
    p.get_by_title("Đổi giao diện").tap()
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    p.wait_for_timeout(350)
    p.screenshot(path="/tmp/watch380.png")
    tap("Quét lại nguồn")
    box.locator('[role=alert]').wait_for()
    tap("Mới · 1")
    assert "Tai nghe 2" in box.locator(".offer").inner_text()
    tap("Duyệt vào kho")
    tap("Xác nhận lưu kho")
    box.get_by_text("Mở phân công · SH-12-2").wait_for()
    tap("Phù hợp · 1")
    tap("Duyệt vào kho")
    tap("Lưu kho và tạo bản nháp")
    tap("Bài Facebook")
    preview=p.locator("#preview")
    preview.get_by_text("Bài Facebook · SH-12-1",exact=True).wait_for()
    assert "https://shopee.vn/product/12/1" in preview.inner_text()
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    p.locator(".dock button").first.tap()
    box.get_by_text("Phù hợp · 0").wait_for()
    p.once("dialog",lambda d:d.accept())
    tap("Dừng theo dõi")
    p.reload()
    box.get_by_text("Thiết lập").wait_for()
    assert len(calls)==3
    print("WATCH PASS")
