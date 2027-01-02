# Đồng bộ và biên tập từ iPhone bằng laptop Windows 11

Trên nhánh `studio/09-tools`, dùng Node 24 và pnpm 11.25.0. Xem [hướng dẫn cài đặt](docs/PACKAGES.md).

Chế độ thử nghiệm cá nhân. Laptop cần bật, không ngủ và có kết nối với iPhone qua mạng riêng. Đồng bộ không cần Ollama. Nếu chỉ đồng bộ, bỏ qua phần cài Ollama, bước 2 và các lệnh ollama hoặc biến OLLAMA_MODEL. Chạy pnpm.cmd install --frozen-lockfile, pnpm.cmd run build, pnpm.cmd run ai:phone và lệnh Tailscale Serve bên dưới. Khi đã có địa chỉ riêng, chuyển tới mục Đồng bộ dữ liệu. Mô hình có thể viết sai. Kiểm tra trước khi lưu.

## Chuẩn bị một lần

1. Cài [Node.js 24](https://nodejs.org/), [Ollama cho Windows](https://ollama.com/download/windows) và [Tailscale](https://tailscale.com/download) trên laptop. Cài Tailscale từ App Store trên iPhone. Đăng nhập cùng tài khoản cá nhân trên hai thiết bị và bật kết nối. Chỉ dùng mạng riêng có thiết bị tin cậy.
2. Trong Windows, tìm **Edit environment variables for your account**. Tạo biến người dùng `OLLAMA_NO_CLOUD` với giá trị `1`. Thoát hẳn Ollama, đăng xuất Windows rồi đăng nhập lại và mở Ollama. Giữ cổng 11434 ở cấu hình cục bộ mặc định.
3. [Tải mã nguồn ZIP](https://github.com/becam131618/Smart-ai-smerece/archive/refs/heads/studio/09-tools.zip), giải nén. Mở thư mục chứa package.json, nhấp chuột phải → Open in Terminal. Trong PowerShell chạy lần lượt các lệnh dưới đây. Mô hình ví dụ cần tải vài GB, tốc độ phụ thuộc phần cứng.

```powershell
ollama pull qwen2.5:3b
ollama list
pnpm.cmd install --frozen-lockfile
pnpm.cmd run build
```

## Mỗi lần dùng

Trong PowerShell tại thư mục dự án chạy hai dòng sau. Nếu dùng mô hình khác, thay tên bằng đúng tên cục bộ trong danh sách.

```powershell
$env:OLLAMA_MODEL = "qwen2.5:3b"
pnpm.cmd run ai:phone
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

## Đồng bộ dữ liệu

1. Trên iPhone, mở [Cài đặt GitHub Pages](https://becam131618.github.io/Smart-ai-smerece/#dong-bo) bằng trình duyệt đang giữ dữ liệu. Đặt mật khẩu riêng dài ít nhất 12 ký tự. Lưu mật khẩu ở nơi an toàn. Chọn **Tải sao lưu mã hóa** và kiểm tra tệp trong Tệp → Tải về.
2. Mở cùng địa chỉ HTTPS riêng do Tailscale Serve hiển thị trên cả hai thiết bị. Vào Cài đặt và kết nối. Sao lưu dữ liệu đích trước khi thay thế. Nếu hai kho đã có thay đổi riêng, giữ cả hai bản và đối chiếu trước. Không tự gộp.
3. Lần đầu trên iPhone ở địa chỉ riêng, nhập mật khẩu vừa đặt, chọn **Đọc tệp mã hóa**, kiểm tra số liệu rồi chọn **Thay dữ liệu thiết bị này**. GitHub Pages vẫn giữ kho cũ.
4. Tại thiết bị có dữ liệu cần gửi, nhập lại mật khẩu và mã ghép nối do laptop hiển thị. Chọn **Kiểm tra bản chung**, kiểm tra phiên bản và số lượng, rồi **Gửi bản này lên laptop**. Nếu hệ thống báo xung đột, kiểm tra lại và đối chiếu hai kho trước khi gửi tiếp.
5. Trên thiết bị nhận, nhập cùng mật khẩu và mã ghép nối, chọn **Kiểm tra bản chung** rồi **Thay dữ liệu thiết bị này**. Chờ thông báo lưu thành công. Khi làm việc tiếp, dùng địa chỉ riêng và lặp lại bước 4–5 sau mỗi đợt chỉnh sửa. Không sửa đồng thời trong nhiều thẻ. Chỉ chạy một máy chủ.
6. Để khôi phục, trên laptop dùng **Đọc tệp mã hóa** và chọn vault.json (bản mới nhất) hoặc previous.json (bản trước lần ghi gần nhất nếu có) trong thư mục %USERPROFILE%\.smart-ai-commerce. Tệp mã hóa vẫn cần mật khẩu gốc. Thay dữ liệu trên trình duyệt không tự tạo bản dự phòng cho trình duyệt đó.

Máy chủ lưu bản mã hóa của dữ liệu kinh doanh, tối đa gần 12 MB trước mã hóa. Không đồng bộ mốc săn hàng, nguồn tự quét, mã ghép nối và tùy chọn riêng trình duyệt. Không chia sẻ mã ghép nối. Máy chủ và dữ liệu cục bộ cần được bảo vệ bằng tài khoản Windows và khóa màn hình. Mã ghép nối đổi khi khởi động lại máy chủ, mật khẩu giải mã giữ nguyên. Không có tính năng đặt lại mật khẩu.

## Kiểm thử dành cho lập trình viên

Sau khi build trên Linux có Chromium và Playwright, tắt Ollama và máy chủ ứng dụng thử nghiệm rồi chạy `python tests/phone_ai.py`. Kiểm thử dùng phản hồi giả cho Tailscale và Ollama, chạy máy chủ ứng dụng thật trên loopback.
