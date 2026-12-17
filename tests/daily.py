from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width": 360, "height": 740},
                         is_mobile=True, has_touch=True)
    p.set_default_timeout(4000)
    p.goto("http://localhost:4173/")
    tiles = p.locator(".daily-tile")
    tiles.first.wait_for()
    p.evaluate("document.fonts.ready")
    for width in (320, 390, 430, 360):
        p.set_viewport_size({"width": width, "height": 740})
        assert p.evaluate("document.documentElement.scrollWidth") <= width, width
        assert tiles.evaluate_all("els => els.every(e => e.offsetHeight >= 44)")
    p.locator(".daily-actions button").first.tap()
    name = p.locator(".modal [name=name]")
    name.fill("Khách thử")
    follow = p.locator(".modal [name=follow]")
    follow.fill("2025-01-01")
    save = p.get_by_text("Lưu hồ sơ", exact=True)
    save.tap()
    dock = p.locator(".dock button")
    dock.first.tap()
    tiles.first.tap()
    item = p.locator(".today-list .item").first
    item.tap()
    assert name.input_value() == "Khách thử"
    follow.fill("")
    save.tap()
    p.get_by_text("← Việc hôm nay", exact=True).tap()
    assert "0" in tiles.first.inner_text()
    tiles.nth(3).tap()
    item.tap()
    p.locator(".modal").wait_for()
    p.reload()
    dock.first.tap()
    p.get_by_title("Tùy chỉnh thanh dưới").tap()
    p.locator(".modal select").first.select_option("8")
    p.get_by_text("Lưu lối tắt", exact=True).tap()
    p.reload()
    assert "Khách" in dock.nth(1).inner_text()
    p.get_by_title("Tùy chỉnh thanh dưới").tap()
    p.get_by_text("Mặc định", exact=True).tap()
    p.get_by_text("Lưu lối tắt", exact=True).tap()
    def scan():
        dock.nth(1).tap()
        p.get_by_text("Quét thử 3 mẫu").tap()
        p.get_by_text("Xem kết quả ·", exact=False).tap()

    scan()
    p.get_by_placeholder("Hoa hồng từ %").fill("12")
    order = p.locator("#scout-results select")
    order.select_option("income")
    p.get_by_text("Lưu bộ lọc", exact=True).tap()
    p.reload()
    scan()
    assert order.input_value() == "income"
    assert "2 ứng viên mới" in p.locator("#scout-results").inner_text()
    assert p.evaluate("document.documentElement.scrollWidth") <= 360
    p.get_by_text("Xóa bộ lọc", exact=True).tap()
    assert order.input_value() == "score"
    p.get_by_text("Dán bảng từ Google Sheets", exact=True).tap()
    p.get_by_placeholder("Mã sản phẩm, Tên sản phẩm").fill("Mã sản phẩm\tTên sản phẩm\tGiá bán\nQ01\tQuạt mini\t120000")
    p.get_by_text("Quét bảng đã dán").tap()
    p.get_by_text("Bảng đã dán.csv · 1 ứng viên mới").wait_for()
    p.route("https://docs.google.com/spreadsheets/d/abc/gviz/tq?tqx=out:csv&headers=1&gid=42", lambda route: route.fulfill(path="public/mau.csv", headers={"Access-Control-Allow-Origin":"*"}))
    p.get_by_text("Quét danh mục nhà cung cấp").tap()
    p.locator("input[type=url]").fill("https://docs.google.com/spreadsheets/d/abc/edit#gid=42")
    p.get_by_text("Quét ngay", exact=True).tap()
    p.get_by_text("docs.google.com · 2 ứng viên mới").wait_for()
    browser.close()
    print("Daily PASS")
