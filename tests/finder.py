"""Kiểm tra tìm ngoài kho bằng nguồn chặn và nguồn giả lập, không gọi sàn."""
import shutil
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright

today = datetime.now(timezone.utc).date()
views = {str(today - timedelta(days=i)): 20 if i < 8 else 10 for i in range(1, 15)}
feed = "https://example.org/offers"
photo = "https://salt.tikicdn.com/test.jpg"
entry = dict(name="Tai nghe thử", code="NEW", price=230000, feedCommission=12,
             category="Công nghệ", url="https://shopee.vn/product/111/222", photo=photo)
listing = dict(name="Tai nghe Tiki thử", id=123, price=150000, quantity_sold=dict(value=45),
               thumbnail_url=photo, url_path="tai-nghe-p123.html?spid=78")
calls = []
blocked = False

def respond(route):
    url = route.request.url
    calls.append(url)
    headers = {"Access-Control-Allow-Origin": "*"}
    if url == photo:
        route.fulfill(path="public/icon-192.png")
    elif url == feed:
        route.fulfill(json=[entry], headers=headers)
    elif blocked:
        route.abort()
    elif url.startswith("https://vi.wikipedia.org/"):
        route.fulfill(json={"query": {"pages": [dict(title="Tai nghe", pageviews=views)]}}, headers=headers)
    elif url.startswith("https://tiki.vn/"):
        assert parse_qs(urlsplit(url).query)["q"] == ["Tai nghe"]
        route.fulfill(json={"data": [listing]}, headers=headers)
    else:
        raise AssertionError(url)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 360, "height": 780}, is_mobile=True, has_touch=True)
    page.set_default_timeout(6500)
    page.route("https://*/**", respond)
    page.goto("http://localhost:4173/#tim-hang")
    box = page.locator(".finder")
    def tap(name):
        box.get_by_text(name, exact=True).tap()
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth") <= 360

    box.wait_for()
    assert not calls
    fits()
    tap("Tìm hàng")
    box.get_by_text("1 sản phẩm mới phù hợp").wait_for()
    box.locator("img").evaluate("e=>e.decode()")
    assert "45" in box.inner_text()
    assert "Tai nghe · +100%" in box.inner_text()
    fits()
    assert page.locator(".finder .offer a").get_attribute("href") == "https://tiki.vn/tai-nghe-p123.html?spid=78"
    tap("Duyệt vào kho")
    tap("Đã duyệt TK-123 · Mở chiến dịch →")
    assert page.get_by_label("Sản phẩm chiến dịch").input_value() == "TK-123"
    page.goto("http://localhost:4173/#tim-hang")
    tap("Tìm hàng")
    box.get_by_text("0 sản phẩm mới phù hợp").wait_for()
    blocked = True
    page.get_by_title("Đổi giao diện").tap()
    page.locator(".dark").wait_for()
    tap("Tìm hàng")
    box.get_by_text("Chưa đọc được nguồn nào", exact=False).wait_for()
    assert "Chưa có dữ liệu sản phẩm" in box.inner_text()
    assert not box.locator(".offer").count()
    fits()
    tap("Nguồn hàng và đăng nhập")
    tap("Kết nối danh mục nhà cung cấp →")
    page.locator("#supplier-source input").fill(feed)
    page.get_by_text("Quét ngay", exact=True).tap()
    page.get_by_text("Tự quét khi mở", exact=True).tap()
    box.get_by_label("Yêu cầu tìm hàng").fill("Tìm tai nghe Shopee dưới 500k hoa hồng từ 10%")
    calls.clear()
    tap("Tìm hàng")
    box.get_by_text("1 sản phẩm mới phù hợp").wait_for()
    assert "Tai nghe thử" in box.inner_text()
    assert "12%" in box.inner_text()
    assert not any(u.startswith("https://tiki.vn/") for u in calls)
    assert box.locator(".market-links a").first.get_attribute("href") == "https://shopee.vn/search?keyword=tai%20nghe"
    fits()
    tap("Lưu kho và tạo bản nháp")
    tap("Bài Facebook")
    preview=page.locator("#preview")
    preview.get_by_text("Bài Facebook · NEW",exact=True).wait_for()
    assert entry["url"] in preview.inner_text()
    assert "Bản nháp" in preview.inner_text()
    fits()
    page.reload()
    preview.get_by_text("Bài Facebook · NEW",exact=True).wait_for()
    assert entry["url"] in preview.inner_text()
    print("FINDER PASS")
