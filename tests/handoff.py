"""Giao việc từ kết quả săn hàng, duyệt và tiếp tục từ iPhone mô phỏng."""
from playwright.sync_api import sync_playwright
from datetime import datetime,timedelta,timezone
import shutil

end = datetime.now(timezone(timedelta(hours=7))).date()-timedelta(days=1)
feed = "Mã sản phẩm,Tên sản phẩm,Giá bán,Nhà bán,Link sản phẩm,Hoa hồng,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\n" + f"NEW,Tai nghe thử,290000,Cửa hàng thử,https://shopee.vn/product/111/222,12%,20,45,{end}"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page(viewport={'width':360,'height':810},is_mobile=True,has_touch=True,service_workers='block')
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://*/**',lambda r:r.abort())
    def tap(text):
        page.get_by_text(text,exact=True).first.tap()
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth')<=360
        assert not errors,errors
    page.goto("http://localhost:4173/#tim-hang")
    tap("Phân tích tệp nhà cung cấp")
    page.locator("#supplier-files input").set_input_files({"name":"offer.csv","mimeType":"text/csv","buffer":feed.encode()})
    tap("Duyệt vào kho")
    tap("Giao việc cho 7 nhân viên AI")
    board=page.locator(".team-board")
    board.get_by_text("Phân công 7 nhân viên").wait_for()
    fits()
    tap("Bắt đầu giao việc")
    tap("Duyệt và chuyển cho Linh")
    assert "20 → 45 (+125%)" in board.inner_text()
    tap("Yêu cầu sửa")
    board.locator("textarea").fill("Đối chiếu nguồn")
    tap("Trả lại để sửa")
    board.get_by_text("Trình lại kết quả").wait_for()
    board.locator("textarea").fill("Đã đối chiếu lại số liệu thử")
    tap("Trình lại kết quả")
    page.wait_for_timeout(300)
    page.goto("http://localhost:4173/#van-phong")
    page.reload()
    page.locator("main section").first.get_by_text("Tai nghe thử",exact=True).tap()
    board.locator(".team-result").filter(has_text="Đã đối chiếu lại số liệu thử").wait_for()
    tap("Duyệt và chuyển cho Huy")
    tap("Duyệt và chuyển cho An")
    assert "Bản nháp của quy trình" in board.inner_text()
    fits()
    page.screenshot(path="/tmp/team-light.png")
    tap("Bài Facebook")
    page.locator("#preview").wait_for()
    assert "Tai nghe thử" in page.locator("#preview").inner_text()
    tap("← Văn phòng AI")
    board.get_by_text("Bản nháp của quy trình").wait_for()
    page.get_by_title("Đổi giao diện").tap()
    page.locator(".dark").wait_for()
    fits()
    for name in ["Vy","Nam","Hà"]:
        tap("Duyệt và chuyển cho "+name)
    assert "34.800" in board.inner_text()
    tap("Duyệt bước cuối")
    board.get_by_text("Đã duyệt 7 kết quả").wait_for()
    assert board.get_by_text("Chờ duyệt nội dung").count()==2
    fits()
    page.screenshot(path="/tmp/team-dark.png")
    tap("Về Văn phòng AI")
    page.get_by_role("combobox",name="Sản phẩm trong kho").select_option("NEW")
    tap("Xem phân công")
    assert not board.get_by_text("Bắt đầu giao việc").count()
    page.once("dialog",lambda d:d.accept())
    tap("Đóng quy trình")
    page.get_by_role("combobox",name="Sản phẩm trong kho").wait_for()
    page.locator(".dock button").nth(2).tap()
    page.locator(".item").first.get_by_text("Văn phòng AI",exact=True).tap()
    board.get_by_text("Bắt đầu giao việc").wait_for()
    fits()
    print("HANDOFF PASS")
