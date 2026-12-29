# Ma trận quyền 01D.1

## Ma trận hiệu lực 015 trên môi trường thử

|Hành động|Platform Owner|Workspace Owner|Manager|Member|Viewer|
|---|---|---|---|---|---|
|Khóa tài khoản thường, khóa văn phòng, đổi quota, audit hệ thống|Có|Không|Không|Không|Không|
|Quản lý thành viên, cấp bổ sung, audit văn phòng|Không|Có|Không|Không|Không|
|Xem nhiệm vụ|Không|Trong VP|Trong VP|Việc được giao|Trong VP|
|Tạo, giao, điều phối, sửa, duyệt, dừng, tiếp tục|Không|Có|Có|Không|Không|
|Gửi kết quả việc được giao|Không|Qua điều phối|Qua điều phối|Có|Không|
|Tài chính tổng quan, chi tiết|Không|Có|Cấp riêng|Cấp riêng|Cấp riêng|
|Ghi thu chi, hủy, công nợ|Không|Có|Cấp riêng|Không|Không|
|Dùng công cụ|Không|Có|Cấp riêng|Không|Không|

VP là văn phòng đang hoạt động. [Chi tiết và quyền chưa triển khai](PERMISSION_MODEL.md). Phần dưới mô tả mốc 01D.1, không dùng để cấp quyền sau 015.

## Hiện hành đã đối chiếu SQL và Server Actions

Quản trị chủ sở hữu là accounts.role = owner, office_id NULL. Không có role quản trị khác ở UI. postgres là quyền hạ tầng, không phải vai trò sản phẩm. Dấu — nghĩa là không có quyền qua công cụ web hiện tại.

|Hành động|owner nền tảng|manager|viewer|
|---|---|---|---|
|Đọc danh sách văn phòng, tài khoản|Mọi văn phòng và bốn trường tài khoản|Văn phòng mình và chính mình|Như manager|
|Đọc hồ sơ nhiệm vụ và tài chính|—|Cùng văn phòng|Cùng văn phòng|
|Tạo nhiệm vụ, sửa phiếu, giao phòng|—|Có, theo hạn mức và bước|—|
|Duyệt, trả lại, tạm dừng, tiếp tục|—|Có, theo trạng thái và phiên bản|—|
|Xóa dữ liệu nghiệp vụ|—|—|—|
|Ghi và hủy bút toán|—|Có, theo điều kiện sổ|—|
|Kiểm tra công cụ, tìm nguồn, yêu cầu gợi ý|—|Có|—|
|Đổi khóa tích hợp, tạo admin, quản lý thành viên, đổi quyền, khóa riêng tài khoản|—|—|—|
|Đổi hạn mức, khóa/mở văn phòng, xem audit toàn hệ thống|Có|—|—|
|Đăng xuất phiên mình|Có|Có|Có|

Đăng ký công khai tạo manager trong văn phòng mới. CLI owner.mjs dùng quyền quản trị và email mới. Không có hành động web cấp owner. Cấu hình công cụ qua môi trường quản trị. Người xem hiện có thể đọc sổ trong văn phòng, cần xác nhận phạm vi dữ liệu tài chính trước khi thay đổi.

## Mục tiêu cần duyệt, chưa cấp

|Đích|Ánh xạ hiện tại|Phạm vi đề xuất|
|---|---|---|
|Platform Owner|owner, phải kiểm chứng quản trị riêng|Quản trị nền tảng, gói, hạn mức, trạng thái văn phòng và audit. Không tự đọc hồ sơ khách hàng|
|Workspace Owner|Chưa có, không suy ra từ manager đăng ký|Quản lý thành viên và công cụ văn phòng, giao, duyệt, tạm dừng, tiếp tục và tài chính theo quyền. Không nâng hạn mức nền tảng|
|Manager|manager theo văn phòng hiện tại|Đọc, tạo, sửa, phân công và duyệt theo phạm vi. Tài chính và công cụ theo cấp phép|
|Member|Chưa có|Đọc, thực hiện và cập nhật việc được giao, gửi duyệt|
|Viewer|viewer|Chỉ đọc phần được cấp|

Mặc định từ chối xóa, thay đổi quyền, truy cập tài chính và quyền đặc biệt ngoài phạm vi được cấp. Không đổi enum, không di chuyển tài khoản. Chốt chi tiết từng quyền và điều kiện duyệt trước khi triển khai.
