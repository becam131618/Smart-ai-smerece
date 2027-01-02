# Khôi phục xác thực thử nghiệm

## 01D.4 · Cập nhật thử nghiệm

Trong cụm thử, sau snapshot ghi nhiệm vụ, bút toán 123, đổi trạng thái thành viên và ghi audit. Hoàn tác giao dịch sửa tiêu đề, thu hồi quyền bridge, xóa phiên và so sánh trạng thái mới nhất. Không chép snapshot cũ đè dữ liệu phát sinh. Đây là diễn tập tại chỗ bằng SQL, chưa chứng minh chuyển ngược cả hạ tầng.

1. Chặn đăng nhập mới, dừng web lab. Sao lưu riêng hai DB, thông tin cấp quyền và các thay đổi phát sinh sau snapshot. Cất khóa riêng khỏi bản dump.
2. Khi schema 016 nguyên vẹn, ngắt quyền bridge, thu hồi phiên GoTrue và loại phiên Studio liên quan. Chuyển cấu hình về local có chủ đích rồi yêu cầu đăng nhập lại. Không tự fallback. Mật khẩu đặt lại ở GoTrue không thay đổi mật khẩu Studio. Nếu nghi lộ mật khẩu cũ, khóa tài khoản trước khi mở lại.
3. Khi cần về 015, phục hồi bản trước nâng cấp vào DB khác, cách ly mạng. Đối chiếu từng bản ghi và hòa giải thay đổi mới trước cutover. Loại phiên phục hồi, không cho phép refresh token cũ. Dùng mã nền 22750c8 và kiểm tra lại quyền.
4. Script verify-identity-upgrade kiểm chứng lỗi DDL và phục hồi Studio ở 015. Chưa diễn tập khôi phục đồng bộ DB GoTrue, xoay khóa và xử lý dữ liệu mới trên hệ thống tải thật. Không dùng Git revert đơn lẻ.

## Bổ sung 01D.4

Kịch bản mới giữ nguyên database Studio đã phát sinh dữ liệu sau phục hồi. Dừng web và GoTrue để cô lập, đối chiếu trạng thái đã commit sau giao dịch lỗi, rút EXECUTE của studio_bridge, loại phiên Studio rồi khởi động Next với local. Chromium phải đăng nhập lại, thấy đúng ID, vai trò, hai bút toán tổng 223 đơn vị thử và các nhiệm vụ mới, sau đó ghi thêm nhiệm vụ. GoTrue tiếp tục tắt. Trước bất kỳ lần mở lại lab nào cần hủy phiên còn lại phía GoTrue và thay khóa. Không tái mở mật khẩu cũ cho tài khoản thật đã chuyển.
