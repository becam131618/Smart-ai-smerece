"""Quy trình 7 vai trò đến lịch, tư vấn và chăm sóc trên điện thoại."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360, "height":800}, has_touch=True,
                         is_mobile=True, locale="vi-VN", service_workers="block")
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(6000)
    p.route("https://*/**", lambda r: r.abort())
    def tap(text):
        p.get_by_text(text, exact=True).first.tap()
    def fits():
        assert p.evaluate("document.documentElement.scrollWidth") <= 360
        assert not errors, errors
    p.goto("http://localhost:4173/")
    tap("Thử chiến dịch SP001")
    tap("Xem quy trình 7 nhân viên")
    tap("Bắt đầu giao việc")
    work = p.locator(".team-activity")
    for person in ["Linh", "Huy", "An", "Vy", "Nam"]:
        tap("Duyệt và chuyển cho " + person)
    tap("Yêu cầu sửa")
    p.locator(".team-board textarea").fill("Hỏi về môi trường học")
    tap("Trả lại để sửa")
    p.locator(".team-board textarea").fill("Bạn học ở nhà hay thư viện?")
    tap("Trình lại kết quả")
    tap("Duyệt và chuyển cho Hà")
    tap("Duyệt bước cuối")
    for fmt in ["Bài Facebook", "Kịch bản TikTok"]:
        assert fmt in work.inner_text()
        tap("Kiểm tra nội dung")
        assert fmt in p.locator("#preview").inner_text()
        tap("Duyệt nội dung")
        tap("← Văn phòng AI")
    assert "2/2" in work.inner_text()
    fits()
    work.screenshot(path="/tmp/work-light.png")
    for channel in ["Facebook", "TikTok"]:
        tap("Đặt lịch cho bài")
        assert work.locator("[name=channel]").input_value() == channel
        if channel == "Facebook":
            work.locator("[name=at]").fill("2025-01-01T07:00")
        tap("Tạo lịch chờ duyệt")
        post = p.locator("#focus-post")
        assert channel in post.inner_text()
        tap("← Văn phòng AI")
        tap("Xem lịch chờ duyệt")
        post.get_by_text("Duyệt lịch",exact=True).tap()
        tap("← Văn phòng AI")
        if channel == "Facebook":
            tap("Xem lịch đến hạn")
            tap("Chạy thử riêng bài này")
            assert "Đã mô phỏng" in post.inner_text()
            tap("← Văn phòng AI")
        fits()
    tap("Thử tư vấn")
    assert "Bạn học ở nhà hay thư viện?" in p.locator(".article-context").inner_text()
    tap("Lưu tóm tắt & hẹn chăm sóc")
    p.locator(".modal [name=name]").fill("Khách thử")
    p.locator(".modal [name=follow]").fill("2025-01-01")
    tap("Lưu hồ sơ mới")
    p.get_by_text("Mở hồ sơ khách",exact=True).wait_for()
    tap("← Văn phòng AI")
    assert "1 khách đến hẹn" in work.inner_text()
    tap("Về Văn phòng AI")
    p.goto("http://localhost:4173/#van-phong")
    p.reload()
    p.locator("main section").first.get_by_text("Tiếp tục tư vấn",exact=False).tap()
    p.get_by_title("Đổi giao diện").tap()
    tap("Khách quan tâm (1)")
    fits()
    work.screenshot(path="/tmp/work-dark.png")
    tap("Tiếp tục tư vấn")
    assert "SP001" in p.locator(".session-summary").inner_text()
    assert "Khách thử" in p.locator(".article-context").inner_text()
    tap("Mở hồ sơ khách")
    p.locator(".modal [name=phase]").select_option(label="Ngừng chăm sóc")
    tap("Lưu hồ sơ")
    tap("← Bán hàng AI")
    tap("← Văn phòng AI")
    assert "Khách thử" not in work.inner_text()
    assert "Thử tư vấn" in work.inner_text()
    fits()
    print("TEAM WORK PASS")
