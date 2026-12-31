# Năng lực theo nhiệm vụ

Nguồn duy nhất cho ID, tên và đầu ra là profile/briefs trong studio/lib/operations.ts và staff trong catalog.ts. capability trong capabilities.ts gắn đầu vào, điều kiện kiểm duyệt, công cụ và trạng thái theo loại công việc. ID là chỉ số hiện có. Đây là phân công soạn tài liệu thủ công, chưa chứng minh chuyên môn tự động của nhân viên.

| ID và chuyên môn | Kinh doanh | Website |
|---|---|---|
| 0 Giám đốc điều hành | Điều phối chung | Tiếp nhận, phương án triển khai |
| 1 Nghiên cứu thị trường | Nhu cầu, nguồn chứng cứ | — |
| 2 Quản lý sản phẩm | Nguồn, phân tích, kiểm tra vốn hoặc hoa hồng | Đề cương lập trình và bảo trì |
| 3 Sản xuất nội dung | Bản nháp | Đề cương UI/UX |
| 4 Marketing | Chiến lược, lịch | — |
| 5 Bán hàng và chăm sóc khách hàng | Tư vấn, bán hoặc Affiliate | Checklist bàn giao |
| 6 Phân tích kinh doanh | Báo cáo | Đặc tả và ca kiểm thử |

- A chưa có công cụ triển khai web/công bố thật. B soạn thủ công cho 16 loại việc. C điều phối, kiểm tra chuỗi và giới hạn theo quy tắc. D fixture thử đường bàn giao. E Ollama có suy luận thật ở lớp đề xuất, không gán năng lực đó cho toàn bộ nhân viên. F lưu DB, duyệt và chuyển giao thật trong Studio, không tự thao tác bên ngoài.
- Mỗi bước đọc mục tiêu hoặc đầu vào được duyệt, ghi bản nháp v1 bằng internal, yêu cầu tools.use và quyền quản lý theo 020–022. Tối đa ba lượt thực hiện bước. Chỉ người được phép duyệt đúng phiên bản mới mở bước sau. Không cấp quyền tài chính, đăng công khai hoặc trả tiền.
- Phân công website hiện là kiêm nhiệm, không phải kỹ sư được kiểm chứng. Trước khi tự động hóa phải kiểm tra kỹ năng chuyên môn, input, tiêu chí nghiệm thu và mã thực thi thích hợp.

## 02C.2 · Phạm vi thực thi

Nhân viên 1 tổng hợp giá khai báo. Nhân viên 2 lập danh sách nguồn và phân tích kịch bản sản phẩm. Nhân viên 4 soạn chiến lược và lịch. Nhân viên 3 soạn bài, kịch bản, mô tả ảnh, có tùy chọn thử một câu mở đầu bằng Qwen. Nhân viên 5 soạn tư vấn. Nhân viên 6 tổng hợp dự báo và số câu hỏi. Tuyến website dùng lại nhân viên 0, 6, 3, 2, 6 theo thứ tự tiếp nhận, đặc tả, giao diện, kế hoạch lập trình, tiêu chí kiểm thử. Ba bước cuối website vẫn thủ công. Xem [danh mục](TOOL_REGISTRY.md) để phân biệt mẫu xác định và phần sinh bằng mô hình.

## 02D · Mức tự động hóa

Các nhân viên được phân công theo danh mục cũ có thể chạy công cụ xác định cho 8 bước kinh doanh và 5 bước chuẩn bị website theo [danh sách cho phép](TOOL_REGISTRY.md). Tự chạy nội bộ ở mức 2, chuyển kết quả đã được con người duyệt ở mức 3. Không có quyền đăng, gửi, thu chi hoặc triển khai. Trạng thái worker phản ánh tín hiệu tiến trình dùng chung ở lần tải trang gần nhất, không phải sự hiện diện của từng nhân viên.
