# Vòng đời tài khoản thử

## 01D.4 · Cập nhật thử nghiệm

Lab dùng mẫu thư bằng máy chủ cục bộ. Liên kết có đích cố định và token_hash trong fragment. MailLink xóa fragment khỏi lịch sử và điền mã. Người dùng xác nhận email và thao tác bằng POST. Đây là luồng mã một lần, chưa phải PKCE. Mailpit chỉ dùng thử. Giao diện Cài đặt hiển thị giờ GMT+7 và cho thu hồi từng phiên Studio hoặc tất cả.

Trong lab, đăng ký bằng địa chỉ giả @example.org. Mở Mailpit loopback 58025, lấy riêng giá trị token trong liên kết vào trường kín trên trang đăng nhập. Server gửi token_hash cùng loại signup hoặc recovery đến GoTrue. Không truyền URL chuyển hướng do người dùng nhập. Sau xác minh vẫn cần liên kết. Gửi lại và yêu cầu khôi phục dùng thông báo chung. Đặt lại dùng phiên recovery để PUT /user rồi yêu cầu đăng xuất toàn bộ. Không ghi mã vào log ứng dụng.

Quy trình nhập tay chỉ dành cho hộp thư cục bộ. Phải thay bằng callback PKCE có đích cố định và chính sách chống lộ mã trước triển khai. Chưa đưa thay đổi email, quản lý thiết bị, đổi mật khẩu có tái xác thực và MFA vào giao diện. Platform Owner tiếp tục dùng cơ chế cũ, bị từ chối trao đổi danh tính trong lab. Đề xuất bắt buộc AAL2, TOTP và xác minh khôi phục quản trị độc lập trước chuyển đổi.
