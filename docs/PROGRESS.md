# AI Business Studio

## Nền 01B dựng lại
Tại 2bdf11e không tìm thấy nhánh, PR nhiệm vụ 01 hoặc docs/. Theo lựa chọn của chủ dự án, nhánh studio/01b-foundation thay thế phần nền bị thiếu. Không xác nhận tương đương một đặc tả 01B chưa được cung cấp.

Dùng Node 24 và cụm PostgreSQL riêng mới (đã thử 17 với pgcrypto). Trong studio chạy npm ci. Đặt ADMIN_DATABASE_URL của quản trị viên và DATABASE_URL của studio_app cùng trỏ tới cơ sở dữ liệu này, mật khẩu ngẫu nhiên dài ít nhất 16 ký tự. Chạy npm run migrate hai lần để áp dụng và kiểm tra checksum. npm test dùng quản trị viên trong giao dịch rollback trên cơ sở kiểm thử riêng. Xóa biến quản trị trước khi chạy web. Không đưa URL thật vào Git.

Migration 001 tạo mới, không đụng IndexedDB hay định dạng sao lưu Vite. Chưa nhập dữ liệu Vite sang Studio. Sao lưu bằng pg_dump và thử khôi phục trên cụm riêng trước lần nâng cấp sau, giữ cả vai trò studio_app. Không sửa migration đã chạy.

Đã thử cục bộ 6 kiểm thử PostgreSQL gồm ẩn danh, cách ly văn phòng, quyền, hạn mức, lịch sử, khóa phiên. Vite đạt lint, build, 382 kiểm thử và 12 kiểm thử máy chủ.

## 02 · AI Business Studio

[PR nền 01B](https://github.com/becam131618/Smart-ai-smerece/pull/1) đã qua CI. Nhánh studio/02-business-studio dựa trên studio/01b-foundation. Xem xét nền trước, sau đó kiểm tra lại đích PR 02. Không tự merge. Không thay đổi bản Vite hay triển khai lên GitHub Pages. Máy chủ Next.js và PostgreSQL là bắt buộc cho các chức năng riêng tư.

| Khu vực | Hoạt động | Chưa tích hợp |
| --- | --- | --- |
| /storefront | Giới thiệu, quy trình, so sánh gói dự kiến, hỏi đáp, tạo văn phòng, đăng nhập | Thanh toán, xác minh email, khôi phục mật khẩu |
| /office | 16 mục điều hướng. Lưu nhiệm vụ, hạn mức, lịch sử, tạm dừng, tiếp tục và duyệt thủ công từng bước. Xem công việc chung theo công đoạn | 7 vai trò AI mới là danh sách. Chưa tự tìm hàng, phân tích, chạy AI, đăng bài, tư vấn, tạo website, quản lý CRM hoặc tính doanh thu |
| /owner | 13 mục điều hướng. Thống kê từ CSDL, danh sách tài khoản, mở/khóa cả văn phòng, giới hạn nhiệm vụ, nhật ký thay đổi | Chưa đổi vai trò cá nhân, cấu hình gói, AI, API, script, workflow, chi phí, MFA hay thay đổi chính sách bảo mật |

Tìm kiếm dùng lại hàm normalize đã kiểm thử từ src/model.ts, sao chép riêng để không kéo Vite vào Next. Thông báo lấy từ nhiệm vụ mở hoặc nhật ký khi tải trang, chưa đẩy thời gian thực. Trong Giám đốc AI, nhập mục tiêu, ghi nguồn sản phẩm, tự duyệt sản phẩm, duyệt kế hoạch rồi xác nhận kịch bản tư vấn. Không đưa mật khẩu, khóa dịch vụ hay thông tin nhạy cảm vào ghi chú. Chưa có đồng bộ với Vite.

### Chạy thử với PowerShell trên Windows 11

Dùng Node 24 và PostgreSQL riêng đã cài pgcrypto. Tạo cơ sở dữ liệu trống trước, chưa tạo vai trò studio_app. Hai URL PostgreSQL cùng máy chủ, cổng và tên cơ sở dữ liệu. Dùng định dạng postgresql://tên:mật_khẩu@localhost:5432/studio với ký tự đặc biệt được mã hóa URL. Không lưu mật khẩu vào tệp mã nguồn.

```powershell
git fetch origin
git switch studio/02-business-studio
cd studio
npm ci
$env:ADMIN_DATABASE_URL = Read-Host "URL quản trị cụm riêng"
$env:DATABASE_URL = Read-Host "URL studio_app với mật khẩu mới"
npm run migrate
Remove-Item Env:ADMIN_DATABASE_URL
npm run dev
```

Mở http://localhost:3000/storefront và đăng ký. Nếu cần tạo chủ hệ thống, dùng cửa sổ riêng trong studio với ADMIN_DATABASE_URL, STUDIO_OWNER_EMAIL mới và STUDIO_OWNER_PASSWORD ngẫu nhiên 16–128 ký tự cấp qua môi trường an toàn. Chạy npm run owner rồi đóng cửa sổ. Công cụ không nâng quyền tài khoản có sẵn. Không cấp biến quản trị cho tiến trình web. Dùng HTTPS ngoài localhost. Trước khi mở công khai cần giới hạn đăng nhập và đăng ký, xác thực email, MFA, chính sách lưu dữ liệu, giám sát và kiểm thử phục hồi.

### Kiểm tra lại

- Trong studio chạy npm run lint, npm run typecheck, npm run build. npm test cần ADMIN_DATABASE_URL của cụm kiểm thử đã migrate.
- Kiểm tra trình duyệt tạo tài khoản và ghi dữ liệu nên chỉ dùng cụm tạm. Khởi động bản build bằng npm start -- -H 127.0.0.1 -p 3210 với DATABASE_URL. Trong tiến trình kiểm thử riêng, đặt ADMIN_DATABASE_URL cùng cụm, STUDIO_TEST_DB=isolated và CHROME_PATH tới Chrome rồi chạy npm run test:browser. Đặt STUDIO_SHOTS nếu cần lưu ảnh. Xem .github/workflows/studio.yml.
- Ảnh trong [screenshots](screenshots/) là dữ liệu thử nghiệm cô lập, không phải khách hàng hoặc doanh số thực.

Kết quả cục bộ bản 02 đạt lint, TypeScript strict, build, 6 kiểm thử PostgreSQL. Chromium đi qua 29 mục ở 360 px, thử 3 giao diện ở 360, 390, 768, 1440 px sáng và tối, không thấy tràn ngang hoặc lỗi console. Đã thử tạo tài khoản, tìm kiếm, thu gọn, thông báo, tạm dừng, tiếp tục, duyệt 4 công đoạn, chặn sai vai trò, khóa phiên và đăng xuất. Chưa thử Safari trên iPhone thật. Vite đạt lại lint, typecheck, build và 394 kiểm thử, còn cảnh báo đóng gói từ Vite.
