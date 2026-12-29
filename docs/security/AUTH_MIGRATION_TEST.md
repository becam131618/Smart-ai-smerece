# Diễn tập 01D.3

## 01D.4 · Cập nhật thử nghiệm

Dùng Node 24, pnpm 11.25.0, PostgreSQL 19, Chromium, Python với pyotp 2.9.0 cục bộ. Build Studio trước, đặt AUTH_BIN và MAIL_BIN theo layout 01D.3 với bản và checksum ở báo cáo 01D.4. Chạy bash scripts/verify-auth.sh. Cổng mẫu thư 58333. Chờ 125 giây để vượt TTL 120 giây. Không dùng khóa hay email thật. Script này tách khỏi CI.

Yêu cầu Node 24, pnpm 11.25.0, PostgreSQL có pgcrypto và CLI, Chromium. Dùng máy thử riêng và cổng trống. Từ gốc chạy cài frozen, build Studio rồi chạy từng script bằng bash.

- scripts/verify-identity-upgrade.sh lấy mã 22750c8 bằng git archive, tạo 015 và fixture. So từng tài khoản kể cả trạng thái, membership, văn phòng, nhiệm vụ, sổ, lịch sử và tổng trước/sau. Gây lỗi do trùng bảng auth_limits trong DB phụ, kiểm 015 và rollback DDL. Nâng cấp hai lần. Phục hồi bản trước nâng cấp sang DB mới, xóa phiên, đăng nhập lại và chạy RLS.
- scripts/verify-backup.sh chạy 016 mới. Bản phục hồi thử có 21 FK, 9 bảng RLS, 4 tài khoản, 3 membership, 3 văn phòng, 3 nhiệm vụ, 13 audit và tổng 100. Không có liên kết nhà cung cấp trong bản dump này.
- scripts/verify-auth.sh dùng AUTH_BIN trỏ tuyệt đối đến usr/local/bin/auth với thư mục usr/local/etc/auth/migrations từ supabase/gotrue:v2.177.0. MAIL_BIN trỏ đến mailpit của axllent/mailpit:v1.27.4. Cả hai chạy native trên Linux từ ảnh Docker. CHROME_PATH trỏ Chromium. LAB_SHOT tùy chọn là đường dẫn tuyệt đối tới ảnh trước nhập liệu. Script tự tạo cụm 54618, DB phụ authlab, role ngắn hạn, GoTrue 59999, SMTP 51025, Mailpit 58025, Next 3211 trên loopback. Tuyệt đối không dùng thông tin thật. Dọn cụm khi kết thúc.
- Đăng ký, xác minh và recovery gọi API GoTrue thật bằng fixture. Chromium chỉ kiểm tra đăng nhập qua giao diện, cookie, thu hồi liên kết và tải lại. Không coi đây là kiểm thử tất cả biểu mẫu. Chạy riêng ngoài CI.

Luồng API kiểm tra mã xác minh và recovery hết hạn bằng cách điều chỉnh hai mốc gửi trong auth.users của bản dựng tạm. Kiểm tra thêm cấp lại mã xác minh, thay đổi email và logout toàn bộ. Không đổi đồng hồ hệ thống. Thử refresh qua REST, chưa cấp cookie refresh trong Next. Chưa đo giới hạn gửi lại của SMTP một cách độc lập.
