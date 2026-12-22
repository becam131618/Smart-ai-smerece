"""Xếp hạng và giao nhiều báo cáo trên điện thoại với trang giả lập."""
import json
import shutil
from playwright.sync_api import sync_playwright

items = [{
    "@type":"Product","name":f"Tai nghe {i}","url":f"/product/12/{i}",
    "image":f"https://down-vn.img.susercontent.com/file/item{i}",
    "offers":{"price":150000,"priceCurrency":"VND"},
    "aggregateRating":{"ratingValue":4.2 if i==1 else 4.8,"ratingCount":100//i}
} for i in range(1,6)]
html = '<link rel="canonical" href="https://shopee.vn/search"><script type="application/ld+json">'+json.dumps(items)+'</script>'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    p.route("https://*/**",lambda r:r.abort())
    p.route("https://down-vn.img.susercontent.com/**",lambda r:r.fulfill(path="public/icon-192.png"))
    def read():
        p.goto("http://localhost:4173/#tim-hang")
        p.get_by_text("Đọc nhiều sản phẩm từ Safari",exact=True).tap()
        p.get_by_label("Chọn tối đa 5 trang Safari").set_input_files({"name":"shop.html","mimeType":"text/html","buffer":html.encode()})
    read()
    panel=p.get_by_role("region",name="Đề xuất nghiên cứu")
    panel.get_by_text("Ưu tiên nghiên cứu · 3 sản phẩm").wait_for()
    assert panel.locator("a").all_text_contents()==[f"Tai nghe {i} ↗" for i in (2,3,4)]
    assert "4,8/5 từ 50 đánh giá" in panel.inner_text()
    panel.get_by_label("Chọn SH-12-3").uncheck()
    panel.get_by_text("Giao nghiên cứu 2 sản phẩm",exact=True).tap()
    opened=panel.get_by_text("Mở nhiệm vụ đã giao",exact=True)
    opened.first.wait_for()
    assert opened.count()==2
    assert panel.get_by_text("Giao nghiên cứu 0 sản phẩm").is_disabled()
    p.get_by_title("Đổi giao diện").tap()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for()
    p.reload()
    read()
    opened.first.wait_for()
    assert opened.count()==2
    assert panel.get_by_text("Giao nghiên cứu 1 sản phẩm").is_enabled()
    opened.first.tap()
    report=p.locator(".modal").get_by_role("textbox",name="Kết quả").input_value()
    assert "Tai nghe 2" in report and "50 đánh giá" in report and "Chưa xác minh hoa hồng" in report
    modal=p.locator(".modal")
    modal.get_by_text("Duyệt báo cáo và nhập kho",exact=True).tap()
    modal.get_by_label("Phân loại đã kiểm tra",exact=False).fill("Trắng")
    modal.get_by_label("Giá vừa kiểm tra",exact=False).fill("145000")
    modal.get_by_label("Tôi đã kiểm tra đúng sản phẩm",exact=False).check()
    modal.get_by_text("Duyệt và lưu vào kho",exact=True).tap()
    queue=p.get_by_role("region",name="Chờ bàn giao")
    queue.wait_for()
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for(state="hidden")
    p.goto("http://localhost:4173/#van-phong")
    p.reload()
    queue.get_by_role("button",name="Tai nghe 2").tap()
    handoff=modal.get_by_role("region",name="Bàn giao từ kho")
    assert "145.000" in handoff.inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert modal.evaluate("e=>e.scrollWidth<=e.clientWidth")
    handoff.get_by_text("Tạo 4 bản nháp và giao việc").tap()
    campaign=p.locator("#selected-campaign")
    campaign.get_by_text("0/4 đã duyệt",exact=False).wait_for()
    assert campaign.get_by_text("Mở nháp",exact=False).count()==4
    p.goto("http://localhost:4173/#van-phong")
    p.get_by_text("Giao việc cho đội ngũ AI").wait_for()
    assert queue.count()==0
    b.close()
