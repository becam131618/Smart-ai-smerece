"""Tín hiệu quan tâm và mốc CSV cục bộ trên điện thoại. Không gửi truy vấn thật."""
from datetime import datetime, timedelta, timezone
import shutil
from playwright.sync_api import sync_playwright
from urllib.parse import parse_qs, urlsplit

today = datetime.now(timezone(timedelta(hours=7))).date()
utc = datetime.now(timezone.utc).date()
visits = {str(utc-timedelta(days=i)): 10 if i > 7 else 20 for i in range(1,15)}
photo = 'https://down-vn.img.susercontent.com/file/test'
calls = []
blocked = False

def respond(route):
    url = route.request.url
    if url == photo:
        route.fulfill(path='public/icon-192.png')
    elif url.startswith("https://vi.wikipedia.org/"):
        calls.append(url)
        if blocked:
            route.abort()
        else:
            route.fulfill(json={"query":{"pages":[{"title":"Tai nghe","pageviews":visits}]}},
                          headers={"Access-Control-Allow-Origin":"*"})
    else:
        raise AssertionError(url)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,service_workers="block")
    page.set_default_timeout(6000)
    page.route("https://*/**",respond)
    page.goto("http://localhost:4173/#shopee-affiliate")
    box = page.locator(".finder")
    weeks = page.locator(".shopee-weeks")
    def tap(label):
        box.get_by_text(label,exact=True).first.tap()
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth") <= 360
    tap("Dò chủ đề cho Shopee")
    box.get_by_text("Tai nghe · +100%").wait_for()
    assert len(calls)==1 and len(parse_qs(urlsplit(calls[0]).query)["titles"][0].split("|")) == 40
    assert box.locator(".topic-list a").nth(1).get_attribute("href") == "https://shopee.vn/search?keyword=Tai%20nghe"
    assert not box.locator(".offer").count()
    fits()
    blocked=True
    tap("Dò chủ đề cho Shopee")
    box.get_by_text("Gia dụng",exact=True).first.wait_for()
    assert not box.locator(".offer").count()
    calls.clear()
    tap("Theo dõi lượt bán theo tuần")
    def add(age, sales):
        day=today-timedelta(days=age)
        weeks.locator("input[type=date]").fill(str(day))
        csv="Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Sales,Commission Rate,Rating Star\n" + (
            f"12,34,Tai nghe thử,{250000 if age==8 else 200000},{photo},https://shopee.vn/product/12/34,{sales},12%,4.8\n"
            f"12,35,Loa thử,100000,{photo},https://shopee.vn/product/12/35,{sales},5%,")
        with page.expect_file_chooser() as fc:
            tap("Chọn tệp ngày " + day.strftime("%d/%m/%Y"))
        fc.value.set_files({"name":"shopee.csv","mimeType":"text/csv","buffer":csv.encode()})
        tap("Lưu mốc bán hàng")
        weeks.get_by_text("Đã lưu mốc "+day.strftime("%d/%m/%Y")+".").wait_for()
    for age,sales in [(1,160),(15,100),(8,120)]:
        add(age,sales)
    weeks.get_by_text("2 sản phẩm tăng lượt bán").wait_for()
    fits()
    tap("Đối chiếu giá và lượt bán")
    weeks.get_by_text("Giá giảm ít nhất một lần",exact=True).wait_for()
    assert "250.000" in weeks.inner_text()
    select=weeks.get_by_label("Lọc biến động giá")
    select.select_option("steady")
    assert "Loa thử" in weeks.locator("article").inner_text()
    select.select_option("down")
    assert weeks.locator("article a").first.get_attribute("href")=="https://shopee.vn/product/12/34"
    for width in (320,360,430):
        page.set_viewport_size({"width":width,"height":790})
        assert page.evaluate("document.documentElement.scrollWidth")<=width
    page.set_viewport_size({"width":360,"height":790})
    weeks.locator("article").first.screenshot(path="/tmp/compare841.png")
    weeks.screenshot(path="/tmp/shopee-weeks.png")
    page.reload()
    page.get_by_title("Đổi giao diện").tap()
    tap("Theo dõi lượt bán theo tuần")
    tap("Xem sản phẩm từ mốc đã lưu")
    box.get_by_text("2 sản phẩm mới phù hợp").wait_for()
    picks=box.get_by_role("region",name="Sản phẩm tăng lượt bán")
    picks.get_by_text("Tăng lượt bán · 1 gợi ý tiếp thị").wait_for()
    assert "24.000" in picks.inner_text() and "Thiếu điểm đánh giá" in picks.inner_text()
    for width in (320,360,430):
        page.set_viewport_size({"width":width,"height":790})
        assert page.evaluate("document.documentElement.scrollWidth")<=width
    page.set_viewport_size({"width":360,"height":790})
    tap("So sánh hai sản phẩm tăng lượt bán")
    pair=box.locator(".market-pair")
    pair.wait_for()
    assert "Tai nghe thử" in pair.inner_text() and "Loa thử" in pair.inner_text()
    pair.get_by_text("Bỏ chọn").tap()
    tap("Xem sản phẩm đề xuất")
    page.wait_for_function("document.activeElement.classList.contains('offer')")
    assert not calls
    assert "20 → 40 (+100%)" in box.inner_text()
    assert "100 → 120 → 160" in box.inner_text()
    assert "200.000 → 250.000 → 200.000" in box.inner_text()
    fits()
    page.get_by_label("Yêu cầu tìm hàng").fill("Tai nghe Shopee có lượt bán tăng dưới 300k")
    tap("Tìm hàng")
    box.get_by_text("Lượt bán tăng · 1").wait_for()
    assert box.locator(".offer").count() == 1
    fits()
    box.locator(".offer").screenshot(path="/tmp/shopee-weeks-result.png")
    tap("Duyệt vào kho")
    tap("Xác nhận lưu kho")
    box.get_by_text("Đã duyệt SH-12-34 · Mở chiến dịch →").wait_for()
    tap("Giao viết nội dung")
    tap("Giao soạn · Bài Facebook")
    body=page.locator("textarea[rows='8']")
    assert "Tai nghe thử" in body.input_value()
    page.get_by_text("Thư viện (1)",exact=True).wait_for()
    page.reload()
    page.goto("http://localhost:4173/#van-phong")
    page.get_by_text("Soạn Bài Facebook · Tai nghe thử · SH-12-34",exact=True).tap()
    page.get_by_text("Mở bản nháp · Chờ duyệt",exact=True).tap()
    assert "Tai nghe thử" in body.input_value()
    page.locator(".dock button").nth(2).tap()
    page.get_by_text("Giao viết nội dung",exact=True).first.tap()
    for width in (320,360,430):
        page.set_viewport_size({"width":width,"height":790})
        assert page.evaluate("document.documentElement.scrollWidth")<=width
    page.set_viewport_size({"width":360,"height":790})
    page.get_by_text("Mở nháp · Bài Facebook",exact=True).tap()
    page.get_by_text("Thư viện (1)",exact=True).wait_for()
    def approve():
        page.get_by_label("Tôi đã kiểm tra trên sàn",exact=False).check()
        page.get_by_text("Duyệt nội dung",exact=True).tap()
    approve()
    page.get_by_text("Tạo chiến dịch từ bài đã duyệt",exact=True).tap()
    def check_widths():
        for width in (320,360,430):
            page.set_viewport_size({"width":width,"height":790})
            assert page.evaluate("document.documentElement.scrollWidth")<=width
        page.set_viewport_size({"width":360,"height":790})
    check_widths()
    page.locator(".draft-actions [name=start]").fill((datetime.now()+timedelta(hours=2)).strftime("%Y-%m-%dT%H:%M"))
    page.get_by_text("Tạo và giao 3 nhiệm vụ",exact=True).tap()
    campaign=page.locator("#selected-campaign")
    campaign.get_by_text("Bài Facebook · Đã duyệt",exact=True).wait_for()
    assert "1/4 đã duyệt" in campaign.inner_text()
    campaign.get_by_text("Nhiệm vụ trong chiến dịch").tap()
    check_widths()
    campaign.get_by_text("Chuẩn bị tư vấn bán hàng",exact=False).tap()
    page.get_by_text("Xem nháp · Tư vấn khách hàng",exact=True).tap()
    assert "Tai nghe thử" in body.input_value()
    page.get_by_text("Thư viện (4)",exact=True).wait_for()
    assert not page.get_by_text("Thử tư vấn từ bài này").count()
    approve()
    page.get_by_text("Thử tư vấn từ bài này",exact=True).tap()
    assert "Tai nghe thử" in page.locator(".article-context").inner_text()
    page.goto("http://localhost:4173/#dieu-hanh")
    report=page.get_by_role("region",name="Báo cáo đầu ngày")
    report.get_by_text("Cần đặt lịch mô phỏng",exact=True).wait_for()
    check_widths()
    report.get_by_text("Cần đặt lịch mô phỏng",exact=True).tap()
    page.get_by_text("Bài Facebook · SH-12-34",exact=True).first.wait_for()
    assert "Tai nghe thử" in body.input_value()
    page.goto("http://localhost:4173/#chien-dich")
    board=page.locator(".review-desk")
    board.get_by_text("2/4 đã duyệt",exact=False).wait_for()
    board.get_by_label("Lọc chiến dịch").select_option("sales")
    assert "20 → 40" in board.inner_text()
    board.get_by_label("Lọc chiến dịch").select_option("0")
    assert not board.locator("article").count()
    board.get_by_label("Lọc chiến dịch").select_option("5")
    board.locator("article summary").tap()
    check_widths()
    board.locator("article").get_by_text("Chuẩn bị tư vấn bán hàng",exact=False).first.tap()
    page.get_by_text("Xem nháp · Tư vấn khách hàng",exact=True).wait_for()
    page.goto("http://localhost:4173/#chien-dich")
    board.get_by_text("Mở chiến dịch",exact=False).first.tap()
    assert "2/4 đã duyệt" in campaign.inner_text()
    page.goto("http://localhost:4173/#chien-dich")
    page.reload()
    board.get_by_text("Duyệt nội dung ·",exact=False).first.tap()
    assert "Tai nghe thử" in body.input_value()
    page.goto("http://localhost:4173/#shopee-affiliate")
    tap("Theo dõi lượt bán theo tuần")
    tap("Các mốc đã lưu (3)")
    page.once("dialog", lambda d: d.accept())
    tap("Xóa tất cả mốc Shopee")
    weeks.get_by_text("Đã xóa các mốc.").wait_for()
    page.reload()
    tap("Theo dõi lượt bán theo tuần")
    assert weeks.get_by_text("Còn thiếu").count()==3
    page.locator(".dock button").nth(2).tap()
    assert "Tai nghe thử" in page.locator(".item").first.inner_text()
    print("SHOPEE WEEKS PASS")
