from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    p.set_default_timeout(5000)
    url="https://example.org/san-pham.csv"
    calls=[]
    def feed(route):
        calls.append(1)
        route.fulfill(path="public/mau.csv",headers={"Access-Control-Allow-Origin":"*"})
    p.route(url,feed)
    p.goto("http://localhost:4173")
    def tap(text):
        p.get_by_text(text,exact=True).first.tap()
    tap("Thử duyệt 3 mẫu")
    tap("Tạm ẩn")
    tap("Hiện lại 1 mục")
    tap("Duyệt vào kho")
    p.get_by_text("Mô phỏng · 2 chờ duyệt").wait_for()
    p.evaluate("""url=>{
        localStorage.setItem("smart-scout-source",url)
        localStorage.setItem("smart-scout-filter",JSON.stringify({q:"",min:"9",max:"",order:"score"}))
    }""",url)
    p.reload()
    p.get_by_text("Bật quét trên Tổng quan").wait_for()
    assert not calls
    tap("Bật quét trên Tổng quan")
    p.get_by_text("Theo bộ lọc đã lưu · 1 chờ duyệt").wait_for()
    assert p.evaluate("document.documentElement.scrollWidth")<=360
    tap("Duyệt vào kho")
    p.get_by_text("Theo bộ lọc đã lưu · 0 chờ duyệt").wait_for()
    p.locator(".dock button").nth(2).tap()
    p.locator(".dock button").first.tap()
    p.get_by_text("Theo bộ lọc đã lưu · 0 chờ duyệt").wait_for()
    assert len(calls)==1
    tap("Quét lại ngay")
    p.get_by_text("Theo bộ lọc đã lưu · 0 chờ duyệt").wait_for()
    assert len(calls)==2
    tap("Tắt quét trên Tổng quan")
    p.reload()
    p.get_by_text("Bật quét trên Tổng quan").wait_for()
    assert len(calls)==2
    print("INBOX PASS")
