"""Thử tư vấn, lưu có chọn lọc và tiếp tục sau khi tải lại trên màn hình nhỏ."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},has_touch=True,is_mobile=True,locale="vi-VN",service_workers="block")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.set_default_timeout(6500)
    def tap(text):
        p.get_by_text(text,exact=True).first.tap()
    def ask(text):
        p.locator('input[name=q]').fill(text)
        p.get_by_title("Gửi thử").tap()
    def fits():
        assert not errors,errors
        assert p.evaluate("document.documentElement.scrollWidth")<=360
    p.goto("http://localhost:4173/#tu-van")
    ask("Tôi cần tai nghe dưới 500k để học online")
    panel=p.locator(".session-summary")
    assert "học online" in panel.inner_text() and "Dưới 500.000" in panel.inner_text()
    ask("Gửi link")
    assert "SP001" in p.locator("#last-reply").inner_text()
    fits()
    p.screenshot(path="/tmp/consulting-mobile.png")
    tap("Lưu tóm tắt & hẹn chăm sóc")
    form=p.locator(".modal")
    assert form.locator("[name=need]").input_value()=="học online"
    assert form.locator("[name=budget]").input_value()=="500000"
    assert form.locator("[name=interest]").input_value().startswith("SP001")
    form.locator("[name=name]").fill("Khách thử")
    form.locator("[name=follow]").fill("2025-01-01")
    form.locator("[name=note]").fill("Hỏi lại về màu")
    fits()
    form.screenshot(path="/tmp/consulting-form.png")
    tap("Lưu hồ sơ mới")
    p.get_by_text("Mở hồ sơ khách").wait_for()
    p.reload()
    p.locator(".dock button").first.tap()
    p.locator(".daily-tile").first.tap()
    row=p.locator(".today-list .item").first
    assert "500.000" in row.inner_text()
    row.tap()
    assert form.locator("[name=constraint]").input_value()=="under"
    tap("Lưu và tiếp tục tư vấn")
    assert "SP001" in panel.inner_text()
    assert "học online" in panel.inner_text()
    ask("Tối đa 300k")
    assert "Tối đa 300.000" in panel.inner_text()
    ask("Mẫu này giá bao nhiêu?")
    assert "vượt ngân sách" in p.locator("#last-reply").inner_text()
    tap("Bỏ ngân sách")
    ask("Gửi link")
    assert "SP001" in p.locator("#last-reply").inner_text()
    tap("Lưu tóm tắt & hẹn chăm sóc")
    form.locator("[name=follow]").fill("")
    tap("Cập nhật hồ sơ")
    p.get_by_title("Đổi giao diện").tap()
    p.goto("http://localhost:4173/#khach-hang")
    p.reload()
    p.locator(".dark").wait_for()
    tap("Lịch sử tư vấn (2)")
    assert p.locator("article").count()==1
    assert "Hỏi lại về màu" in p.locator("article").inner_text()
    assert "Gửi link" not in p.locator("article").inner_text()
    fits()
    tap("Tiếp tục tư vấn")
    assert "500.000" not in panel.inner_text()
    tap("Cuộc trò chuyện mới")
    assert not panel.count()
    assert "Khách thử" not in p.locator("main").inner_text()
    print("CONSULTING PASS")
