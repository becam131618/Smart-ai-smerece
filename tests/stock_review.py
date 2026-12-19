"""Đối chiếu kho khi giá vượt bộ lọc và chuyển tới văn phòng AI."""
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
    for i in range(1,2):
        price,rate,sales=(180000,10,100) if len(calls)==1 else (250000,12,120)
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
    tap("Duyệt vào kho")
    tap("Xác nhận lưu kho")
    box.get_by_text("Mở phân công · SH-12-1").wait_for()
    p.reload()
    tap("Quét lại nguồn")
    panel=p.locator(".stock-review")
    panel.get_by_text("Kho cần xem lại").wait_for()
    assert "180.000 → 250.000" in panel.inner_text()
    assert "10% → 12%" in panel.inner_text()
    assert "100 → 120" in panel.inner_text()
    assert "Phù hợp · 0" in box.inner_text()
    for _ in range(2):
        assert p.evaluate("document.documentElement.scrollWidth")<=360
        p.get_by_title("Đổi giao diện").tap()
    button=panel.get_by_text("Duyệt cập nhật kho")
    button.tap()
    assert button.is_visible()
    panel.get_by_label("Tôi đã đối chiếu",exact=False).check()
    button.tap()
    panel.get_by_text("Phân công sau cập nhật · SH-12-1").tap()
    assert "SH-12-1" in p.locator("main").inner_text()
    p.goto("http://localhost:4173/#san-moi")
    p.reload()
    box.get_by_text("Phù hợp · 0").wait_for()
    assert not panel.count()
    print("STOCK PASS")
