# Phiên và giới hạn

## 01D.4 · Cập nhật thử nghiệm

Cookie SDK HttpOnly, Lax, path /, tối đa 600 giây trong lab. Proxy duy nhất quản lý refresh. Thử JWT 120 giây. Phiên Studio giới hạn độc lập 600 giây. my_sessions không trả digest. end_sessions xóa theo account_id của me(). Thu hồi từng phiên chặn Studio nhưng không thu hồi riêng refresh token ở GoTrue. Đăng xuất tất cả thử gọi logout GoTrue nếu có access. Kiểm tra danh tính lỗi chặn giao dịch. Chưa có hàng đợi thử lại khi mất mạng.

Phiên cũ 12 giờ. Lab tối đa 600 giây, hai cookie HttpOnly, SameSite=Lax, Path=/, không Domain. Secure bật trừ cụm thử được đánh dấu isolated với database 127.0.0.1. Không dùng Host để tắt Secure. Phiên lab yêu cầu cả GET /user thành công và subject khớp phiên Studio. Phiên local chỉ nhận subject NULL. Không lưu refresh token trong trình duyệt. Hết hạn cần đăng nhập lại. Đăng xuất xóa phiên Studio và yêu cầu logout local ở GoTrue. Sự cố mạng có thể làm thu hồi từ xa chưa hoàn tất.

Server Actions dùng kiểm tra Origin của Next. Chưa xác minh reverse proxy hay HTTPS thực. Cần cố định origin, loại bỏ header chuyển tiếp không tin cậy và cấm cache dùng chung. Mỗi giao dịch kiểm lại membership, quyền và trạng thái tài khoản. Thu hồi ở GoTrue không tự xóa hàng sessions trong PostgreSQL nghiệp vụ. Cần thu hồi cả hai khi chuyển đổi.

allow_auth giới hạn 10 lần trong cửa sổ 15 phút theo email chuẩn hóa băm trong PostgreSQL cho sign và lifecycle. Không tin header IP. Đây là giới hạn trên Server Actions, không bảo vệ truy cập trực tiếp GoTrue hoặc SQL. Chưa chống phân tán nhiều email, có rủi ro chặn nhầm người dùng, cần giới hạn tổng, proxy tin cậy và giám sát trước production.

## 01D.4 · Mất kết nối

Quyền vào Studio cần đồng thời danh tính được máy chủ GoTrue xác minh và phiên PostgreSQL khớp với subject. Việc refresh không gọi exchange_identity. Diễn tập ngừng GoTrue, thu hồi toàn bộ phiên qua studio_app với studio.end_sessions rồi mở lại GoTrue, thử refresh và truy cập /office bằng cookie cũ. Đây là thu hồi tại DB, không bảo đảm thao tác giao diện vẫn gửi được khi GoTrue ngừng. Việc thu hồi riêng từng refresh token từ xa còn là điều kiện phát hành.
