# Tiêu chí nghiệm thu · PRD 1.0 Baseline

Đánh giá từng chức năng trong phạm vi được duyệt theo [PRD](PRD.md) và [lộ trình](ROADMAP.md). Ghi kết quả trong [tiến độ](PROGRESS.md) kèm SHA nền, môi trường, đầu vào đã ẩn thông tin nhạy cảm, kết quả mong đợi, kết quả quan sát, bằng chứng, lỗi còn mở và người quyết định.

## Phân biệt trạng thái

| Nhãn | Bằng chứng tối thiểu |
|---|---|
| Có mã nguồn | Đường dẫn và phiên bản, chưa kết luận chạy được |
| Hoạt động mô phỏng | Dữ liệu mẫu hoặc phản hồi giả lập được ghi nhãn, nêu phạm vi thay thế |
| Hoạt động thủ công | Ghi rõ bước con người thực hiện, dữ liệu nhập và cách kiểm tra sau tải lại |
| Tích hợp thực tế | Dữ liệu hoặc biên nhận từ nguồn thật được cấp quyền, thời điểm và đối chiếu định danh, không chỉ ảnh mô phỏng |
| Đã kiểm thử | Ca thử có thể lặp, môi trường, mức mô phỏng, kết quả đạt hoặc lỗi của từng ca |
| Đã nghiệm thu | Chủ dự án xác nhận rõ phiên bản và phạm vi, ghi riêng ngoại lệ còn lại |

Các nhãn có thể đồng thời áp dụng. Build thành công chỉ chứng minh khả năng xây dựng. Kiểm thử mô phỏng đạt không chứng minh dịch vụ thật đã kết nối. Nếu thiếu bằng chứng, ghi chưa xác minh. Không phát sinh giao dịch, đăng bài, gửi tin, ghi doanh thu thật hoặc sử dụng dịch vụ trả phí khi thử nghiệm.

## Điều kiện chung theo phạm vi

- **Giao diện** — Đối chiếu [UI_SPEC](UI_SPEC.md) ở 360, 390, 768, 1440px, cả Dark Mode và Light Mode. Với hồ sơ mới kiểm tra mặc định tối. Chụp các trạng thái, kiểm tra bốn nhóm, 15 mục, chín khối tổng quan, menu thu gọn, thanh dưới và chuyển đổi giao diện. Chiều rộng trang không vượt khung nhìn. Không che nút, không lỗi console nghiêm trọng, dùng được cảm ứng. Mở lại chức năng cũ sau đổi menu, so sánh [kiểm kê](LEGACY_INVENTORY.md). Thử dữ liệu trống, dài, lỗi và dự báo.
- **Bảo mật** — Dùng hai văn phòng và các vai trò owner, manager, viewer, khách chưa đăng nhập. Thử đọc và ghi đúng quyền, truy cập sai cổng, đổi ID sang văn phòng khác, tự nâng quyền, phiên hết hạn và văn phòng bị khóa. Máy chủ phải từ chối thao tác trái quyền, dữ liệu giữ nguyên. Đối chiếu RLS, giới hạn cột và hàm ghi theo [DATABASE](DATABASE.md). Kiểm tra gói frontend, phản hồi, log và Git không lộ API key hoặc thông tin phiên.
- **Nghiệp vụ** — Với mỗi bước, theo dấu đầu vào → kết quả → bước nhận qua cùng nhiệm vụ và phiên bản. Thử duyệt, trả sửa, bản lỗi thời, thiếu dữ liệu, tạm dừng, hủy và thử lại. Không ghi trùng hoặc chuyển dữ liệu chưa duyệt. Kiểm tra nhật ký, quyền công cụ, chi phí dự kiến và thực tế, hành vi khi vượt mức. Không tự thực thi ngoài quyền.
- **Hồi quy** — Chạy kiểm tra tương ứng trong [AGENTS.md](../AGENTS.md). Đối với thay đổi dữ liệu, thêm bằng chứng phục hồi và đối soát. Nhiệm vụ chỉ tài liệu dùng kiểm tra tĩnh, không suy ra trạng thái vận hành ứng dụng.

## Ca nghiệm thu theo giai đoạn

| Giai đoạn | Thao tác và kết quả cần chứng minh | Ca chặn hoặc đối chứng |
|---|---|---|
| 00 | Kiểm tra bộ đặc tả, liên kết, bản đồ mã cũ, wireframe, danh mục và tệp ảnh, SQL 001–014, diff chỉ có tài liệu. Ghi rõ phần thiếu để chủ dự án quyết định | Không tự thay mẫu, sửa ứng dụng, chạy migration hoặc tự công nhận nghiệm thu |
| 01 | Kiểm tra pnpm workspace, App Router, TypeScript strict, Tailwind, shadcn/ui, PostgreSQL và Supabase Auth theo kiến trúc. Mở đúng ba cổng, xác nhận cùng hồ sơ trên PC và điện thoại. Thử lại Vite | Thử sai quyền, hai văn phòng, hai phiên cùng sửa, thay đổi giao diện và phục hồi bản sao |
| 02 | Giao mục tiêu cho từng phòng, kiểm tra kế hoạch, nhân viên, công cụ, hạn, chi phí, duyệt, sửa, bàn giao và báo cáo. Thử ba chế độ, ưu tiên bán tự động | Từ chối quyền hoặc vượt chi phí thì dừng bước liên quan. Tạm dừng và hủy không phát sinh việc mới |
| 03 | Từ nghiên cứu truy ra ứng viên, kiểm tra nguồn, giá, mã, liên kết, thời điểm, lợi nhuận và quyết định chọn cho bán trực tiếp và Affiliate | Thử giới hạn truy cập, hết hàng, đổi giá và trả lại. Ghi kết quả từng nguồn riêng |
| 04 | Từ sản phẩm duyệt tạo chiến lược và chiến dịch khớp đối tượng, thông điệp, kênh, lịch và ngân sách | Đổi nguồn hoặc ngân sách phải phát hiện chênh lệch và giữ chỉnh sửa cần duyệt |
| 05 | Tạo bản theo kênh, kiểm tra sản phẩm, liên kết, phiên bản và người duyệt. Trả sửa rồi duyệt bản mới | Không chuyển bản bị trả hoặc nhầm bản cũ sang lịch |
| 06 | Đối chiếu lịch, quyền kênh, bản đã duyệt, định danh bài và trạng thái từ kênh được phép. Dùng môi trường thử riêng khi kiểm thử | Hủy lịch, hết quyền và thử lại không đăng trùng. Đánh dấu thủ công chưa đủ chứng minh đăng tự động |
| 07 | Tư vấn nhiều sản phẩm theo nhu cầu, chọn đúng liên kết và quyền gửi, theo dấu khách đến kết quả bán hoặc Affiliate | Khách ngừng liên hệ hoặc thiếu quyền phải chặn gửi. Không coi đơn dự kiến là đơn thật |
| 08 | Mở dự án website khi chưa có hàng bán. Theo yêu cầu qua phân tích, UI/UX, lập trình, kiểm thử, triển khai được phép, biên bản bàn giao và bảo trì | Trả thiết kế hoặc lỗi kiểm thử phải chặn triển khai và giữ phiên bản trước |
| 09 | Đối soát doanh thu, chi phí, công nợ, thanh toán, hoa hồng và lợi nhuận với từng nguồn. Đề xuất tối ưu có căn cứ | Thử bút toán hủy, thanh toán vượt dư nợ, dữ liệu trùng và thiếu. Không cộng dự báo vào thực thu |
| 10 | Đối chiếu bảng giá, đăng ký, thuê, quyền sử dụng, hạn mức, chi phí và doanh thu trên cả ba cổng. Kiểm thử thanh toán trong môi trường thử | Thử thất bại, hết hạn và thông báo lặp. Không cấp quyền hoặc ghi nhận tiền hai lần |

Chỉ chuyển giai đoạn theo quyết định của chủ dự án. Lưu bằng chứng riêng cho từng tích hợp và từng môi trường.
