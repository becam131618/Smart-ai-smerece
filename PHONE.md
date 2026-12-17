# Biên tập từ iPhone bằng laptop Windows 11

Chế độ thử nghiệm cá nhân. Laptop cần bật, không ngủ và có kết nối với iPhone qua mạng riêng. Chỉ văn bản bạn chủ động gửi từ Xưởng nội dung được chuyển đến Ollama. Mô hình có thể viết sai. Kiểm tra trước khi lưu.

## Chuẩn bị một lần

1. Cài [Node.js 24](https://nodejs.org/), [Ollama cho Windows](https://ollama.com/download/windows) và [Tailscale](https://tailscale.com/download) trên laptop. Cài Tailscale từ App Store trên iPhone. Đăng nhập cùng tài khoản cá nhân trên hai thiết bị và bật kết nối. Chỉ dùng mạng riêng có thiết bị tin cậy.
2. Trong Windows, tìm **Edit environment variables for your account**. Tạo biến người dùng `OLLAMA_NO_CLOUD` với giá trị `1`. Thoát hẳn Ollama, đăng xuất Windows rồi đăng nhập lại và mở Ollama. Giữ cổng 11434 ở cấu hình cục bộ mặc định.
3. [Tải mã nguồn ZIP](https://github.com/becam131618/Smart-ai-smerece/archive/refs/heads/main.zip), giải nén. Mở thư mục chứa package.json, nhấp chuột phải → Open in Terminal. Trong PowerShell chạy lần lượt các lệnh dưới đây. Mô hình ví dụ cần tải vài GB, tốc độ phụ thuộc phần cứng.

```powershell
ollama pull qwen2.5:3b
ollama list
npm.cmd ci
npm.cmd run build
```

## Mỗi lần dùng

Trong PowerShell tại thư mục dự án chạy hai dòng sau. Nếu dùng mô hình khác, thay tên bằng đúng tên cục bộ trong danh sách.

```powershell
$env:OLLAMA_MODEL = "qwen2.5:3b"
npm.cmd run ai:phone
```

Giữ cửa sổ này mở. Trong cửa sổ PowerShell thứ hai kiểm tra cấu hình hiện có rồi mở Serve nếu chưa có dịch vụ khác dùng địa chỉ đó.

```powershell
tailscale serve status
tailscale serve http://127.0.0.1:4317
```

Nếu được yêu cầu, đọc hướng dẫn bật HTTPS và MagicDNS của Tailscale. Tên máy và tên mạng có thể xuất hiện trong nhật ký chứng chỉ công khai. Không dùng tên chứa thông tin nhạy cảm. Chỉ dùng Serve trong mạng riêng, tránh Funnel hoặc chuyển tiếp cổng Internet.

1. Trên Safari, mở đúng địa chỉ HTTPS kết thúc bằng .ts.net trong cửa sổ đầu. Nếu địa chỉ Serve khác, dừng và kiểm tra cấu hình.
2. Chọn **Xưởng nội dung → Tạo bản nháp**. Nhập mã ghép nối từ cửa sổ đầu. Không gửi mã cho người khác hoặc nhập trên GitHub Pages.
3. Chạm **Biên tập với Ollama**. Nếu hài lòng, chọn **Dùng đề xuất → Lưu chỉnh sửa**. Chưa có thao tác tự đăng. Nếu lỗi, kiểm tra laptop, tên mô hình và giới hạn 6.000 ký tự không chứa liên kết.
4. Dừng bằng Ctrl+C ở cửa sổ Serve rồi ở cửa sổ ứng dụng. Khởi động lại tạo mã mới. Tải lại trang sẽ xóa mã khỏi bộ nhớ ứng dụng.

## Chuyển dữ liệu

GitHub Pages và địa chỉ riêng có hai kho độc lập. Thử với dữ liệu mẫu trước. Để chuyển, xuất bản sao lưu trong Cài đặt tại địa chỉ cũ rồi nhập trên địa chỉ mới. Sao lưu cả kho đích trước khi nhập vì nhập sẽ thay dữ liệu. Giữ tệp riêng tư. Không có đồng bộ hai chiều.

## Kiểm thử dành cho lập trình viên

Sau khi build trên Linux có Chromium và Playwright, tắt Ollama và máy chủ ứng dụng thử nghiệm rồi chạy `python tests/phone_ai.py`. Kiểm thử dùng phản hồi giả cho Tailscale và Ollama, chạy máy chủ ứng dụng thật trên loopback.
