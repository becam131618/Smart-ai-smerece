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
    tap("Xem trước chiến dịch")
    modal=page.locator(".campaign-preview")
    modal.get_by_text("Phân công 7 nhân viên").wait_for()
    assert "20 → 45" in modal.inner_text()
    assert modal.locator("a").first.get_attribute("href")=="https://shopee.vn/product/111/222"
    tap("Quay lại")
    page.get_by_title("Đổi giao diện").tap()
    tap("Xem trước chiến dịch")
    tap("Yêu cầu chung cho cả đội (tùy chọn)")
    modal.get_by_label("Khách hàng mục tiêu").fill("sinh viên")
    modal.get_by_label("Đặc điểm đã kiểm chứng").fill("Màu đen")
    tap("Xem thử · Bài Facebook")
    tap("Xem thử · Kịch bản TikTok")
    assert modal.inner_text().count("sinh viên")>=2
    for width in (320,360,430):
        page.set_viewport_size({"width":width,"height":780})
        assert modal.evaluate("e=>e.scrollWidth<=e.clientWidth")
    tap("Lưu kho và bắt đầu giao việc")
    board=page.locator(".team-board")
    board.get_by_text("Duyệt và chuyển cho Linh").wait_for()
    page.get_by_title("Đổi giao diện").tap()
    page.set_viewport_size({"width":360,"height":800})
    fits()
    for name in ["Linh","Huy","An"]:
        tap("Duyệt và chuyển cho "+name)
    tap("Bài Facebook")
    article=page.locator("#preview")
    article.wait_for()
    assert "sinh viên" in article.inner_text() and "Màu đen" in article.inner_text()
    fits()
    print("CAMPAIGN PASS")
