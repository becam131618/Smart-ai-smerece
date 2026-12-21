"""Thử luồng một chạm không đăng nhập với phản hồi mô phỏng."""
from datetime import datetime, timezone, timedelta
import shutil
from playwright.sync_api import sync_playwright

now=datetime.now(timezone.utc).date()
views={(now-timedelta(days=i)).isoformat():20 if i<=7 else 10 for i in range(1,15)}
img="https://down-vn.img.susercontent.com/file/test"
html=f'<a href="/product/12/34"><img alt="Tai nghe xanh" src="{img}">₫150.000</a>'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
    p.set_default_timeout(6000)
    calls=[]
    def respond(r):
        url=r.request.url
        if url==img:
            return r.fulfill(path="public/icon-192.png")
        calls.append(url)
        headers={"Access-Control-Allow-Origin":"*"}
        if url.startswith("https://vi.wikipedia.org/"):
            return r.fulfill(json={"query":{"pages":[{"title":"Tai nghe","pageviews":views}]}},headers=headers)
        if url.startswith("https://shopee.vn/search?"):
            return r.fulfill(body=html,headers=headers)
        r.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#tim-hang")
    group=p.get_by_role("group",name="Nguồn tìm hàng")
    def mode(label):
        group.get_by_text(label,exact=True).tap()
    def hunt():
        p.get_by_text("Tìm hàng",exact=True).first.tap()
    mode("Cả hai")
    hunt()
    status=p.locator("#offer-status")
    status.get_by_text("1 sản phẩm mới phù hợp",exact=True).wait_for()
    assert "Wikipedia tăng 100%" in status.inner_text()
    assert "Lazada · Không đọc được" in status.inner_text()
    assert len(calls)==3 and all("Tai%20nghe" in url for url in calls[1:]),calls
    p.reload()
    assert group.get_by_text("Cả hai",exact=True).get_attribute("aria-pressed")=="true"
    mode("Lazada")
    query=p.get_by_label("Yêu cầu tìm hàng")
    query.fill("tai nghe dưới 200k")
    hunt()
    fail=p.locator("#finder-message")
    fail.get_by_text("Không đọc được trang trực tiếp",exact=False).wait_for()
    assert calls[-1]=="https://www.lazada.vn/catalog/?q=tai%20nghe"
    assert p.locator("#quick-hunt a").get_attribute("href")==calls[-1]
    p.get_by_text("Dùng bản lưu Safari hoặc dán sản phẩm",exact=True).tap()
    p.get_by_label("Đọc bản lưu Lazada",exact=True).wait_for()
    assert p.get_by_label("Từ khóa trên Lazada").input_value()=="tai nghe"
    mode("Shopee")
    hunt()
    status.get_by_text("1 sản phẩm mới phù hợp",exact=True).wait_for()
    assert len(calls)==5
    query.fill("Lazada tai nghe")
    hunt()
    fail.get_by_text("Tên sàn trong yêu cầu",exact=False).wait_for()
    assert len(calls)==5
    p.get_by_title("Đổi giao diện").tap()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    b.close()
