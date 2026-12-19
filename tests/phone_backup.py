"""Kiểm tra thao tác chạm với bảng chia sẻ giả lập."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    p.set_default_timeout(5000)
    p.add_init_script("""
        navigator.canShare = () => true;
        navigator.share = async ({files}) => {
            window.saved = JSON.parse(await files[0].text());
            window.filename = files[0].name;
        };
    """)
    p.goto("http://localhost:4173")
    p.get_by_text("Bắt đầu trên điện thoại",exact=True).tap()
    assert p.evaluate("document.documentElement.scrollWidth") <= 360
    p.get_by_text("4. Sao lưu trên điện thoại").tap()
    p.get_by_text("Mở bảng chia sẻ để lưu vào Tệp").tap()
    p.wait_for_function("window.saved?.products.length===20")
    assert p.evaluate("window.filename").endswith(".json")
    dialogs = []
    def dismiss(dialog):
        dialogs.append(dialog.message)
        dialog.dismiss()
    p.on("dialog",dismiss)
    p.get_by_label("Nhập sao lưu JSON").set_input_files({
        "name":"empty.json","mimeType":"application/json",
        "buffer":p.evaluate("JSON.stringify({...window.saved,products:[]})").encode()
    })
    p.wait_for_timeout(500)
    assert "20 sản phẩm" in dialogs[0] and "Trong tệp · 0 sản phẩm" in dialogs[0]
    p.get_by_text("20 sản phẩm · 0 khách",exact=False).wait_for()
    print("PHONE BACKUP PASS")
