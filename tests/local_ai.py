"""Chạy cùng pnpm run ai với OLLAMA_MODEL=mock, khi Ollama đã tắt."""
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
        if 'Vai trò:' in request['prompt']:
            assert 'trợ lý văn phòng' in request['system']
            assert 'sinh viên' in request['prompt']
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
        Thread(target=server.handle_request, daemon=True).start()
        for local in [True, False]:
            page=browser.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
            page.set_default_timeout(6000)
            page.goto('http://127.0.0.1:4317/' if local else 'http://localhost:4173/')
            def tap(label):
                page.get_by_text(label,exact=True).first.tap()
            tap("Thử chiến dịch SP001")
            tap("Xem quy trình 7 nhân viên")
            tap("Bắt đầu giao việc")
            tap("Giao việc cho trợ lý AI")
            page.get_by_label("Yêu cầu cho bước này").fill("sinh viên")
            answer=page.get_by_label("Đề xuất để xem lại")
            if local:
                tap("Chạy với Ollama")
                page.wait_for_function("document.querySelector('.team-board textarea:not([readonly])').value==='Đề xuất thử nghiệm'")
            else:
                assert page.get_by_text("Chạy với Ollama").count()==0
                answer.fill("Đề xuất thử nghiệm")
            assert page.evaluate('document.documentElement.scrollWidth')<=360
            tap("Lưu kết quả chờ duyệt")
            assert "Đề xuất thử nghiệm" in page.locator(".team-board").inner_text()
            tap("Duyệt và chuyển cho Linh")
            tap("Giao việc cho trợ lý AI")
            assert "Đề xuất thử nghiệm" in page.get_by_label("Nội dung gửi cho AI").input_value()
            page.close()
        print('AI MOCK PASS')
