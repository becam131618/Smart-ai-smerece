# Chạy bản dựng trong lab

Thực hiện [cài đặt sạch](SETUP.md) trước. Dùng Linux và PostgreSQL riêng, không dùng thông tin sản xuất. Bản dựng Next vẫn cần thư mục workspace gốc. Không công khai các cổng thử nghiệm.

## Lab giữ dữ liệu

1. Người vận hành tạo PostgreSQL riêng, chỉ nghe trên loopback. Đặt ADMIN_DATABASE_URL trỏ đến database lab với tài khoản có quyền tạo role và extension pgcrypto. Đặt DATABASE_URL cùng máy, cổng, database, tên đăng nhập studio_app, mật khẩu ngẫu nhiên dài tối thiểu 16 ký tự đã mã hóa đúng dạng URL. Nạp biến từ kho bí mật riêng của tiến trình. Không đặt vào NEXT_PUBLIC_*, không ghi vào shell history hay Git.
2. Trước khi nâng cấp, dừng luồng ghi, sao lưu và kiểm tra khả năng khôi phục ở database khác theo [quy trình](security/BACKUP_RESTORE.md). Kiểm tra 001–018, sau đó áp dụng 019 cho hồ sơ dùng chung. Chạy từ gốc.

```bash
pnpm --dir studio run migrate
pnpm --dir studio run migrate
unset ADMIN_DATABASE_URL STUDIO_TEST_DB STUDIO_LAB_SCOPE AUTH_BRIDGE_URL
export STUDIO_AUTH=local
pnpm --dir studio run start --hostname 127.0.0.1 --port 3210
```

3. Cookie đăng nhập yêu cầu HTTPS. Đặt proxy riêng giới hạn Host, ghi lại các header chuyển tiếp từ nguồn tin cậy, từ chối Origin khác khi ghi, không cache chung và không cho truy cập thẳng upstream. Không dùng STUDIO_TEST_DB để bỏ Secure trên dịch vụ đang vận hành. Tạo văn phòng giả từ /storefront và vào /office. Nếu cần kiểm tra /owner, dùng studio/db/owner.mjs với STUDIO_OWNER_EMAIL, STUDIO_OWNER_PASSWORD và ADMIN_DATABASE_URL trong tiến trình quản trị riêng. Không cấp các biến này cho Next.
4. Trong terminal khác, chạy `pnpm run preview --host 127.0.0.1 --port 4173` để kiểm tra bản Vite. Không kích hoạt gateway ngoài hoặc API trả phí. Sau khi dừng và khởi động lại web với cùng DATABASE_URL, kiểm tra đúng văn phòng, quyền và nhiệm vụ đã ghi.

## Diễn tập HTTPS tự động

Chạy `bash scripts/verify-foundation.sh` ở gốc. Cụm tạm cổng 54620, proxy HTTPS 127.0.0.1 cổng 54443. Script tạo CA một ngày và nạp vào NSS tạm của Chromium cùng kho CA bổ sung của Node. curl kiểm tra với CA đó. Next chỉ nghe Unix socket riêng. Script kiểm tra yêu cầu đi thẳng thiếu xác nhận proxy, Host và forwarded header không hợp lệ, Origin, cookie, hai context và khởi động lại. Không cài CA toàn hệ thống. Không dùng proxy thử nghiệm làm proxy production.

Nếu lỗi, dừng nhận ghi, giữ bản dữ liệu mới nhất, đối chiếu thay đổi, thu hồi phiên và xem [rollback](security/AUTH_ROLLBACK.md). Không hạ schema bằng cách sửa checksum hoặc khôi phục đè dữ liệu mới. Không mở lại bản 018 cho vai trò hạn chế khi chưa có biện pháp tương đương 019. Giữ [điều kiện phát hành](security/PRODUCTION_RELEASE_GATES.md).
