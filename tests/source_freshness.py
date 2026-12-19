"""Đối chiếu kỳ bán theo nguồn, từ lúc lưu kho đến khi nguồn lỗi và phục hồi."""
import shutil
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

url="https://example.org/catalog.csv"
link="https://shopee.vn/product/12/34"
today=datetime.now(timezone(timedelta(hours=7))).date()
age=1
stamp=""
rate="5%"
def reply(route):
    if age is None:
        route.abort()
        return
    day=(today-timedelta(days=age)).isoformat()
    body=("Mã sản phẩm,Tên sản phẩm,Giá bán,Ngành hàng,Nhà bán,Hoa hồng,Link sản phẩm,Ảnh sản phẩm,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày,Nguồn cập nhật lúc\n"
          f"DEN,Đèn đọc sách,120000,Gia dụng,Shop,{rate},{link},https://example.org/img,10,20,{day},{stamp}")
    route.fulfill(body=body,headers={"Access-Control-Allow-Origin":"*"})

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(8000)
    p.route("https://*/**",lambda r:r.abort())
    p.route(url,reply)
    home="http://localhost:4173/"
    p.goto(home+"#nguon-san")
    hub=p.locator("#nguon-san")
    hub.locator("select").select_option("url")
    hub.locator("input").fill(url)
    hub.get_by_text("Kiểm tra và lưu URL",exact=True).tap()
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    hub.get_by_text("Săn hàng mỗi ngày",exact=True).tap()
    box=p.locator(".daily-watch")
    def tap(label,root=box):
        root.get_by_text(label,exact=True).first.tap()
    tap("Thiết lập")
    box.locator("select").select_option("feeds")
    tap("Quét và lưu theo dõi")
    tap("Duyệt vào kho")
    box.get_by_text("Mở phân công · DEN",exact=True).wait_for()
    p.goto(home+"#marketing")
    form=p.locator("#affiliate-form")
    form.locator("select").select_option("DEN")
    for k,v in {"network":"Shopee","rate":"5","url":link+"?ref=test"}.items():
        form.locator("[name="+k+"]").fill(v)
    tap("Kiểm tra trước khi lưu",p)
    tap("Chọn DEN",p)
    p.once("dialog",lambda d:d.accept())
    tap("Áp dụng (1)",p)
    p.locator("#link-check").wait_for()
    p.goto(home+"#dieu-hanh")
    pick=p.locator(".day-plan .desk-pick")
    pick.wait_for()
    pick.get_by_text("Khớp tỷ lệ nguồn 5%",exact=True).wait_for()
    pick.get_by_text("Chưa rõ giờ cập nhật của nguồn",exact=True).wait_for()
    stamp=(datetime.now(timezone.utc)-timedelta(hours=25)).isoformat()
    tap("Quét lại nguồn")
    box.get_by_text("1 mục bị loại",exact=False).wait_for()
    assert not pick.count()
    stamp=datetime.now(timezone.utc).isoformat(timespec="seconds")
    rate=""
    tap("Quét lại nguồn")
    pick.get_by_text("Nguồn thiếu tỷ lệ",exact=False).wait_for()
    pick.get_by_text("Nguồn cập nhật",exact=False).wait_for()
    rate="7%"
    tap("Quét lại nguồn")
    tap("1 sản phẩm lệch hoa hồng",p)
    p.get_by_text("DEN · Đã nhập 5% · Nguồn 7%",exact=True).wait_for()
    assert not pick.count()
    rate="5%"
    age=9
    tap("Quét lại nguồn")
    box.get_by_text("Toàn bộ kỳ bán đã cũ",exact=False).wait_for()
    assert not pick.count()
    tap("1 nguồn cần kiểm tra",p)
    for width in [320,360,430]:
        p.set_viewport_size({"width":width,"height":780})
        p.get_by_title("Đổi giao diện").tap()
        assert p.evaluate("document.documentElement.scrollWidth")<=width
        if width==360:p.locator("#period-status").screenshot(path="/tmp/fresh77.png")
    age=1
    tap("Quét lại nguồn")
    pick.wait_for()
    age=None
    tap("Quét lại nguồn")
    box.locator("[role=alert]").wait_for()
    p.reload()
    box.get_by_text("Lần quét gần nhất thất bại",exact=False).wait_for()
    assert not pick.count()
    age=1
    tap("Quét lại nguồn")
    pick.wait_for()
    print("SOURCE FRESHNESS PASS")
