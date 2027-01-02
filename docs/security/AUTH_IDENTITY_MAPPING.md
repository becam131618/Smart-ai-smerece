# Bảo toàn định danh

## 01D.4 · Cập nhật thử nghiệm

Trigger ghi tên database role, thời gian, account_id, subject, loại sự kiện và chặn sửa cặp ID trực tiếp. Không mở cấp liên kết qua web. Lab ghép cặp sau đăng nhập hai phía bằng fixture. Vai trò DB không thay cho danh tính cá nhân duyệt. Issuer được giới hạn bằng endpoint cố định, chưa có khóa issuer theo từng hàng. Cần duyệt độc lập trước tái liên kết.

016 thêm auth_links. subject là UUID GoTrue duy nhất. account_id duy nhất tham chiếu accounts.id. FK ghép của sessions kiểm tra cả cặp. Phiên cũ có subject NULL. RLS bật, không có policy cho web trực tiếp. Script thử chỉ ghép hai UUID đã nhận từ hai hệ thống sau xác minh. Không tự ghép email, metadata, vai trò hay membership.

Quản trị viên thử phải xác nhận hai đầu độc lập trước khi liên kết. Kiểm tra tài khoản đang bật, không phải Platform Owner và có membership hợp lệ khi phát hành phiên. Không cấp tài khoản mới từ đăng ký GoTrue. Cập nhật hoặc xóa ánh xạ làm mất phiên đã liên kết. Khi gỡ thu hồi cần xác minh lại và đăng nhập mới. Chưa có giao diện duyệt liên kết, audit chuyên biệt hay quy trình tự phục vụ. Trước triển khai cần ràng buộc issuer, tái xác thực và lưu bằng chứng người duyệt.
