import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 p=b.new_page()
 p.set_default_timeout(10000)
 p.on('pageerror',lambda e:print(e))
 p.goto('http://localhost:4173')
 p.wait_for_selector('h1')
 for w in [1360,768,360]:
  p.set_viewport_size(dict(width=w,height=900))
  assert p.evaluate('document.documentElement.scrollWidth')<=w
 def nav(i):
  p.locator('.mobile').click()
  p.locator('nav button').nth(i).click()
  assert p.evaluate('document.documentElement.scrollWidth')<=360,i
 def click(t):p.get_by_text(t,exact=True).first.click()
 for i in range(12):nav(i)
 nav(0)
 p.get_by_title('Đổi giao diện').click()
 p.locator('.hero input').fill('Viết bài thử')
 p.get_by_title('Giao việc').click()
 assert p.locator('.modal select').first.input_value()=='3'
 click('Lưu nhiệm vụ')
 p.wait_for_timeout(250)
 p.reload()
 p.wait_for_selector('.dark')
 click('Viết bài thử')
 p.locator('textarea').first.fill('Viết mới')
 click('Lưu nhiệm vụ')
 click('Viết mới')
 p.on('dialog',lambda d:d.accept())
 p.get_by_title('Xóa nhiệm vụ').click()
 click('An')
 p.locator('[name=name]').fill('Anh')
 click('Lưu nhân viên')
 nav(3)
 click('Thêm sản phẩm')
 for k,v in zip(['code','name','category','price','url'],['QA01','Kiểm thử','Thử','15000','https://example.org/test']):
  p.locator(f'[name={k}]').fill(v)
 click('Lưu sản phẩm')
 p.locator('select').select_option(label='Thử')
 p.locator('input').fill('qa01')
 assert p.locator('.item').count()==1
 p.get_by_title('Sửa',exact=True).click()
 p.locator('[name=name]').fill('Tên mới')
 click('Lưu sản phẩm')
 nav(7)
 p.locator('input').fill('Tôi cần QA01')
 p.get_by_title('Gửi thử').click()
 assert p.locator('a').get_attribute('href')=='https://example.org/test'
 nav(11)
 with p.expect_download() as f:click('Xuất sao lưu')
 nav(3)
 p.get_by_title('Xóa',exact=True).first.click()
 assert p.locator('.item').count()==20
 nav(11)
 p.locator('[type=file]').set_input_files(f.value.path())
 p.wait_for_timeout(400)
 p.reload()
 nav(3)
 assert p.locator('.item').count()==21
 print('PASS')
