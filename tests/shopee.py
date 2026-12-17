"""Nhận diện chia sẻ Shopee bằng nguồn giả lập, không liên hệ sàn."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 360, "height": 780}, is_mobile=True, has_touch=True)
    page.set_default_timeout(6000)
    url = "https://vn.shp.ee/Abc123"
    photo = "https://down-vn.img.susercontent.com/file/vn-11134207-1234"
    calls = []

    def source(route):
        calls.append(route.request.url)
        if route.request.url == photo:
            route.fulfill(path="public/icon-192.png")
        else:
            route.abort()

    page.route(url, source)
    page.route(photo, source)
    page.goto("http://localhost:4173/#shopee/Abc123")
    box = page.get_by_placeholder("Dán tên, giá", exact=False)
    box.wait_for()
    assert box.input_value() == url
    assert page.get_by_text("Minh họa AI", exact=True).count() == 0
    assert page.get_by_text("Nhận diện sản phẩm Shopee", exact=True).is_visible()
    page.reload()
    box.wait_for()
    assert box.input_value() == url
    assert not calls
    submit = page.get_by_text("Nhận diện và điền thông tin", exact=True)
    submit.tap()
    link = page.get_by_text("Mở sản phẩm trên Shopee", exact=True)
    link.wait_for()
    assert link.get_attribute("href") == url
    assert calls == [url], calls
    assert page.locator(".modal img").count() == 0
    assert page.locator(".modal [name=price]").input_value() == ""
    page.get_by_text("Hủy",exact=True).tap()
    box.fill("")
    box.evaluate("""(el,[url,photo])=>{
        const data=new DataTransfer()
        data.setData("text/plain","Tai nghe với giá 100.000đ "+url)
        data.setData("text/html",'<img src="'+photo+'"><script>window.ran=true</script>')
        el.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,bubbles:true,cancelable:true}))
    }""", [url,photo])
    assert box.input_value().endswith(photo)
    assert calls == [url], calls
    submit.tap()
    page.locator(".modal img.thumb").evaluate("img=>img.decode()")
    assert not page.evaluate("!!window.ran")
    assert page.locator(".modal [name=url]").input_value() == url
    assert page.locator(".modal [name=photo]").input_value() == photo
    assert calls == [url,photo]
    assert page.evaluate("document.documentElement.scrollWidth") <= 360
    page.get_by_text("Lưu",exact=True).tap()
    page.get_by_text("Sản phẩm đã có trong kho",exact=True).wait_for()
    assert page.locator(".product-image img").get_attribute("src")==photo
    assert page.get_by_text("Minh họa AI", exact=True).count() == 0
    page.get_by_text("Về danh sách săn hàng",exact=True).tap()
    page.get_by_text("Sản phẩm trong kho",exact=True).wait_for()
    assert page.evaluate("location.hash")==""
    page.evaluate("location.hash='shopee/Abc123'")
    page.get_by_text("Sản phẩm đã có trong kho",exact=True).wait_for()
    assert page.locator(".product-image img").count()==1
    page.evaluate("location.hash='shopee/Next123'")
    box.wait_for()
    assert box.input_value()=="https://vn.shp.ee/Next123"
    assert calls.count(url)==1
    print("SHOPEE PASS")
