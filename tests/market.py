"""So sánh nhà bán từ tập tin và nhiều URL giả lập trên màn hình nhỏ."""
from datetime import datetime, timedelta, timezone
import shutil
from playwright.sync_api import sync_playwright

end = (datetime.now(timezone(timedelta(hours=7))).date() - timedelta(days=1)).isoformat()
header = "Mã sản phẩm,Tên sản phẩm,Giá bán,Nhà bán,Link sản phẩm,Hoa hồng,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\n"
a = header+f"XYZ,Tai nghe xanh,290000,Cửa hàng A,https://shopee.vn/product/111/222,12%,20,45,{end}"
b = header+f"XYZ,Tai nghe xanh,250000,Cửa hàng B,https://shopee.vn/product/555/666,10%,10,9,{end}"
feeds = {"https://example.org/a": a, "https://example.org/b": b}
calls = []

def serve(route):
    url = route.request.url
    calls.append(url)
    if url in feeds:
        route.fulfill(body=feeds[url], headers={"Access-Control-Allow-Origin": "*"})
    else:
        route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True)
    page.set_default_timeout(6500)
    page.route("https://*/**",serve)
    page.goto("http://localhost:4173/#tim-hang")
    box=page.locator(".finder")
    def tap(label):
        page.get_by_text(label,exact=True).first.tap()
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth") <= 360
    tap("Phân tích tệp nhà cung cấp")
    box.locator("#supplier-files input[type=file]").set_input_files([
        {"name": f"{i}.csv", "mimeType":"text/csv","buffer":content.encode()}
        for i,content in enumerate([a,b,"lỗi"])])
    box.get_by_text("2 sản phẩm mới phù hợp").wait_for()
    assert "2.csv" in box.inner_text()
    assert not calls
    tap("Lượt bán tăng · 1")
    assert box.locator(".offer").count() == 1
    assert "20 → 45 (+125%)" in box.inner_text()
    tap("Tất cả · 2")
    tap("Chọn so sánh")
    tap("Chọn so sánh")
    pair=box.locator(".market-pair")
    pair.wait_for()
    assert "Chênh 40.000 ₫" in pair.inner_text()
    assert "34.800 ₫" in pair.inner_text()
    assert "25.000 ₫" in pair.inner_text()
    fits()
    page.get_by_title("Đổi giao diện").tap()
    page.locator(".dark").wait_for()
    fits()
    pair.screenshot(path="/tmp/compare-sellers.png")
    assert not calls
    page.reload()
    tap("Nguồn hàng và đăng nhập")
    tap("Kết nối danh mục nhà cung cấp →")
    for url in feeds:
        page.locator("#supplier-source input").fill(url)
        tap("Quét ngay")
        tap("Thêm nguồn cho Tìm hàng")
        page.get_by_text("Đã thêm vào Tìm hàng.",exact=True).wait_for()
    assert calls == list(feeds), calls
    calls.clear()
    page.reload()
    box.wait_for()
    assert not calls
    tap("Tìm hàng")
    box.get_by_text("2 sản phẩm mới phù hợp").wait_for()
    assert all(url in calls for url in feeds)
    feeds["https://example.org/a"] = a.replace("290000","280000").replace("12%","15%")
    page.reload()
    tap("Tìm hàng")
    box.get_by_text("Giá 290.000 → 280.000 ₫ · Hoa hồng 12% → 15%", exact=False).wait_for()
    tap("Chọn so sánh")
    tap("Chọn so sánh")
    pair.get_by_text("Chọn vào kho",exact=True).last.tap()
    box.get_by_text("Đã duyệt XYZ-2 · Mở chiến dịch →").wait_for()
    fits()
    page.reload()
    tap("Nguồn hàng và đăng nhập")
    assert box.get_by_text("Gỡ nguồn").count() == 2
    tap("Gỡ nguồn")
    page.reload()
    calls.clear()
    tap("Tìm hàng")
    box.get_by_text("0 sản phẩm mới phù hợp").wait_for()
    assert "https://example.org/a" not in calls and "https://example.org/b" in calls
    page.locator(".dock button").nth(2).tap()
    item = page.locator(".item").first
    assert "Cửa hàng B" in item.inner_text() and "Mã nguồn XYZ" in item.inner_text()
    assert "9 lượt bán" in item.inner_text()
    fits()
    print("MARKET PASS")
