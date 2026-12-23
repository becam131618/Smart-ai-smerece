"""Kiểm tra bản tĩnh và bản riêng với API Shopee mô phỏng, không gọi ra ngoài."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

offer = {
    "productName": "Tai nghe thử", "itemId": 34, "shopId": 12, "shopName": "Shop thử",
    "productLink": "https://shopee.vn/product/12/34", "offerLink": "https://s.shopee.vn/test",
    "imageUrl": "https://down-vn.img.susercontent.com/file/test", "sales": 247,
    "priceMin": "120000", "priceMax": "180000", "ratingStar": "4.8", "commissionRate": "0.125"
}
result = {"data": {"productOfferV2": {"nodes": [offer, dict(offer, itemId=35)]}}}

with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    options = dict(viewport={"width": 360, "height": 795}, is_mobile=True, has_touch=True, service_workers="block")
    def setup():
        page=browser.new_page(**options)
        page.set_default_timeout(6000)
        page.route("https://*/**",lambda r:r.abort())
        page.route(offer["imageUrl"],lambda r:r.fulfill(path="public/icon-192.png"))
        return page
    page=setup()
    page.goto("http://localhost:4173/#shopee-affiliate")
    panel=page.locator(".shopee-panel")
    panel.get_by_text("Chọn tệp sản phẩm",exact=True).wait_for()
    assert not page.locator("input[type=password]").count()
    assert not page.get_by_text("Bật tìm qua Shopee",exact=True).count()
    panel.screenshot(path="/tmp/shopee-portal.png")
    exact=panel.get_by_role("region",name="Tra đúng sản phẩm Shopee")
    exact.get_by_label("Mã hoặc liên kết Shopee").fill("SH-12-34")
    extra=dict(offer,shopId=99,productName="Sai cửa hàng",productLink="https://shopee.vn/product/99/34")
    exact.get_by_label("Tra mã trong tệp Shopee").set_input_files({
        "name":"test.json","mimeType":"application/json","buffer":json.dumps({"nodes":[offer,extra]}).encode()})
    page.locator("#offer-status").get_by_text("Tra đúng mã SH-12-34",exact=False).wait_for()
    assert page.locator(".offer").count()==1
    assert "Sai cửa hàng" not in page.locator(".offer").inner_text()
    page.reload()
    panel.get_by_text("Chọn tệp sản phẩm",exact=True).tap()
    page.locator("#supplier-files input").set_input_files({
        "name":"offer.json", "mimeType":"application/json", "buffer":json.dumps(result).encode()})
    page.get_by_text("1 sản phẩm mới phù hợp").wait_for()
    card=page.locator(".offer")
    assert "12,5%" in card.inner_text() and "247" in card.inner_text()
    assert "Tiki" not in card.inner_text()
    card.get_by_text("Duyệt vào kho").tap()
    review=page.locator(".offer-review")
    assert not review.locator("input[type=checkbox]").is_checked()
    review.locator("input[name=price]").fill("200000")
    review.get_by_text("Lưu kho và tạo bản nháp").tap()
    review.get_by_text("Kịch bản TikTok",exact=True).tap()
    assert review.is_visible()
    review.locator("input[name=price]").fill("150000")
    review.screenshot(path="/tmp/shopee-offer.png")
    review.locator("[name=variant]").fill("Màu đen")
    review.get_by_text("Xem trước chiến dịch",exact=True).tap()
    campaign=page.locator(".campaign-preview")
    campaign.get_by_text("Xem thử · Bài Facebook",exact=True).tap()
    assert "Màu đen" in campaign.inner_text() and "150.000" in campaign.inner_text()
    assert offer["offerLink"] not in campaign.inner_text()
    campaign.get_by_text("Quay lại").tap()
    assert review.locator("[name=variant]").input_value()=="Màu đen"
    review.get_by_text("Kịch bản TikTok",exact=True).tap()
    preview=page.locator("#preview")
    preview.get_by_text("Kịch bản TikTok · SH-12-34",exact=True).wait_for()
    assert "Màu đen" in preview.inner_text() and "150.000" in preview.inner_text()
    assert offer["productLink"] in preview.inner_text() and offer["offerLink"] not in preview.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth")<=360
    page.locator(".dock button").nth(2).tap()
    first=page.locator(".item").first
    assert first.locator("a").get_attribute("href")==offer["productLink"]
    assert "150.000" in first.inner_text()
    page.close()

    page=setup()
    page.goto("http://localhost:4173/#shopee-affiliate")
    page.get_by_text("Thêm danh mục Shopee từ tệp hoặc URL →",exact=True).tap()
    hub=page.locator("#nguon-san")
    hub.locator("input[type=file]").set_input_files({
        "name":"catalog.json","mimeType":"application/json",
        "buffer":json.dumps({"nodes":[offer]}).encode()})
    hub.get_by_text("Đã lưu nguồn Shopee",exact=False).wait_for()
    page.reload()
    page.goto("http://localhost:4173/#shopee-affiliate")
    panel=page.locator(".shopee-panel")
    panel.get_by_text("Kiểm tra danh mục Shopee",exact=True).tap()
    panel.get_by_text("1 có hoa hồng dương",exact=False).wait_for()
    assert not panel.get_by_text("Kiểm tra quyền đọc Shopee",exact=True).count()
    assert page.evaluate("document.documentElement.scrollWidth")<=360
    panel.get_by_text("Săn riêng Shopee ngay →",exact=True).tap()
    page.get_by_text("1 sản phẩm mới phù hợp").first.wait_for()
    page.reload()
    page.goto("http://localhost:4173/#tim-hang")
    page.get_by_label("Yêu cầu tìm hàng").fill(offer["offerLink"]+"?tracking=ignored")
    page.get_by_text("Khớp danh mục đã lưu ngày",exact=False).wait_for()
    page.get_by_text("Đúng sản phẩm · Xem phân tích",exact=True).tap()
    page.locator(".offer").get_by_text("Tai nghe thử",exact=True).first.wait_for()
    assert page.locator(".offer").count()==1
    page.close()

    # Isolated transport for Node. Only a mock response can reach the test browser.
    cli=Path(folder)/"tailscale"
    cli.write_text('#!/bin/sh\necho \'{"BackendState":"Running","Self":{"DNSName":"pc.test.ts.net."}}\'\n')
    cli.chmod(0o700)
    hook=Path(folder)/"fetch.mjs"
    hook.write_text("""
globalThis.fetch=async(url,opts)=>{
  if(opts.body.includes("limit: 1,")&&!opts.body.includes("keyword"))
    return Response.json({data:{productOfferV2:{nodes:["""+json.dumps(offer)+"""]}}});
  if(url!=="https://open-api.affiliate.shopee.vn/graphql"||!opts.headers.authorization.includes("SHA256 Credential=123")||(opts.body.includes("keyword")&&!opts.body.includes("tai nghe")))throw Error("request mismatch");
  return Response.json("""+json.dumps(result)+""");
};
""")
    proc=subprocess.Popen(["node","--import",hook.as_uri(),"server/local.mjs","--phone"],stdout=subprocess.PIPE,text=True,
        env=dict(os.environ,PATH=folder+os.pathsep+os.environ["PATH"],SHOPEE_APP_ID="123",SHOPEE_APP_SECRET="only-for-test"))
    try:
        token=next(line for line in proc.stdout if "Mã ghép" in line).split()[-1]
        page=setup()
        calls=[]
        def proxy(route):
            path=urlsplit(route.request.url).path
            if path=="/api/shopee/offers":
                calls.append(route.request.post_data_json)
            response=route.fetch(url="http://127.0.0.1:4317"+path,headers=route.request.headers)
            route.fulfill(response=response)
        page.route("https://pc.test.ts.net/**",proxy)
        page.goto("https://pc.test.ts.net/#shopee-affiliate")
        def tap(label):
            page.get_by_text(label,exact=True).first.tap()
        page.get_by_title("Đổi giao diện").tap()
        page.get_by_label("Yêu cầu tìm hàng").fill("tai nghe Shopee hoa hồng từ 10%")
        page.get_by_label("Mã ghép nối từ laptop").fill("wrong")
        tap("Bật tìm qua Shopee")
        tap("Kiểm tra quyền đọc Shopee")
        page.locator(".shopee-panel section").get_by_text("Kiểm tra lại mã ghép nối",exact=False).wait_for()
        assert calls==[{"check":True}]
        group=page.get_by_role("group",name="Nguồn tìm hàng")
        def mode(name):
            group.get_by_text(name,exact=True).tap()
        mode("Shopee")
        tap("Tìm hàng")
        status=page.locator("#offer-status")
        status.get_by_text("Kiểm tra lại mã ghép nối",exact=False).first.wait_for()
        assert calls==[{"check":True},{"keyword":"tai nghe"}]
        assert page.locator(".offer").count()==0
        calls.clear()
        tap("Tắt tìm qua Shopee")
        page.get_by_label("Mã ghép nối từ laptop").fill(token)
        tap("Bật tìm qua Shopee")
        assert not calls
        tap("Kiểm tra quyền đọc Shopee")
        page.locator(".shopee-panel section").get_by_text("Đã đọc API Shopee",exact=False).wait_for()
        assert calls==[{"check":True}]
        assert not page.locator(".offer").count()
        calls.clear()
        lookup=page.get_by_label("Mã hoặc liên kết Shopee")
        lookup.fill("https://vn.shp.ee/test")
        tap("Tra mã qua API Shopee")
        page.get_by_text("Với link rút gọn",exact=False).first.wait_for()
        assert not calls
        lookup.fill("https://shopee.vn/product/12/34?tracking=private")
        tap("Tra mã qua API Shopee")
        status.get_by_text("Tra đúng mã SH-12-34",exact=False).wait_for()
        assert calls==[{"shopId":"12","itemId":"34"}]
        assert page.locator(".offer").count()==1
        lookup.fill("SH-99-34")
        tap("Tra mã qua API Shopee")
        status.get_by_text("Shopee trả mã khác",exact=False).first.wait_for()
        assert not page.locator(".offer").count()
        calls.clear()
        query=page.get_by_label("Yêu cầu tìm hàng")
        query.fill("")
        tap("Tìm hàng")
        status.get_by_text("1 sản phẩm mới phù hợp").wait_for()
        assert calls==[{"keyword":""}]
        assert "Đã đọc API Shopee" in status.inner_text()
        query.fill("tai nghe dưới 100k")
        tap("Tìm hàng")
        status.get_by_text("0 sản phẩm mới phù hợp").wait_for()
        assert calls[-1]=={"keyword":"tai nghe"}
        query.fill("tai nghe hoa hồng từ 10%")
        page.locator(".hunt-options summary").first.tap()
        tap("Tìm hàng tăng lượt bán")
        status.get_by_text("Tuần trước từ 10 lượt bán",exact=False).wait_for()
        assert calls==[{"keyword":""}]+[{"keyword":"tai nghe"}]*2
        assert page.locator(".offer").count()==0
        mode("Lazada")
        tap("Tìm hàng tăng lượt bán")
        page.locator("#finder-message").get_by_text("Cần danh mục",exact=False).wait_for()
        assert len(calls)==3
        mode("Shopee")
        tap("Tìm hàng")
        status.get_by_text("1 sản phẩm mới phù hợp").wait_for()
        assert len(calls)==4 and calls[-1]=={"keyword":"tai nghe"}
        for width in (320,360,430):
            page.set_viewport_size({"width":width,"height":795})
            assert page.evaluate("document.documentElement.scrollWidth")<=width
        page.set_viewport_size({"width":360,"height":795})
        mode("Tổng hợp")
        query.fill("tai nghe Shopee hoa hồng từ 10%")
        calls.clear()
        tap("Tìm hàng")
        page.get_by_text("1 sản phẩm mới phù hợp").wait_for()
        assert calls==[{"keyword":"tai nghe"}]
        tap("Săn riêng Shopee")
        page.locator("#offer-status").get_by_text("Đã ghi 1 mốc",exact=False).wait_for()
        assert calls==[{"keyword":"tai nghe"}]*2
        assert "Đã đọc API Shopee" in page.locator(".shopee-run").inner_text()
        assert "only-for-test" not in page.content()
        assert page.evaluate("document.documentElement.scrollWidth")<=360
        tap("Duyệt vào kho")
        page.locator(".offer-review [name=price]").fill("150000")
        page.locator(".offer-review [name=attach]").check()
        tap("Xác nhận lưu kho")
        tap("Đã duyệt SH-12-34 · Mở chiến dịch →")
        assert page.get_by_label("Sản phẩm chiến dịch").input_value()=="SH-12-34"
        assert page.locator("input[name=url]").first.input_value()==offer["offerLink"]
        assert token not in page.evaluate("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)")
        # Follow the approved offer through a draft and its simulated sales conversation.
        page.locator(".dock button").nth(3).tap()
        page.locator("select").first.select_option("SH-12-34")
        tap("Tạo bản nháp")
        approve=page.get_by_text("Duyệt nội dung",exact=True)
        assert approve.is_disabled()
        tap("Đọc lại trang sản phẩm")
        page.get_by_text("Không đọc được đúng sản phẩm",exact=False).wait_for()
        source=page.get_by_label("Hoặc chọn bản lưu Safari mới")
        def check_source(price,stock,until,direct=False):
            item={"@type":"Product","name":"Tai nghe thử","url":offer["productLink"],"image":offer["imageUrl"],
                  "offers":{"price":price,"priceCurrency":"VND","availability":"https://schema.org/"+stock,"priceValidUntil":until}}
            html='<link rel="canonical" href="'+offer["productLink"]+'"><script type="application/ld+json">'+json.dumps(item)+'</script>'
            if direct:
                page.route(offer["productLink"],lambda r:r.fulfill(body=html,headers={"Access-Control-Allow-Origin":"*"}))
                tap("Đọc lại trang sản phẩm")
                return
            source.set_input_files({"name":"page.html","mimeType":"text/html","buffer":html.encode()})
        check_source(150000,"OutOfStock","2099-12-01")
        page.get_by_text("Nguồn báo hết hàng hoặc ngừng bán.",exact=True).wait_for()
        assert approve.is_disabled()
        check_source(155000,"InStock","2099-12-01")
        page.get_by_text("khác giá kho",exact=False).wait_for()
        assert approve.is_disabled()
        check_source(150000,"InStock","2020-01-01")
        page.get_by_text("Giá nguồn hết hiệu lực",exact=False).wait_for()
        assert approve.is_disabled()
        check_source(150000,"InStock","2099-12-01",direct=True)
        page.get_by_text("Trang Shopee · Tìm công khai",exact=False).wait_for()
        page.get_by_title("Đổi giao diện").tap()
        page.get_by_label("Tôi đã kiểm tra trên sàn",exact=False).check()
        assert "Nguồn ghi còn hàng" in page.locator("#preview").inner_text()
        for width in (320,360,430):
            page.set_viewport_size({"width":width,"height":795})
            assert page.evaluate("document.documentElement.scrollWidth")<=width
        tap("Duyệt nội dung")
        tap("Thử tư vấn từ bài này")
        context=page.locator(".article-context")
        assert context.locator("a").get_attribute("href")==offer["offerLink"]
        assert "có thể nhận hoa hồng" in context.inner_text()
        tap("Mẫu trong bài giá bao nhiêu?")
        assert "150.000" in page.locator("#last-reply").inner_text()
        assert page.locator("#last-reply a").get_attribute("href")==offer["offerLink"]
        page.reload()
        page.locator(".dock button").nth(1).tap()
        tap("Shopee Affiliate")
        assert page.get_by_label("Mã ghép nối từ laptop").input_value()==""
        page.goto("https://pc.test.ts.net/#noi-dung")
        tap("Đặt lịch mô phỏng")
        tap("Tạo lịch chờ duyệt")
        tap("Duyệt lịch")
        panel=page.get_by_role("region",name="Rà soát nguồn")
        panel.get_by_text("1 lịch chưa chạy trên mọi kênh · 1 đã duyệt").wait_for()
        tap("Kiểm tra lại các lịch")
        panel.get_by_text("Nguồn ghi còn hàng",exact=False).wait_for()
        source=panel.get_by_label("Hoặc chọn bản lưu Safari mới")
        check_source(150000,"OutOfStock","2099-12-01")
        panel.get_by_text("1 lịch tạm dừng",exact=False).wait_for()
        page.get_by_text("Đã lưu trên thiết bị").first.wait_for(state="hidden")
        page.goto("https://pc.test.ts.net/#lich-dang")
        page.reload()
        panel.get_by_text("1 lịch tạm dừng",exact=False).wait_for()
        assert not page.get_by_text("Duyệt lịch",exact=True).count()
        page.get_by_title("Thông báo").tap()
        tap("Cảnh báo kinh doanh →")
        center=page.get_by_role("region",name="Cảnh báo kinh doanh")
        center.get_by_text("Nguồn hàng (1)",exact=True).tap()
        assert "hết hàng" in center.inner_text()
        for width in (320,360,430):
            page.set_viewport_size({"width":width,"height":795})
            assert page.evaluate("document.documentElement.scrollWidth")<=width
        center.locator(".desk-task").filter(has_text="SH-12-34").tap()
        assert panel.get_by_label("Sản phẩm trong lịch").input_value()=="SH-12-34"
        page.get_by_title("Đổi giao diện").tap()
        for width in (320,360,430):
            page.set_viewport_size({"width":width,"height":795})
            assert page.evaluate("document.documentElement.scrollWidth")<=width
        check_source(149000,"InStock","2099-12-01")
        panel.get_by_text("khác giá kho",exact=False).wait_for()
        check_source(150000,"InStock","2099-12-01")
        page.get_by_text("Chờ duyệt",exact=True).first.wait_for()
        tap("Duyệt lịch")
        panel.get_by_text("1 lịch chưa chạy trên mọi kênh · 1 đã duyệt").wait_for()
        page.goto("https://pc.test.ts.net/#canh-bao")
        center.get_by_text("Lịch đăng (1)",exact=True).tap()
        center.locator(".desk-task").first.tap()
        page.locator("#focus-post").get_by_text("Đã lên lịch",exact=True).wait_for()
        page.unroute_all(behavior="wait")
        browser.close()
        print("SHOPEE API MOCK PASS")
    finally:
        proc.terminate()
        proc.wait()
