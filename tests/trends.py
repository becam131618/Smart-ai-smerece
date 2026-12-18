"""Ba ngày theo dõi nguồn giả lập, không gọi sàn."""
import shutil
from playwright.sync_api import sync_playwright

url = "https://example.org/daily.csv"
counts = [[100, 100, 1000], [110, 110, 1005], [130, 140, 1030]]
calls = []

def feed(route):
    day = len(calls)
    calls.append(day)
    csv = "Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Sales,Rating Star\n"
    for i, sold in enumerate(counts[day], 1):
        rating = 4.1 if i == 3 else 4.8
        csv += f"12,{i},Tai nghe {i},150000,https://down-vn.img.susercontent.com/file/{i},https://shopee.vn/product/12/{i},12%,{sold},{rating}\n"
    route.fulfill(body=csv, headers={"Access-Control-Allow-Origin": "*"})

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":800}, is_mobile=True, has_touch=True, service_workers="block")
    p.set_default_timeout(6500)
    p.route(url, feed)
    p.route("https://down-vn.img.susercontent.com/**", lambda r:r.fulfill(path="public/icon-192.png"))
    p.clock.install()
    p.goto("http://localhost:4173/#san-moi")
    box = p.locator(".daily-watch")
    box.get_by_text("Thiết lập", exact=True).tap()
    box.locator("select").select_option("url")
    box.locator("[name=url]").fill(url)
    box.get_by_text("Quét và lưu theo dõi").tap()
    box.get_by_text("Phù hợp · 3").wait_for()
    for day in range(2):
        assert box.locator(".desk-pick").count() == 0
        p.clock.fast_forward(86400000)
        p.wait_for_function("document.querySelector('.daily-watch').innerText.includes('Biến động · 3')")
        box.get_by_text("Xu hướng hôm nay").wait_for()
    box.get_by_text("0 tăng theo tuần · 2 tín hiệu sớm").wait_for()
    p.reload()
    cards = box.locator(".desk-pick")
    cards.first.wait_for()
    assert len(calls) == 3 and cards.count() == 2
    assert "Tai nghe 2" in cards.first.inner_text()
    assert "Tai nghe 2" in p.locator(".control-desk .desk-pick").inner_text()
    p.get_by_title("Đổi giao diện").tap()
    for width in [320, 360, 430]:
        p.set_viewport_size({"width":width,"height":800})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    cards.nth(1).tap()
    assert "SH-12-1" in box.locator(".offer").inner_text()
    cards.first.tap()
    assert "SH-12-2" in box.locator(".offer").inner_text()
    print("TRENDS PASS")
