"""Đối chiếu tệp nội bộ với hai biến thể trên trang giả lập."""
from datetime import datetime, timezone, timedelta
import shutil
from playwright.sync_api import sync_playwright

end = datetime.now(timezone(timedelta(hours=7))).date() - timedelta(days=1)
csv = f"""SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End
A,Tai nghe,https://www.lazada.vn/products/den-i123-s456.html,95000,https://example.org/photo.jpg,12%,20,30,{end}
"""
html = "".join(f"""<div data-qa-locator="product-item">
<a href="/products/tai-nghe-i123-s{sku}.html?ref=1"><img alt="Tai nghe {sku}" src="//vn-live.slatic.net/p/test.jpg"></a>
<div>₫{price}.000</div></div>""" for sku,price in [(789,100),(456,150)])
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780}, is_mobile=True, has_touch=True, service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**", lambda r: r.abort())
    p.route("https://www.lazada.vn/catalog/**", lambda r: r.fulfill(body=html, headers={"Access-Control-Allow-Origin":"*"}))
    p.goto("http://localhost:4173/#nguon-san")
    hub = p.locator("#nguon-san")
    hub.get_by_text("Lazada", exact=True).tap()
    hub.locator("input[type=file]").set_input_files({"name":"laz.csv","mimeType":"text/csv","buffer":csv.encode()})
    hub.get_by_text("Đã lưu nguồn Lazada", exact=False).wait_for()
    p.reload()
    hub.get_by_text("Danh mục theo sàn · 1/4",exact=False).wait_for()
    p.get_by_role("group",name="Nguồn tìm hàng").get_by_text("Lazada",exact=True).tap()
    p.get_by_label("Yêu cầu tìm hàng").fill("tai nghe")
    p.get_by_text("Tìm hàng",exact=True).first.tap()
    offers = p.locator(".offer")
    offers.first.wait_for()
    assert offers.count() == 2
    first = offers.first
    assert "Tai nghe 456" in first.inner_text() and "150.000" in first.inner_text()
    assert "12%" not in first.inner_text() and "20 → 30" in first.inner_text()
    assert "20 → 30" not in offers.last.inner_text()
    p.get_by_text("Lượt bán tăng · 1",exact=True).tap()
    assert offers.count() == 1
    first.get_by_text("Nghiên cứu · Lượt bán tăng").tap()
    for theme in ("light","dark"):
        if theme == "dark":
            p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth <= 360")
    first.get_by_text("Giao nghiên cứu cho",exact=False).tap()
    first.get_by_text("Mở báo cáo trong Văn phòng AI").tap()
    note = p.locator(".modal").get_by_role("textbox",name="Kết quả").input_value()
    assert all(t in note for t in ["Tệp Lazada đã lưu","20 → 30",str(end),"Chưa xác minh hoa hồng"])
    b.close()
