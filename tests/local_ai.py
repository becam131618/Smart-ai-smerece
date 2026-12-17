"""Chạy cùng npm run ai với OLLAMA_MODEL=mock, khi Ollama đã tắt."""
import json
import shutil
from http.server import HTTPServer, BaseHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

class Mock(BaseHTTPRequestHandler):
    def do_POST(self):
        request = json.loads(self.rfile.read(int(self.headers['content-length'])))
        assert self.path == '/api/generate' and request['model'] == 'mock'
        assert 'Tai nghe Bluetooth' in request['prompt']
        assert 'https://' not in request['prompt']
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps({'response':'Đề xuất thử nghiệm'}).encode())

if __name__ == "__main__":
    with HTTPServer(('127.0.0.1',11434), Mock) as server, sync_playwright() as pw:
        Thread(target=server.handle_request,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
        p=browser.new_page()
        p.set_default_timeout(8000)
        p.goto('http://127.0.0.1:4317/')
        p.locator('nav button').nth(4).click()
        p.get_by_text('Tạo bản nháp',exact=True).click()
        p.get_by_text('Biên tập với Ollama',exact=True).click()
        p.get_by_text('Dùng đề xuất',exact=True).click()
        assert p.locator('#preview textarea').input_value()=='Đề xuất thử nghiệm'
        p.get_by_text('Lưu chỉnh sửa',exact=True).click()
        p.get_by_text('Duyệt nội dung',exact=True).wait_for()
        print('AI MOCK PASS')
