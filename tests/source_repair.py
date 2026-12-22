"""Sửa nguồn trong cảnh báo trên điện thoại, không gọi sàn thật."""
import json
import sys
overdue = "--overdue" in sys.argv
import shutil
import time
from playwright.sync_api import sync_playwright

old = "https://shopee.vn/product/12/34"
new = "https://shopee.vn/den-ban-i.12.34"
photo = "https://down-vn.img.susercontent.com/file/den"
item = {"@type":"Product","name":"Đèn bàn mới","image":photo,"url":new,
        "offers":{"price":150000,"priceCurrency":"VND","availability":"https://schema.org/InStock"}}
html = f'<link rel="canonical" href="{new}"><script type="application/ld+json">{json.dumps(item)}</script>'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(7000)
    calls=[]
    def respond(route):
        url=route.request.url
        if url==photo:
            return route.fulfill(path="public/icon-192.png")
        calls.append(url)
        if url==new:
            return route.fulfill(body=html,headers={"Access-Control-Allow-Origin":"*"})
        route.abort()
    p.route("https://*/**",respond)
    base="http://localhost:4173/"
    p.goto(base+"#dong-bo")
    def backup():
        with p.expect_download() as saved:
            p.get_by_text("Xuất sao lưu",exact=True).tap()
        return json.loads(saved.value.path().read_text())
    data=backup()
    product=dict(code="A",name="Đèn bàn",price=150000,category="Gia dụng",url=old)
    draft=dict(**product,link=old,id="A",body="Đèn",approved=True,updated=10,sample=False,affiliate=False,format="Bài Facebook")
    data["products"].append(product)
    data["drafts"].append(draft)
    data["scheduleFailures"]=[dict(code="A",url=old,at=123,reason="missing")]
    data["posts"]=[dict(id="1",channel="Facebook",source=draft,approved=True,at=int(time.time()*1000)+(-90000 if overdue else 90000))]
    p.once("dialog",lambda d:d.accept())
    p.get_by_label("Nhập sao lưu JSON").set_input_files(dict(name="test.json",mimeType="application/json",buffer=json.dumps(data).encode()))
    p.get_by_text("Đã lưu trên thiết bị",exact=True).first.wait_for()
    p.goto(base+"#canh-bao")
    p.get_by_text("Sửa liên kết nguồn",exact=True).tap()
    panel=p.get_by_role("region",name="Sửa liên kết nguồn")
    field=panel.get_by_label("Liên kết sản phẩm mới")
    verify=panel.get_by_text("Kiểm tra liên kết mới")
    field.fill(new+"9")
    verify.tap()
    panel.get_by_text("Khác mã sản phẩm",exact=False).wait_for()
    assert not calls
    field.fill(new+"?utm_source=test")
    verify.tap()
    confirm=panel.get_by_text("Xác nhận đổi liên kết")
    confirm.wait_for()
    assert calls==[new]
    field.fill(new)
    assert not confirm.count()
    panel.locator("input[type=file]").set_input_files(dict(name="page.html",mimeType="text/html",buffer=html.encode()))
    panel.get_by_text("Bản lưu khớp mã",exact=False).wait_for()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    confirm.tap()
    p.get_by_text("Đã đổi liên kết nguồn",exact=False).wait_for()
    p.get_by_text("Đã lưu trên thiết bị",exact=True).first.wait_for(state="hidden")
    p.goto(base+"#dong-bo")
    p.reload()
    saved=backup()
    assert saved["products"][-1]["url"]==new
    assert saved["drafts"][0]["link"]==new and not saved["drafts"][0]["approved"]
    assert not saved["posts"][0]["approved"] and not saved["scheduleFailures"]
    assert saved["scheduleChecks"][0]["archive"]
    p.goto(base+"#canh-bao")
    p.get_by_text("Duyệt lại bài sau khi đổi nguồn",exact=True).tap()
    p.locator("#preview").get_by_role("checkbox").check()
    p.get_by_text("Duyệt nội dung",exact=True).tap()
    if overdue:
        field=p.get_by_label("Giờ đăng mới")
        assert field.input_value()
        for width in (320,360,430):
            p.set_viewport_size({"width":width,"height":780})
            assert p.evaluate("document.documentElement.scrollWidth")<=width
        field.fill("2020-01-01T01:00")
        p.get_by_text("Lưu giờ mới và xem lại",exact=True).tap()
        p.get_by_text("Chọn giờ mới sau thời điểm hiện tại.",exact=True).wait_for()
        p.get_by_text("Gợi ý giờ trống",exact=True).tap()
        p.get_by_text("Lưu giờ mới và xem lại",exact=True).tap()
    else:
        p.get_by_text("Cập nhật lịch cũ và xem lại",exact=True).tap()
    focused=p.locator("#focus-post")
    focused.get_by_text("Duyệt lịch",exact=True).tap()
    focused.get_by_text("Đã lên lịch",exact=True).wait_for()
    assert p.evaluate("document.documentElement.scrollWidth")<=430
    p.goto(base+"#dong-bo")
    final=backup()
    assert len(final["posts"])==1 and final["posts"][0]["approved"]
    assert final["posts"][0]["source"]["link"]==new and final["posts"][0]["id"]=="1"
    if overdue:
        assert final["posts"][0]["at"]>time.time()*1000
    else:
        assert final["posts"][0]["at"]==data["posts"][0]["at"]
    browser.close()
