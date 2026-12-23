"""Kiểm tra nguồn thật trên bản build cục bộ. Không giả lập, đăng nhập hoặc ghi kho."""
import re
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright


def check(browser, market, host):
    page = browser.new_page(viewport={"width": 360, "height": 780},
                            is_mobile=True, has_touch=True, service_workers="block")
    page.set_default_timeout(15000)
    responses = []
    failures = []

    def record(response):
        if urlsplit(response.url).hostname == host and response.request.resource_type == "fetch":
            responses.append(response.status)

    page.on("response", record)
    page.on("requestfailed", lambda req: failures.append(req.failure)
            if urlsplit(req.url).hostname == host else None)
    try:
        page.goto("http://localhost:4173/#tim-hang")
        group = page.get_by_role("group", name="Nguồn tìm hàng")
        group.get_by_text(market, exact=True).tap()
        page.get_by_label("Yêu cầu tìm hàng").fill("tai nghe")
        page.get_by_text("Tìm hàng", exact=True).first.tap()
        page.locator(".offer, #finder-message:not(:empty)").first.wait_for()
        row = page.locator(".offer").first
        if not row.count():
            print(market, "Không có hàng", page.locator("#finder-message").inner_text()[:180])
            return False
        name, price = row.locator(".with-photo b").all_inner_texts()[:2]
        link = urlsplit(row.get_by_text("Xem nguồn", exact=True).get_attribute("href"))
        photo = row.locator("img:not(.sheet)").first
        photo.scroll_into_view_if_needed(timeout=5000)
        page.wait_for_function(
            "() => document.querySelector('.offer img:not(.sheet)')?.naturalWidth > 0",
            timeout=7000)
        image = urlsplit(photo.get_attribute("src"))
        domain = host.removeprefix("www.")
        product_path = (r"/(?:product/\d+/\d+|[^/]+-i\.\d+\.\d+)/?" if market == "Shopee"
                        else r"/products/[^/]*-i\d+(?:-s\d+)?\.html")
        ok = (200 in responses and name.strip() and re.search(r"[1-9]", price)
              and "₫" in price and link.scheme == image.scheme == "https"
              and image.hostname and link.hostname in {domain, "www."+domain}
              and re.fullmatch(product_path, link.path, re.I))
        print(market, name, price, link.hostname, link.path, image.hostname)
        return bool(ok)
    except PlaywrightTimeout:
        print(market, "Hết thời gian chờ kết quả hoặc ảnh")
        return False
    finally:
        print(market, "HTTP", responses, "Lỗi mạng", failures)
        page.context.close()


with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
    results = [check(chromium, market, host) for market, host in
               [("Shopee", "shopee.vn"), ("Lazada", "www.lazada.vn")]]
    chromium.close()
    if not all(results):
        raise SystemExit("Chưa nghiệm thu đủ hai nguồn công khai.")
