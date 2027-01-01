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

## 02E · Đối chiếu công cụ theo nhân viên

Kiểm tra trong planner.check.mjs đối chiếu staff, khả năng gọi công cụ, giới hạn và yêu cầu duyệt trên 16 loại việc. Bảng này dùng mã quyền K cho tools.use cùng finance.read trong tuyến kinh doanh và W cho tools.use trong tuyến website. Cả hai cần đúng văn phòng, vai trò quản lý hợp lệ và duyệt của con người. Hồ sơ đến từ người dùng hoặc fixture. Lượt đã chạy ở 02E dùng fixture. Công cụ quy tắc chỉ tạo bản nháp, 2 giây kiểm tra sau xử lý, 8 KiB vào, 12 KiB ra, 3 lần thử. Kết quả phải qua schema, đúng phiên bản và được duyệt trước bàn giao. Không có bằng chứng nhân viên tự chủ.

| ID | Công việc và công cụ | Đầu vào → đầu ra cần kiểm tra | Quyền | Chưa có |
|---|---|---|---|---|
| 0 | intake qua draft.intake, deploy thủ công | Phạm vi, trang → yêu cầu website phải có đối tượng và trang | W | Tự triển khai, điều hành độc lập |
| 1 | market qua draft.market | Nguồn, ngày, danh sách → đếm, khoảng giá, trung bình và thiếu tồn kho | K | Thu thập live và kết luận nhu cầu |
| 2 | source, analysis, code qua draft cùng tên. maintain thủ công | Nhà cung cấp, điều kiện và giá → hồ sơ, so sánh, hòa vốn. Đặc tả → kế hoạch module | K hoặc W theo phòng | Thẩm định nguồn, mua hàng, viết mã và bảo trì thật |
| 3 | content, design qua draft cùng tên. ai.content riêng thủ công trong lab | Thông điệp → bài, kịch bản, mô tả ảnh. Yêu cầu web → tiêu chí giao diện | K hoặc W | Ảnh, video, giao diện đã xây dựng và nội dung AI đủ chất lượng |
| 4 | strategy, calendar qua draft cùng tên | Phân tích đã duyệt → thông điệp và chỉ số. Bài đã duyệt → lịch nháp | K | Chạy chiến dịch, đăng thật |
| 5 | sales qua draft.sales, handoff website thủ công | Bài, sản phẩm → tư vấn có giới hạn cam kết. Website → danh sách bàn giao | K hoặc W | Gửi tin, đơn hàng và bàn giao thật |
| 6 | report, spec, test qua draft cùng tên | Hồ sơ và quan sát → báo cáo tách dự kiến. Đề bài → đặc tả, ca kiểm thử có kỳ vọng | K hoặc W | Đối soát thực thu, chạy kiểm thử website khách |

Bước không có công cụ tự động chỉ cho phép lập tài liệu thủ công. Chi tiết [đầu ra](TOOL_REGISTRY.md) và [điều kiện bàn giao](TASK_HANDOFF.md).

## 03A · Nhân viên 1

Ở bước market, người có quyền yêu cầu đọc giá Open Prices hoặc nhập báo giá, kiểm tra hồ sơ và trình duyệt qua market.review. Bước source của nhân viên 2 nhận tham chiếu sau duyệt. Không giả định điểm bán lẻ là nguồn cung sỉ hoặc sản phẩm có hoa hồng. Không có quyền tự thu thập nền. Xem [cách kiểm tra](../market/DATA_VERIFICATION.md).

### 03B · Nghiên cứu thị trường

Nhân viên 1 có thêm market.report v1 khi được kích hoạt thủ công. Dùng quy tắc để kiểm tra kỳ, số mốc, thang đo, giá tham chiếu và sàng lọc chủ đề. Nguồn dữ liệu và độ phù hợp của ngành hàng cần người đối chiếu. Chưa tự xác minh nhu cầu hay đọc API sàn. Giữ quyền tài chính hiện tại.
