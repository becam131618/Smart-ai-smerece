"""Liên sàn trên điện thoại, dùng danh mục cô lập và chặn gọi ra ngoài."""
from datetime import datetime, timedelta, timezone
import shutil
from playwright.sync_api import sync_playwright

day=(datetime.now(timezone(timedelta(hours=7))).date()-timedelta(days=1)).isoformat()
img="https://example.org/test.jpg"
links={"Shopee":"https://shopee.vn/product/12/34","Droppii":"https://droppii.vn/products/den","Lazada":"https://www.lazada.vn/products/den-i123-s456.html","TikTok Shop":"https://shop.tiktok.com/view/product/12345678"}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(8000)
    requests=[]
    def respond(r):
        requests.append(r.request.url)
        if r.request.url==img:r.fulfill(path="public/icon-192.png")
        else:r.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(t):hub.get_by_text(t,exact=True).tap()
    hub.locator(".registration summary").tap()
    tap("Đã gửi hồ sơ")
    assert "Đã gửi hồ sơ" in p.locator(".shopee-panel").text_content()
    for i,(name,url) in enumerate(links.items()):
        tap(name)
        csv="Mã sản phẩm,Tên sản phẩm,Giá bán,Ngành hàng,Nhà bán,Hoa hồng,Link sản phẩm,Ảnh sản phẩm,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\n"+f"SKU{i},Đèn {i},120000,Gia dụng,Shop,{i*5}%,{url},{img},10,{10+i*3},{day}"
        hub.locator("input[type=file]").set_input_files({"name":"feed.csv","mimeType":"text/csv","buffer":csv.encode()})
        hub.get_by_text("Đã lưu nguồn "+name,exact=False).wait_for()
    p.reload()
    hub.locator(".registration summary").filter(has_text="Đã gửi hồ sơ").wait_for()
    tap("Chỉ săn trong danh mục Shopee")
    p.locator(".feed-report").get_by_text("Shopee · 1 mới").wait_for()
    assert p.locator(".finder .offer").count()==1
    p.locator(".hunt-options summary").first.tap()
    p.get_by_text("Quét danh mục đã lưu (4 sàn) →",exact=True).tap()
    report=p.locator(".feed-report")
    report.get_by_text("Các sàn · 4 kết quả").wait_for()
    report.locator("select").select_option("rates")
    assert p.locator(".finder .offer").count()==3
    report.locator("select").select_option("rising")
    assert p.locator(".finder .offer").count()==2
    report.get_by_text("Shopee · 1 mới").tap()
    assert p.locator(".finder .offer").count()==0
    report.get_by_text("Lazada · 1 mới").tap()
    assert p.locator(".finder .offer").count()==1
    assert "Đèn 2" in p.locator(".finder .offer").inner_text()
    for w in [320,360,430]:
        p.set_viewport_size({"width":w,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=w
    p.set_viewport_size({"width":360,"height":800})
    report.screenshot(path="/tmp/feed71.png")
    report.get_by_text("Bỏ lọc").tap()
    assert p.locator(".finder .offer").count()==4
    p.get_by_label("Yêu cầu tìm hàng").fill("Lazada")
    tap("Chỉ săn trong danh mục Shopee")
    p.locator("#finder-message").filter(has_text="tên sàn khác").wait_for()
    group=p.get_by_role("group", name="Nguồn tìm hàng")
    for market, index in [("TikTok Shop",3),("Droppii",1)]:
        group.get_by_text(market,exact=True).tap()
        p.get_by_text("Săn tự động",exact=True).tap()
        p.locator(".finder .offer").get_by_text(f"Đèn {index}",exact=True).first.wait_for()
        assert p.locator(".finder .offer").count()==1
    assert set(requests)<={img},requests
    b.close()
