"""Yêu cầu chung, tư vấn và duyệt ngay trên bảng điều phối."""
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
    tap("Yêu cầu chung cho cả đội (tùy chọn)")
    board.get_by_label("Khách hàng mục tiêu").fill("sinh viên ở trọ")
    board.get_by_label("Đặc điểm đã kiểm chứng").fill("Vỏ màu trắng")
    board.get_by_label("Chi phí dự kiến").fill("100000")
    assert "3 đơn" in board.inner_text()
    tap("Bắt đầu giao việc")
    tap("Xem 7 vai trò")
    desk=page.locator("#team-desk")
    assert desk.locator("details").count()==8
    tap("Thử trả lời khách")
    tap("Giá bao nhiêu?")
    chat=page.locator("#team-chat")
    assert chat.locator("a").get_attribute("href")=="https://shopee.vn/product/111/222"
    assert "290.000" in chat.inner_text()
    fits()
    tap("Duyệt và chuyển cho Linh")
    page.get_by_text("Đã lưu trên thiết bị").wait_for()
    page.goto("http://localhost:4173/#van-phong")
    page.reload()
    page.locator("main section").first.get_by_text("Tai nghe thử",exact=True).tap()
    tap("Duyệt và chuyển cho Huy")
    tap("Duyệt và chuyển cho An")
    tap("Xem bài của đội")
    tap("Xem tại đây · Bài Facebook")
    copy=page.locator("#team-copy")
    assert "sinh viên ở trọ" in copy.inner_text()
    assert "Vỏ màu trắng" in copy.inner_text()
    approve=copy.get_by_text("Duyệt riêng bài này",exact=True).first
    assert approve.is_disabled()
    copy.get_by_label("Tôi đã kiểm tra trên sàn",exact=False).first.check()
    tap("Duyệt riêng bài này")
    assert copy.get_by_text("Chờ duyệt nội dung",exact=True).count()==1
    page.get_by_title("Đổi giao diện").tap()
    page.locator(".dark").wait_for()
    fits()
    for name in ["Vy","Nam","Hà"]:
        tap("Duyệt và chuyển cho "+name)
    assert "3 đơn" in board.inner_text()
    tap("Duyệt bước cuối")
    board.get_by_text("Đã duyệt 7 kết quả").wait_for()
    fits()
    print("TEAM DESK PASS")
