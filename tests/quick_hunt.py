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
    titles=["Tai nghe"]
    def respond(r):
        url=r.request.url
        if url==img:
            return r.fulfill(path="public/icon-192.png")
        calls.append(url)
        headers={"Access-Control-Allow-Origin":"*"}
        if url.startswith("https://vi.wikipedia.org/"):
            return r.fulfill(json={"query":{"pages":[{"title":title,"pageviews":views} for title in titles]}},headers=headers)
        if url.startswith("https://shopee.vn/search?"):
            body=html
            if "keyword=Loa" in url:
                body=html.replace("Tai nghe xanh","Loa mini").replace("12/34","12/35")
            return r.fulfill(body=body,headers=headers)
        r.abort()
    p.route("https://*/**",respond)
    p.goto("http://localhost:4173/#tim-hang")
    group=p.get_by_role("group",name="Nguồn tìm hàng")
    def mode(label):
        group.get_by_text(label,exact=True).tap()
    def hunt():
        p.get_by_text("Tìm hàng",exact=True).first.tap()
    field=p.get_by_label("Yêu cầu tìm hàng")
    field.fill("không gửi nội dung này")
    p.get_by_text("Săn tự động",exact=True).tap()
    assert field.input_value()==""
    p.locator("#offer-status").get_by_text("1 sản phẩm mới phù hợp",exact=True).wait_for()
    assert field.input_value()==""
    assert len(calls)==3 and all("Tai%20nghe" in url for url in calls[1:])
    mode("Shopee + Lazada")
    calls.clear()
    hunt()
    status=p.locator("#offer-status")
    status.get_by_text("1 sản phẩm mới phù hợp",exact=True).wait_for()
    assert "Wikipedia tăng 100%" in status.inner_text()
    assert "Lazada · Không đọc được" in status.inner_text()
    assert len(calls)==3 and all("Tai%20nghe" in url for url in calls[1:]),calls
    p.reload()
    assert group.get_by_text("Shopee + Lazada",exact=True).get_attribute("aria-pressed")=="true"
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
    mode("Shopee + Lazada")
    query.fill("")
    calls.clear()
    titles.extend(["Loa","Xe đạp","Quạt điện"])
    hunt()
    status.get_by_text("2 sản phẩm mới phù hợp",exact=True).wait_for()
    assert len(calls)==7,calls
    assert p.locator("#quick-hunt a").count()==6
    filters=p.get_by_role("group",name="Lọc chủ đề")
    filters.get_by_text("Loa (1)",exact=True).tap()
    assert p.locator(".offer").count()==1 and "Loa mini" in p.locator(".offer").inner_text()
    for width in (320,360,430):
        p.set_viewport_size({"width":width,"height":780})
        assert p.evaluate("document.documentElement.scrollWidth")<=width
    filters.get_by_text("Tất cả (2)",exact=True).tap()
    assert p.locator(".offer").count()==2 and len(calls)==7
    mode("Tổng hợp")
    calls.clear()
    query.fill("Shopee tai nghe dưới 200k")
    hunt()
    status.get_by_text("1 sản phẩm mới phù hợp",exact=True).wait_for()
    assert calls == ["https://shopee.vn/search?keyword=tai%20nghe"], calls
    query.fill("Lazada tai nghe")
    hunt()
    fail.get_by_text("Không đọc được trang trực tiếp",exact=False).wait_for()
    assert calls[1:] == ["https://www.lazada.vn/catalog/?q=tai%20nghe"], calls
    assert p.locator("#quick-hunt a").get_attribute("href")==calls[-1]
    assert p.locator(".offer").count()==0
    calls.clear()
    mode("Droppii")
    p.get_by_text("Kết nối Droppii",exact=True).tap()
    p.locator("#nguon-san").get_by_text("Droppii",exact=True).wait_for()
    assert not calls
    b.close()
