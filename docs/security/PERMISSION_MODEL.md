# Quyền theo hành động · 01D.2

Nguồn thực thi gồm [SQL](../../studio/db/015.sql), [danh mục quyền](../../studio/lib/permissions.ts) và Server Actions. Kiểm tra quyền ở mỗi giao dịch. Các nhãn dưới đây là mô tả nghiệp vụ, chỉ sáu mã trong danh mục cấp thêm được lưu vào membership.

|Nhóm|Hành động đã triển khai|Phạm vi và giới hạn|
|---|---|---|
|Nền tảng|Xem danh sách, khóa tài khoản thường, khóa văn phòng, thay hạn mức, xem audit|Chỉ Platform Owner. Không xem task, khách hoặc sổ riêng|
|Văn phòng|Xem văn phòng, xem tên vai trò, quản lý thành viên và quyền|Người dùng xem văn phòng của mình. Chỉ Workspace Owner quản lý thành viên, không tự cấp quyền|
|Nhiệm vụ|Xem, tạo, giao phòng, giao người, sửa, duyệt, tạm dừng, tiếp tục|Chủ và Manager. Member xem việc được giao, cập nhật bằng nộp kết quả. Viewer chỉ đọc. Hủy toàn nhiệm vụ chưa có|
|Tài chính|Tổng quan, chi tiết, ghi, hủy, công nợ|Theo bảng dưới. Chưa có phê duyệt chi phí hoặc xuất báo cáo tài chính riêng|
|Công cụ|Xem danh mục, gọi công cụ|Xem theo văn phòng. Dùng qua chủ hoặc Manager có tools.use. Không có UI cấp khóa hoặc quản trị cấu hình nhà cung cấp|
|Nhật ký|Đọc audit quản trị, xem nhật ký văn phòng|Platform Owner xem audit hệ thống. Workspace Owner xem audit cùng tenant, 20 mục gần nhất trong Cài đặt|

## Cấp thêm

|Mã|Ý nghĩa|Ai có thể được cấp|
|---|---|---|
|finance.summary|Tổng doanh thu và lợi nhuận tháng, không trả dòng sổ|Manager, Member, Viewer|
|finance.read|Chi tiết sổ và tổng quan, gồm thông tin tài chính trong hồ sơ|Manager, Member, Viewer|
|finance.write|Thu chi, dự toán, phương án lợi nhuận, số liệu marketing, đề xuất đơn|Manager có finance.read|
|finance.void|Hủy bút toán theo ràng buộc hiện có|Manager có finance.read|
|finance.debt|Ghi công nợ và thanh toán|Manager có finance.read|
|tools.use|Kiểm tra công cụ, tìm kiếm, gọi mô hình cục bộ|Manager|

Workspace Owner có cả sáu quyền trong văn phòng. Platform Owner không có các quyền này trên dữ liệu khách hàng. Không có quy tắc cộng dồn giữa văn phòng. Cấp đọc sổ cho Member là quyền đọc sổ toàn văn phòng, còn danh sách nhiệm vụ vẫn chỉ gồm việc được giao. Chỉ cấp khi chấp nhận phạm vi đó.

month_totals chỉ trả tổng tháng Việt Nam, bỏ dòng đã hủy, không cộng thanh toán vào doanh thu lần nữa. Thiếu dữ liệu trả NULL. Người không có quyền chỉ thấy trạng thái thiếu quyền, không nhận con số. Không có quyền chi tiết thì visible_tasks loại phiếu tài chính, phương án lợi nhuận, ngân sách quảng cáo, số liệu bài đăng và đơn dự kiến. Giá bán sản phẩm công khai vẫn thuộc dữ liệu nghiệp vụ. Không tự phát hiện số liệu người dùng tự gõ trong văn bản tự do.

Danh mục giao diện giữ các mục chính. Tác vụ phụ chưa được cấp có thể bị chặn khi gửi, kể cả khi tab cũ còn giữ biểu mẫu. Không có cơ chế xóa dữ liệu đã hiện trên màn hình từ xa. Tải lại để nhận trạng thái hiện hành.
