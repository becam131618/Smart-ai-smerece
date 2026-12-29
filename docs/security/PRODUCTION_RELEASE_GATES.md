# Điều kiện chặn phát hành 01D.4

Không chuyển production. Các mức dưới đây phân loại tác động nếu mở đường lab ra môi trường thật.

- P0. Đối chiếu issuer và phiên bản liên kết hai DB trước nhận lưu lượng. Kiểm chứng xoay khóa, từ chối token cũ sau phục hồi, sai lệch mốc backup, thu hồi từ xa khi mạng lỗi. Ngừng cho phép mật khẩu cũ của tài khoản đã chuyển. Kiểm tra hai đầu và người duyệt liên kết. Kiểm tra quyền với JSONB lồng sâu, cache và từng vai trò. Chưa xác nhận đủ điều kiện.
- P1. Thiết lập lại yếu tố quản trị và cưỡng chế AAL2, thay đổi mật khẩu có tái xác thực, kiểm thử callback và recovery theo từng vai trò, lỗi refresh và proxy TLS thật, rate limit theo nguồn, kiểm tra chéo hai phiên trên mobile. Xác minh CVE toàn bộ hạ tầng. Đưa lab có kiểm tra digest vào CI sau kiểm tra tài nguyên runner.
- P2. Đo tải và điều chỉnh ngưỡng trước pilot, mô tả trình duyệt khi có dữ liệu đáng tin, xác nhận A01 và thiết bị vật lý trước nghiệm thu trải nghiệm tương ứng.

GoTrue và Mailpit chỉ bind loopback. Không tin Host để tắt Secure. Proxy ngoài phải chặn truy cập trực tiếp, kiểm soát Origin, TLS, cache riêng và không ghi cookie, fragment hoặc mã xác minh.

## Sau diễn tập 01D.4

Giữ các điều kiện trên cho production. Lab sử dụng GoTrue 2.200.0 và Mailpit 1.35.1 với thư giả trên loopback. Không dùng cấu hình lab cho khách hàng. Bắt buộc xác minh issuer, chính sách mật khẩu cũ, phê duyệt liên kết, MFA và mất thiết bị, PKCE, đổi mật khẩu có xác thực lại, recovery từng vai trò, thu hồi refresh token, giới hạn phân tán, tải, binary, hệ điều hành, TLS và vận hành backup ngoài máy trước phát hành. Kiểm soát nội dung tự do trước khi cho phép chia sẻ thông tin tài chính qua ghi chú. Chuyển việc đánh giá môi trường sạch, HTTPS thử, thiết bị và đồng bộ sang danh sách nghiệm thu 01E, chưa triển khai.
