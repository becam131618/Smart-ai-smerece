# Xác thực mạnh trong lab

Tài khoản thử độc lập không liên kết tài khoản quản trị thật. GoTrue quản lý factor, challenge, verify và unenroll. PyOTP 2.9.0 đóng vai ứng dụng xác thực trong test. Cấp seed qua stdin. Không lưu mã vào Git. Kiểm tra chuyển AAL1 sang AAL2 và xóa factor. Không suy quyền quản trị từ AAL.

Platform Owner dùng local. Chưa áp đặt MFA cho thao tác quản trị. Trước chuyển đổi phải kiểm tra AAL2 và độ mới của lần xác thực tại máy chủ khi thay đổi tài khoản, quyền quản trị, hạn mức, trạng thái văn phòng và thu hồi phiên đặc quyền. Mất thiết bị cần thẩm tra độc lập, hai người duyệt, nhật ký và thu hồi phiên trước đăng ký lại. Không chấp nhận metadata hoặc email đơn lẻ.
