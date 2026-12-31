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
