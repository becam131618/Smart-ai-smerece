# AI Business Studio

## Nền 01B dựng lại
Tại 2bdf11e không tìm thấy nhánh, PR nhiệm vụ 01 hoặc docs/. Theo lựa chọn của chủ dự án, nhánh studio/01b-foundation thay thế phần nền bị thiếu. Không xác nhận tương đương một đặc tả 01B chưa được cung cấp.

Dùng Node 24 và cụm PostgreSQL riêng mới (đã thử 17 với pgcrypto). Trong studio chạy npm ci. Đặt ADMIN_DATABASE_URL của quản trị viên và DATABASE_URL của studio_app cùng trỏ tới cơ sở dữ liệu này, mật khẩu ngẫu nhiên dài ít nhất 16 ký tự. Chạy npm run migrate hai lần để áp dụng và kiểm tra checksum. npm test dùng quản trị viên trong giao dịch rollback trên cơ sở kiểm thử riêng. Xóa biến quản trị trước khi chạy web. Không đưa URL thật vào Git.

Migration 001 tạo mới, không đụng IndexedDB hay định dạng sao lưu Vite. Chưa nhập dữ liệu Vite sang Studio. Sao lưu bằng pg_dump và thử khôi phục trên cụm riêng trước lần nâng cấp sau, giữ cả vai trò studio_app. Không sửa migration đã chạy.

Đã thử cục bộ 6 kiểm thử PostgreSQL gồm ẩn danh, cách ly văn phòng, quyền, hạn mức, lịch sử, khóa phiên. Vite đạt lint, build, 382 kiểm thử và 12 kiểm thử máy chủ.
