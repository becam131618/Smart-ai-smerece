"""Trang điều hành, xu hướng kho và nhân viên nhận bàn giao."""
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
    page.locator(".dock button").first.tap()
    desk=page.locator(".control-desk")
    def tab(label):
        desk.locator(".desk-tabs button").filter(has_text=label).tap()
    tab("Xu hướng")
    desk.get_by_text("Trong kho · Mở phân công").wait_for()
    assert "20 → 45" in desk.inner_text()
    desk.locator(".desk-pick").tap()
    tap("Bắt đầu giao việc")
    tap("Duyệt và chuyển cho Linh")
    page.locator(".dock button").first.tap()
    desk.locator(".desk-task").filter(has_text="Linh").wait_for()
    tab("Nhân viên")
    assert "Linh · 1 việc" in desk.inner_text()
    for w in [320,360,430]:
        page.set_viewport_size({"width":w,"height":800})
        page.get_by_title("Đổi giao diện").tap()
        assert page.evaluate("document.documentElement.scrollWidth")<=w
        assert desk.locator(".desk-tabs button").evaluate_all("els=>els.every(el=>el.offsetHeight>=44)")
    page.set_viewport_size({"width":360,"height":800})
    desk.screenshot(path="/tmp/morning55.png")
    desk.locator(".desk-task").first.tap()
    tap("Duyệt và chuyển cho Huy")
    page.get_by_text("Đã lưu trên thiết bị").wait_for()
    page.goto("http://localhost:4173/#dieu-hanh")
    page.reload()
    tab("Nhân viên")
    assert "Huy · 1 việc" in desk.inner_text()
    assert "Linh" not in desk.locator(".desk-staff").inner_text()
    assert desk.locator(".desk-roster button").count()==7
    fits()
    desk.get_by_text("Xem và duyệt tại đây").tap()
    page.locator(".desk-review").get_by_text("Duyệt và chuyển cho An").tap()
    page.locator(".desk-staff").get_by_text("An · 1 việc").wait_for()
    page.reload()
    desk.get_by_text("Duyệt (1)").tap()
    assert "Bước 4/7" in page.locator(".desk-review").inner_text()
    fits()
    print("MORNING PASS")
