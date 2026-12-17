# Smart AI Commerce 0.1

Văn phòng kinh doanh thử nghiệm bằng tiếng Việt. Ứng dụng chạy trong trình duyệt, không cần tài khoản, dịch vụ trả phí hay khóa API.

## Cài và chạy

Dùng Node.js 24 và npm trên Windows, Linux hoặc macOS. Mở terminal tại thư mục chứa package.json.

```sh
npm ci
npm run dev
```

Mở địa chỉ Local mà Vite in ra. Nếu Windows chặn npm.ps1, dùng npm.cmd trong PowerShell hoặc dùng Command Prompt.

### Thử trên điện thoại

Trên máy tính cùng Wi-Fi riêng với điện thoại, trong thư mục dự án đã cài thư viện, chạy

```sh
npm run build
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

Mở địa chỉ Network của Vite trên điện thoại, ví dụ http://192.168.1.20:4173 với IP thực của máy tính. Chỉ cho phép qua tường lửa mạng riêng. Không dùng localhost trên điện thoại. Dừng bằng Ctrl+C. Máy đám mây không nằm trên Wi-Fi của bạn.

## Dùng thử

- Tổng quan hiển thị số liệu từ dữ liệu hiện có. Lần đầu có 20 sản phẩm với giá mẫu, 7 nhân viên và 4 nhiệm vụ mẫu. Biểu tượng trăng đổi giao diện, chuông báo việc chờ và liên kết thiếu.
- Gõ “Viết bài giới thiệu bình giữ nhiệt”, chọn Giao việc, kiểm tra người nhận rồi lưu. Chọn nhiệm vụ để đổi trạng thái, nhập kết quả hoặc xóa. Trong Văn phòng AI, chọn nhân viên để xem lịch sử, đổi tên, quyền mô tả hoặc tạm dừng nhận việc. Việc đang giao cho người tạm dừng cần chuyển người hoặc bật lại trước khi sửa.
- Kho sản phẩm hỗ trợ mã duy nhất, giá nguyên dương, nhóm và liên kết HTTPS tùy chọn. Chọn bút để sửa. Chỉ dùng liên kết đáng tin cậy.
- Bán hàng AI mô phỏng từng câu độc lập. Thử “Tôi muốn mua SP001” hoặc “tai nghe”. Nếu đã lưu URL cho sản phẩm, tư vấn tự đưa liên kết. Nếu chưa, chỉ hiện thông tin mẫu. Không gọi mô hình, không tạo đơn hay gửi tin.
- Cài đặt và kết nối lưu địa chỉ dịch vụ dự kiến. Không đưa bí mật vào URL. Xuất JSON trước khi chuyển máy, đổi cổng hoặc xóa dữ liệu trình duyệt. Nhập bản tin cậy sẽ thay toàn bộ dữ liệu sau xác nhận. File không mã hóa. IndexedDB tách theo thiết bị, trình duyệt và nguồn trang. Dùng một tab để tránh ghi đè. Hội thoại thử chỉ tồn tại khi đang mở phòng.
- Săn sản phẩm, Xưởng nội dung, Marketing, Lịch đăng bài, Khách hàng, Tự động hóa và Báo cáo là các hướng phát triển. Mục Tự động hóa chưa có bộ chạy nền.

## Kiểm tra và triển khai

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Kiểm thử trình duyệt tùy chọn dùng Python 3, chạy pip install playwright và python -m playwright install chromium. Giữ máy chủ preview ở cổng 4173 rồi chạy python tests/mobile.py trong terminal khác. Bài thử dùng hồ sơ trình duyệt tạm.

Có thể phục vụ thư mục dist ở gốc máy chủ tĩnh HTTPS trên Docker, VPS hoặc Cloud. Máy chủ preview chỉ dành cho kiểm thử. Dữ liệu chưa đồng bộ giữa thiết bị.

## Cấu trúc

- src/main.tsx điều hướng, giao diện và trạng thái chung. Office, Products, Settings chứa giao diện nghiệp vụ.
- src/model.ts định nghĩa kiểu, kiểm tra dữ liệu và phân công theo từ khóa. src/seed.ts tạo dữ liệu lần đầu.
- src/services.ts chứa bộ lưu IndexedDB và SalesAdapter. Khi tích hợp dịch vụ từ xa, thêm lớp máy chủ để giữ bí mật, kiểm tra quyền và chuyển giao diện gọi sang bất đồng bộ.

## GitHub Pages

Trang thử nghiệm công khai dùng nhánh gh-pages, thư mục gốc. Chỉ đưa nội dung dist và tệp .nojekyll lên nhánh này. Vite dùng đường dẫn tương đối để tải tài nguyên dưới tên kho. Không đưa tệp sao lưu, cấu hình cá nhân hoặc khóa dịch vụ vào bản phát hành.

Sau khi cập nhật main, chạy npm ci, npm run lint, npm test và npm run build. Kiểm tra bằng npm run preview và bài thử trình duyệt trước khi cập nhật gh-pages. Đẩy main riêng lẻ sẽ không cập nhật trang web. Dữ liệu trên địa chỉ Cloud cũ không tự chuyển sang trang mới.
