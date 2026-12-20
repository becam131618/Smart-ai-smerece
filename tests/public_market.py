"""Thử không đăng nhập với phản hồi công khai giả lập và tệp HTML."""
import shutil
from playwright.sync_api import sync_playwright

laz = '''<link rel="canonical" href="https://www.lazada.vn/catalog/">
<script>window.ran=true</script><div data-qa-locator="product-item">
<a href="/products/tai-nghe-i123-s456.html?ref=1"><img alt="Tai nghe tím" src="//vn-live.slatic.net/p/test.jpg"></a>
<div>₫150.000</div></div>'''
shop = '''<a href="/product/12/34"><img alt="Tai nghe trắng"
src="https://down-vn.img.susercontent.com/file/white">₫250.000</a>'''
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    calls=[]
    def respond(r):
        if r.request.resource_type=="image":
            return r.fulfill(path="public/icon-192.png")
        calls.append(r.request.url)
        if "shopee.vn/search?" in r.request.url:
            return r.fulfill(body=shop,headers={"Access-Control-Allow-Origin":"*"})
        r.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#nguon-san")
    hub=p.locator("#nguon-san")
    def tap(t):
        hub.get_by_text(t,exact=True).tap()
    for name in ["Shopee","Lazada","TikTok Shop","Droppii"]:
        tap(name)
        assert hub.get_by_text("Mở "+name+" để đăng nhập khi cần").get_attribute("href").startswith("https://")
    tap("Shopee")
    tap("Thử Shopee không cần Affiliate")
    tap("Thử đọc trang công khai")
    p.locator(".offer").get_by_text("Tai nghe trắng",exact=True).first.wait_for()
    tap("Lazada")
    tap("Thử Lazada không cần Affiliate")
    tap("Thử đọc trang công khai")
    hub.get_by_text("Không đọc được trang trực tiếp",exact=False).wait_for()
    field=hub.get_by_label("Đọc bản lưu Lazada")
    def upload(html):
        field.set_input_files({"name":"page.html","mimeType":"text/html","buffer":html.encode()})
    upload(laz.replace("www.lazada.vn","shopee.vn"))
    hub.get_by_text("Cần trang công khai đúng sàn",exact=False).wait_for()
    upload(laz)
    p.locator(".offer").get_by_text("Tai nghe tím",exact=True).first.wait_for()
    assert "150.000" in p.locator(".offer").inner_text()
    assert not p.evaluate("!!window.ran")
    assert len(calls)==2,calls
    assert "0/4" in hub.inner_text()
    hub.get_by_label("Từ khóa trên Lazada").fill("tai nghe dưới 200k")
    tap("Tìm trên Shopee và Lazada")
    p.locator("#offer-status").get_by_text("Lazada · Không đọc được",exact=False).wait_for()
    assert p.locator(".offer").count()==0 and len(calls)==4
    assert all("200k" not in url for url in calls)
    tap("So sánh hai bản lưu Safari")
    for name,html in [("Shopee",'<link rel="canonical" href="https://shopee.vn/search">'+shop),("Lazada",laz)]:
        hub.get_by_label("Trang "+name,exact=True).set_input_files({"name":"page.html","mimeType":"text/html","buffer":html.encode()})
    tap("Đọc hai bản lưu")
    p.get_by_text("So sánh hai mức giá",exact=True).tap()
    pair=p.locator(".market-pair")
    assert "Chênh 100.000" in pair.inner_text()
    assert "Tai nghe trắng" in pair.inner_text() and "Tai nghe tím" in pair.inner_text()
    assert len(calls)==4
    p.get_by_title("Đổi giao diện").tap()
    p.locator(".app.dark").wait_for()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    rated = laz + """<script type="application/ld+json">
    {"@type":"Product","url":"/products/den-i456-s700.html","name":"Đèn bàn",
    "image":"https://vn-live.slatic.net/p/den.jpg","offers":{"price":240000,"priceCurrency":"VND"},
    "aggregateRating":{"ratingValue":"4.8","ratingCount":"27"}}</script>"""
    upload(rated)
    first=p.locator(".offer").first
    first.get_by_text("Nghiên cứu · Ưu tiên xem phản hồi").tap()
    assert "4.8/5 từ 27 đánh giá" in first.inner_text()
    first.get_by_text("Giao nghiên cứu cho",exact=False).tap()
    first.get_by_text("Mở báo cáo trong Văn phòng AI").tap()
    modal=p.locator(".modal")
    assert modal.get_by_text("Đối chiếu nguồn sản phẩm").get_attribute("href").endswith("den-i456-s700.html")
    assert "Chưa xác minh hoa hồng" in modal.get_by_role("textbox",name="Kết quả").input_value()
    assert modal.evaluate("e=>e.scrollWidth<=e.clientWidth")
    modal.get_by_text("Duyệt báo cáo và nhập kho",exact=True).tap()
    modal.get_by_label("Phân loại đã kiểm tra",exact=False).fill("Trắng")
    price=modal.get_by_label("Giá vừa kiểm tra",exact=False)
    price.fill("220000")
    confirmed=modal.get_by_label("Tôi đã kiểm tra đúng sản phẩm",exact=False)
    confirmed.check()
    price.fill("225000")
    assert not confirmed.is_checked()
    confirmed.check()
    modal.get_by_label("Giao thêm cho Nội dung và Marketing").check()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert modal.evaluate("e=>e.scrollWidth<=e.clientWidth")
    modal.get_by_text("Duyệt, lưu kho và giao việc",exact=True).tap()
    campaign=p.locator("#selected-campaign")
    campaign.get_by_text("0/4 đã duyệt",exact=False).wait_for()
    assert campaign.get_by_text("Mở nháp",exact=False).count()==4
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for()
    p.reload()
    p.get_by_text("Kho",exact=True).last.tap()
    p.get_by_text("Đèn bàn · Trắng",exact=True).first.wait_for()
    assert "225.000" in p.locator("main").inner_text()
    assert len(calls)==4
    p.goto("http://localhost:4173/#nguon-san")
    tap("Lazada")
    tap("Thử Lazada không cần Affiliate")
    upload(rated.replace('"price":240000','"availability":"https://schema.org/OutOfStock"'))
    panel=p.locator(".stock-review")
    panel.get_by_text("Nguồn báo hết hàng hoặc ngừng bán",exact=True).wait_for()
    assert panel.get_by_text("Xác nhận giá nguồn và cập nhật kho").count()==0
    upload(rated)
    panel.get_by_text("Giá kho 225.000",exact=False).wait_for()
    assert "4 bản nháp" in panel.inner_text()
    p.once("dialog",lambda d:d.dismiss())
    panel.get_by_text("Xác nhận giá nguồn và cập nhật kho").tap()
    assert "Giá kho 225.000" in panel.inner_text()
    p.once("dialog",lambda d:d.accept())
    panel.get_by_text("Xác nhận giá nguồn và cập nhật kho").tap()
    panel.get_by_text("4 bản nháp không còn khớp kho.").wait_for()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for()
    p.reload()
    p.get_by_text("Kho",exact=True).last.tap()
    p.get_by_text("Đèn bàn · Trắng",exact=True).first.wait_for()
    assert "240.000" in p.locator("main").inner_text()
    browser.close()
