"""Bàn giao và duyệt lịch mô phỏng trên điện thoại."""
import json
import shutil
import time
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":800}, locale="vi-VN",
                         has_touch=True, is_mobile=True, service_workers="block")
    p.set_default_timeout(8000)
    p.route("https://*/**", lambda r:r.abort())
    base = "http://localhost:4173/"
    p.goto(base)
    board = p.locator(".review-desk")
    def tap(text):
        p.get_by_text(text,exact=True).first.tap()
    tap("Thử chiến dịch SP001")
    tap("Xem quy trình 7 nhân viên")
    tap("Bắt đầu giao việc")
    p.get_by_text("Đã lưu trên thiết bị",exact=True).first.wait_for()
    p.goto(base+"#duyet-lich")
    board.get_by_text("Bàn giao").tap()
    board.locator("summary").first.tap()
    tap("Duyệt và giao cho Linh")
    board.get_by_text("SP001 · Đã chuyển cho Linh").wait_for()
    board.get_by_text("Hôm nay").first.tap()
    board.locator(".desk-task").first.wait_for()
    p.goto(base+"#dong-bo")
    def backup():
        with p.expect_download() as saved:
            tap("Xuất sao lưu")
        return json.loads(saved.value.path().read_text())
    data=backup()
    assert len(data["teams"][0]["tasks"])==2
    product=dict(code="A",name="Đèn bàn",price=150000,category="Gia dụng",url="https://shopee.vn/product/12/34")
    draft=dict(**product,link=product["url"],id="A",body="Đèn",approved=True,updated=10,sample=False,affiliate=False,format="Bài Facebook")
    data["products"].append(product)
    data["drafts"].append(draft)
    data["posts"]=[dict(id=c,channel=c,source=draft,approved=False,at=int(time.time()*1000)+300000) for c in ["Facebook","TikTok"]]
    p.once("dialog",lambda d:d.accept())
    p.get_by_label("Nhập sao lưu JSON").set_input_files(dict(name="test.json",mimeType="application/json",buffer=json.dumps(data).encode()))
    p.get_by_text("Đã lưu trên thiết bị",exact=True).first.wait_for()
    p.goto(base+"#duyet-lich")
    board.get_by_label("Kênh đăng").select_option("TikTok")
    board.get_by_label("Trạng thái lịch").select_option("Chờ duyệt")
    board.get_by_label("Ngày đăng").fill("2020-01-01")
    board.get_by_text("Không có lịch khớp bộ lọc.").wait_for()
    tap("Bỏ lọc")
    board.get_by_label("Kênh đăng").select_option("TikTok")
    tap("Xem bài và duyệt")
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":800})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        if width==360:
            board.screenshot(path="/tmp/desk838.png")
    tap("Duyệt lịch mô phỏng")
    board.get_by_text("Đã duyệt lịch TikTok",exact=False).wait_for()
    p.get_by_text("Đã lưu trên thiết bị",exact=True).first.wait_for(state="hidden")
    p.reload()
    board.get_by_text("1 / 1 lịch").wait_for()
    p.goto(base+"#dong-bo")
    assert [x["approved"] for x in backup()["posts"]]==[False,True]
    browser.close()
