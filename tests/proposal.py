"""Đối chiếu lại URL đã thay giá, chặn sai mã và kiểm tra nhập kho qua Điều hành."""
import shutil
import sys
handoff = "--handoff" in sys.argv
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

day = (datetime.now(timezone(timedelta(hours=7))).date()-timedelta(days=1)).isoformat()
home = "http://localhost:4173/"
url = "https://example.org/lazada.csv"
photo = "https://example.org/photo.jpg"
calls = []

def respond(route):
    if route.request.url == url:
        calls.append(url)
        price,rate = (120000,10) if len(calls)==1 else (135000,15)
        item = 999 if len(calls)==2 else 123
        csv = ("SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End\n"
               f"A,Đèn bàn thử,https://lazada.vn/products/den-i{item}.html,{price},{photo},{rate}%,20,40,{day}")
        route.fulfill(body=csv,headers={"Access-Control-Allow-Origin":"*"})
    elif route.request.url == photo:
        route.fulfill(path="public/icon-192.png")
    else:
        route.abort()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(8000)
    p.route("https://*/**",respond)
    p.goto(home+"#nguon-san")
    hub=p.locator("#nguon-san")
    hub.get_by_text("Lazada",exact=True).tap()
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    hub.get_by_text("Kiểm tra và lưu URL").tap()
    hub.get_by_text("Đã lưu nguồn Lazada",exact=False).wait_for()
    p.goto(home+"#dieu-hanh")
    brief=p.locator(".source-brief")
    brief.locator("summary").tap()
    brief.get_by_text("Giao Linh nghiên cứu · Lazada").tap()
    desk=p.locator(".control-desk")
    desk.get_by_text("Duyệt (1)",exact=True).tap()
    panel=p.locator(".proposal-review")
    assert "12.000 ₫" in panel.inner_text()
    verify=panel.get_by_text("Đối chiếu nguồn trước khi nhập kho")
    approve=panel.get_by_text("Duyệt và lưu vào kho")
    verify.tap()
    panel.get_by_text("Sản phẩm hoặc nhà bán đã thay đổi",exact=False).wait_for()
    assert not approve.count()
    verify.tap()
    panel.get_by_text("Giá hoặc hoa hồng đã thay đổi").wait_for()
    assert "20.250 ₫" in panel.inner_text()
    if handoff:
        panel.get_by_label("Giao thêm cho Nội dung và Marketing").check()
        approve=panel.get_by_text("Duyệt, lưu kho và giao việc",exact=True)
        start=panel.locator("input[type=datetime-local]")
        suggested=start.input_value()
        assert suggested.endswith("T19:00")
        start.fill("2020-01-01T12:00")
        approve.tap()
        panel.get_by_text("Chọn giờ dự kiến trong tương lai.").wait_for()
        start.fill(suggested)
    for width in [320,360,430]:
        p.set_viewport_size({"width":width,"height":800})
        assert panel.evaluate("e=>e.closest('.modal').scrollWidth<=e.closest('.modal').clientWidth")
    approve.tap()
    panel.wait_for(state="detached")
    p.get_by_text("Đã lưu trên thiết bị").first.wait_for()
    if handoff:
        campaign=p.locator("#selected-campaign")
        campaign.get_by_text("0/4 đã duyệt",exact=False).wait_for()
        assert campaign.get_by_text("Mở nháp",exact=False).count()==4
        assert not campaign.get_by_text("Thêm vào lịch mô phỏng").count()
        campaign.get_by_text("Kịch bản TikTok · Mở nháp").tap()
        p.locator("#preview h2").get_by_text("Kịch bản TikTok · A").wait_for()
        p.get_by_text("← Marketing",exact=True).tap()
        campaign.get_by_text("0/4 đã duyệt",exact=False).wait_for()
        p.goto(home+"#van-phong")
        p.reload()
        p.locator("button.item").filter(has_text="Rà soát kế hoạch Marketing · A").first.tap()
        p.locator(".modal").get_by_text("Mở chiến dịch · A").tap()
        campaign.get_by_text("0/4 đã duyệt",exact=False).wait_for()
        p.goto(home+"#van-phong")
        p.locator("button.item").filter(has_text="Rà soát nội dung · A").first.tap()
        p.locator(".modal").get_by_text("Xem nháp · Bài Facebook").tap()
        p.locator("#preview h2").get_by_text("Bài Facebook · A").wait_for()
    p.reload()
    p.get_by_text("Kho",exact=True).last.tap()
    p.get_by_text("21 sản phẩm",exact=True).wait_for()
    p.get_by_text("Đèn bàn thử",exact=True).first.wait_for()
    assert "135.000" in p.locator("main").inner_text()
    assert len(calls)==3
    b.close()
