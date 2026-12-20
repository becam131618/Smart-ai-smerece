"""Báo cáo thử trong trình duyệt cô lập, không gửi dữ liệu thật."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    page=browser.new_page(viewport={"width":360,"height":800},has_touch=True,is_mobile=True,service_workers="block")
    page.set_default_timeout(6000)
    page.route("https://*/**",lambda r:r.abort())
    page.goto("http://localhost:4173/#bao-cao")
    box=page.locator("#campaign-comparison")
    for code,amount in [("FB-01",12000),("TT_02",7000)]:
        for i in range(3):
            page.get_by_text("Ghi đơn",exact=True).tap()
            form=page.locator(".modal")
            form.locator("[name=status]").select_option(label="Hoàn tất")
            for k,v in dict(ref=code+str(i),item="Sản phẩm thử",amount="100000",commission=str(amount),campaignCode=code,cost="2000").items():
                form.locator("[name="+k+"]").fill(v)
            if i!=2 or code!="TT_02":
                form.locator("[name=paid]").check()
            form.get_by_text("Lưu đơn",exact=True).tap()
            form.wait_for(state="hidden")
    box.get_by_text("Còn hoa hồng chưa nhận",exact=False).wait_for()
    assert "cao hơn" not in box.inner_text()
    box.get_by_text("TT_02 · Sản phẩm và đơn hàng",exact=True).tap()
    box.get_by_text("Kiểm tra 3 đơn",exact=True).last.tap()
    box.get_by_text("TT_022 →",exact=True).tap()
    form.locator("[name=paid]").check()
    form.get_by_text("Lưu đơn",exact=True).tap()
    box.get_by_text("FB-01 cao hơn 5.000 ₫ mỗi đơn.",exact=True).wait_for()
    page.reload()
    box.get_by_text("FB-01 cao hơn 5.000 ₫ mỗi đơn.",exact=True).wait_for()
    box.locator("select").first.select_option(label="TT_02")
    assert box.locator("select").last.input_value()=="FB-01"
    page.get_by_text("+ Ghi chi phí chung",exact=True).tap()
    for k,v in dict(label="Quảng cáo thử",amount="12000",campaignCode="FB-01").items():
        form.locator("[name="+k+"]").fill(v)
    form.get_by_text("Lưu khoản chi",exact=True).tap()
    box.get_by_text("FB-01 cao hơn 1.000 ₫ mỗi đơn.",exact=True).wait_for()
    box.get_by_text("B · 100%",exact=True).wait_for()
    for w in [320,360,430]:
        page.set_viewport_size({"width":w,"height":800})
        page.get_by_title("Đổi giao diện").tap()
        assert page.evaluate("document.documentElement.scrollWidth")<=w
        if w==360:box.screenshot(path="/tmp/metrics81.png")
    page.locator("input[type=month]").first.fill("2001-01")
    assert not box.locator("select").count()
    print("CAMPAIGN METRICS PASS")
