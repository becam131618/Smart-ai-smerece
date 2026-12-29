# Điều kiện chặn phát hành 01D.4

Không chuyển production. Các mức dưới đây phân loại tác động nếu mở đường lab ra môi trường thật.

- P0. Đối chiếu issuer và phiên bản liên kết hai DB trước nhận lưu lượng. Kiểm chứng xoay khóa, từ chối token cũ sau phục hồi, sai lệch mốc backup, thu hồi từ xa khi mạng lỗi. Ngừng cho phép mật khẩu cũ của tài khoản đã chuyển. Kiểm tra hai đầu và người duyệt liên kết. Kiểm tra quyền với JSONB lồng sâu, cache và từng vai trò. Chưa xác nhận đủ điều kiện.
- P1. Thiết lập lại yếu tố quản trị và cưỡng chế AAL2, thay đổi mật khẩu có tái xác thực, kiểm thử callback và recovery theo từng vai trò, lỗi refresh và proxy TLS thật, rate limit theo nguồn, kiểm tra chéo hai phiên trên mobile. Xác minh CVE toàn bộ hạ tầng. Đưa lab có kiểm tra digest vào CI sau kiểm tra tài nguyên runner.
- P2. Đo tải và điều chỉnh ngưỡng trước pilot, mô tả trình duyệt khi có dữ liệu đáng tin, xác nhận A01 và thiết bị vật lý trước nghiệm thu trải nghiệm tương ứng.

GoTrue và Mailpit chỉ bind loopback. Không tin Host để tắt Secure. Proxy ngoài phải chặn truy cập trực tiếp, kiểm soát Origin, TLS, cache riêng và không ghi cookie, fragment hoặc mã xác minh.
