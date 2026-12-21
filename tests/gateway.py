"""Bản web HTTPS mô phỏng ghép nối qua dịch vụ Node thật với Shopee giả lập."""
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

origin = "https://web.example.org"
gateway = "https://api.example.org"
token = secrets.token_urlsafe(32)
img = "https://down-vn.img.susercontent.com/file/test"
item = {"productName":"Tai nghe xanh","shopId":12,"itemId":34,"priceMin":"155000",
        "commissionRate":"0.12","productLink":"https://shopee.vn/product/12/34","imageUrl":img}
calls = []
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    hook = Path(folder)/"mock.mjs"
    hook.write_text("globalThis.fetch=async()=>Response.json("+json.dumps({"data":{"productOfferV2":{"nodes":[item]}}})+");")
    proc = subprocess.Popen(["node","--import",hook.as_uri(),"server/gateway.mjs"],
        stdout=subprocess.PIPE,text=True,env=dict(os.environ,APP_ORIGIN=origin,PAIR_TOKEN=token,
        SHOPEE_APP_ID="123",SHOPEE_APP_SECRET=secrets.token_urlsafe(32)))
    try:
        assert "4318" in proc.stdout.readline()
        b=pw.chromium.launch(executable_path=shutil.which("chromium"))
        p=b.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True,service_workers="block")
        p.set_default_timeout(6000)
        def respond(route):
            req=route.request
            path=urlsplit(req.url).path
            if req.url.startswith(origin+"/"):
                return route.fulfill(response=route.fetch(url="http://localhost:4173"+path))
            if req.url==img:
                return route.fulfill(path="public/icon-192.png")
            assert req.url==gateway+"/api/shopee/offers"
            if req.method=="POST":
                calls.append(req.post_data_json)
                assert req.headers.get("authorization")=="Bearer "+token
            route.fulfill(response=route.fetch(url="http://127.0.0.1:4318"+path,headers=req.headers))
        p.route("https://*/**",respond)
        p.goto(origin+"/#shopee-affiliate")
        def tap(text):
            p.get_by_text(text,exact=True).first.tap()
        tap("Kết nối máy chủ HTTPS riêng")
        field=p.get_by_label("Địa chỉ máy chủ HTTPS")
        field.fill("http://api.example.org")
        pair=p.get_by_label("Mã ghép nối máy chủ")
        assert pair.count()==0
        field.fill(gateway)
        pair.fill(token)
        field.fill("https://other.example.org")
        assert pair.input_value()==""
        field.fill(gateway)
        pair.fill(token)
        tap("Dùng máy chủ trong phiên này")
        assert not calls
        tap("Kiểm tra quyền đọc Shopee")
        p.locator(".shopee-panel section").get_by_text("Đã đọc API Shopee",exact=False).wait_for()
        p.get_by_role("group",name="Nguồn tìm hàng").get_by_text("Shopee",exact=True).tap()
        p.get_by_label("Yêu cầu tìm hàng").fill("tai nghe dưới 200k hoa hồng từ 10%")
        tap("Tìm hàng")
        p.locator(".offer").first.wait_for()
        assert calls==[{"check":True},{"keyword":"tai nghe"}]
        assert token not in p.evaluate("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)")
        assert token not in p.content()
        tap("Ngắt máy chủ Shopee")
        tap("Kết nối máy chủ HTTPS riêng")
        assert pair.input_value()==""
        p.get_by_title("Đổi giao diện").tap()
        for width in (320,360,430):
            p.set_viewport_size({"width":width,"height":780})
            assert p.evaluate("document.documentElement.scrollWidth")<=width
        pair.fill(token)
        tap("Dùng máy chủ trong phiên này")
        p.reload()
        tap("Kết nối máy chủ HTTPS riêng")
        assert field.input_value()=="" and pair.count()==0 and len(calls)==2
        b.close()
    finally:
        proc.terminate()
        proc.wait()
