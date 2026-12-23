"""Tra link Shopee trên điện thoại với danh mục kiểm thử và giá thay đổi."""
import shutil
from playwright.sync_api import sync_playwright

url = "https://example.org/catalog.json"
short = "https://vn.shp.ee/Ab12"
full = "https://shopee.vn/product/12/34"
image = "https://down-vn.img.susercontent.com/file/test"
price = "120000"
calls = []
unexpected = []

def reply(route):
    calls.append(route.request.url)
    if not price:
        route.abort()
        return
    offer = dict(productName="Tai nghe thử", itemId=34, shopId=12, shopName="Shop thử",
                 productLink=full, offerLink=short, imageUrl=image, priceMin=price, commissionRate="0.125")
    other = dict(offer, productName="Loa thử", itemId=35, productLink=full[:-1]+"5", offerLink=short+"b")
    route.fulfill(json={"data":{"productOfferV2":{"nodes":[offer,other]}}},
                  headers={"Access-Control-Allow-Origin":"*"})

def block(route):
    unexpected.append(route.request.url)
    route.abort()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":800}, is_mobile=True, has_touch=True, service_workers="block")
    p.set_default_timeout(7500)
    p.route("https://*/**", block)
    p.route(url, reply)
    p.route(image, lambda r:r.fulfill(path="public/icon-192.png"))
    home = "http://localhost:4173/"
    p.goto(home+"#nguon-san")
    hub = p.locator("#nguon-san")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    hub.get_by_text("Kiểm tra và lưu URL",exact=True).tap()
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    p.goto(home+"#tim-hang")
    p.reload()
    field = p.get_by_label("Yêu cầu tìm hàng")
    panel = p.get_by_role("region",name="Đối chiếu URL Shopee")
    button = panel.get_by_text("Phân tích sản phẩm khớp",exact=True)
    field.fill(short+"?ref=private")
    button.wait_for()
    assert "120.000" in panel.inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":800})
        p.emulate_media(color_scheme="dark" if width==360 else "light")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    price = "190000"
    before = len(calls)
    button.tap()
    results = p.locator(".offer")
    results.first.wait_for()
    assert results.count()==1 and "120.000" in results.first.inner_text()
    assert len(calls)==before
    field.fill(full)
    button.wait_for()
    assert "190.000" in panel.inner_text()
    price = None
    panel.get_by_text("Đọc lại danh mục").tap()
    panel.get_by_role("alert").wait_for()
    assert not button.count()
    price = "180000"
    field.fill("https://shopee.vn/product/13/34")
    panel.get_by_text("Không tìm thấy đúng mã",exact=False).wait_for()
    assert not button.count() and not unexpected, unexpected
    b.close()
