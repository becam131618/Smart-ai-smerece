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
    browser.close()
    print("Daily PASS")
