# AI Business Studio — Văn phòng kinh doanh AI

**PRD 1.0 Baseline** · Đặc tả sản phẩm chính thức. [Tiến độ thực tế](PROGRESS.md) được theo dõi riêng. Thay đổi mục tiêu, chức năng, giao diện, kiến trúc hoặc thứ tự phát triển cần chủ dự án phê duyệt.

## Mục tiêu và người dùng

Văn phòng AI giúp người kinh doanh trên Internet giao mục tiêu, điều hành nhân sự AI, kiểm tra công việc và theo dõi kết quả thực tế. Năm nguồn doanh thu gồm bán hàng trực tuyến, Affiliate, dịch vụ marketing, thiết kế website và cho thuê văn phòng AI.

Ứng dụng web dùng tiếng Việt trên điện thoại và máy tính. Cùng tài khoản và văn phòng phải xem được cùng hồ sơ đã lưu trên các thiết bị theo quyền. Khi phiên bản đã đổi, cảnh báo và yêu cầu xem lại trước khi ghi đè. Phân biệt dữ liệu thực, dự báo và mô phỏng.

| Cổng | Người dùng và phạm vi |
|---|---|
| `/storefront` | Khách truy cập xem website thương mại, dịch vụ, bảng giá, đăng ký, đăng nhập và thuê văn phòng |
| `/office` | Khách hàng làm việc với Giám đốc AI, nhân viên AI, công việc, kinh doanh, thiết kế website và tài chính trong văn phòng của mình |
| `/owner` | Chủ sở hữu quản trị khách hàng, văn phòng, phân quyền, gói thuê, tài nguyên, công cụ, chi phí và doanh thu |

## Điều hành và quyền quyết định

Giám đốc AI là bộ phận điều hành trung tâm của hai phòng độc lập.

1. Tiếp nhận mục tiêu, phân tích yêu cầu, xác định kết quả cần bàn giao và giới hạn chi phí.
2. Lập kế hoạch, phân chia công việc, lựa chọn nhân viên và công cụ phù hợp với quyền và nguồn lực.
3. Theo dõi tiến độ, kiểm tra kết quả, yêu cầu sửa lại và gửi người dùng duyệt khi cần.
4. Chuyển giao dữ liệu đã kiểm tra cho bước kế tiếp, kiểm soát chi phí và báo cáo kết quả, lỗi, phần còn chờ cho người dùng.

| Chế độ | Ai quyết định và thực hiện |
|---|---|
| Thủ công | Người dùng thao tác từng bước và xác nhận kết quả |
| Bán tự động — ưu tiên giai đoạn đầu | AI chuẩn bị kế hoạch và kết quả đề xuất. Người dùng kiểm tra, chỉnh sửa và phê duyệt trước các hành động cần quyền |
| Tự động | Chỉ thực thi trong phạm vi được cấp quyền và giới hạn chi phí. Dừng xin quyết định khi vượt phạm vi hoặc gặp lỗi không xử lý được |

Người dùng có quyền kiểm tra, phê duyệt, tạm dừng, chỉnh sửa và hủy nhiệm vụ theo phân quyền trong mọi chế độ. Khi dừng hoặc hủy, không khởi chạy phần việc tiếp theo. Giữ lịch sử và thông báo rõ hành động bên ngoài đã thực hiện. Ghi nhận chủ thể, thời điểm, chi phí và kết quả của các hành động cần kiểm soát.

## A. Phòng kinh doanh trực tuyến

Hỗ trợ bán hàng trực tiếp và Affiliate. Mỗi đầu ra chuyển tiếp cùng mã nhiệm vụ, nguồn, phiên bản và trạng thái duyệt có liên quan. Giữ khả năng truy ngược tới đầu vào ban đầu.

| Bước bắt buộc | Đầu vào | Đầu ra chuyển tiếp |
|---|---|---|
| 1. Nghiên cứu thị trường | Mục tiêu, đối tượng, giới hạn | Nhu cầu, phân khúc, từ khóa và bằng chứng |
| 2. Tìm nguồn hàng | Kết quả nghiên cứu | Ứng viên kèm nguồn, giá, liên kết, thời điểm và mức xác minh |
| 3. Phân tích và lựa chọn sản phẩm | Ứng viên và chi phí hoặc hoa hồng | Sản phẩm được chọn, rủi ro, lợi nhuận dự kiến và quyết định duyệt |
| 4. Chiến lược marketing | Sản phẩm đã duyệt | Mục tiêu, khách hàng, kênh, thông điệp, ngân sách, chiến dịch |
| 5. Sản xuất nội dung | Chiến lược và thông tin sản phẩm | Bản nội dung theo kênh có phiên bản và liên kết phù hợp |
| 6. Kiểm duyệt | Bản cụ thể | Quyết định duyệt hoặc lý do trả về bước 5 để sửa |
| 7. Đăng bài tiếp thị | Phiên bản đã duyệt, lịch và quyền kênh | Dấu vết bài đăng, trạng thái và nguồn khách hoặc lỗi cần xử lý |
| 8. Tư vấn và bán hàng | Nguồn khách, nhu cầu và danh mục | Lịch sử tư vấn, liên kết đã gửi, đơn hoặc chuyển đổi có căn cứ |
| 9. Đo lường và tối ưu | Kết quả kênh, giao dịch, chi phí, hoa hồng | Hiệu quả, lợi nhuận và đề xuất điều chỉnh cho vòng tiếp theo |

Nhân viên bán hàng AI phân tích nhu cầu khách, tư vấn nhiều sản phẩm và chủ động gửi liên kết mua phù hợp **chỉ khi được cấp quyền**. Tôn trọng yêu cầu ngừng liên hệ. Khi chưa đủ quyền, chỉ chuẩn bị đề xuất để người dùng xem. Không tính lượt gửi liên kết, báo giá hoặc đơn dự kiến thành doanh thu. Tránh ghi nhận trùng giá trị bán hàng và hoa hồng Affiliate.

## B. Phòng thiết kế website

Tiếp nhận yêu cầu → Phân tích dự án → Thiết kế UI/UX → Lập trình → Kiểm thử → Triển khai → Bàn giao và bảo trì.

Từ yêu cầu khách hàng lập phạm vi, tiêu chí bàn giao và dự toán. Chuyển thiết kế đã duyệt cho lập trình, chuyển phiên bản xây dựng cho kiểm thử, chỉ triển khai bản đủ điều kiện và được phép. Bàn giao phiên bản, hướng dẫn và hồ sơ bảo trì. Khi có lỗi, trả về bước liên quan kèm lý do và lưu lịch sử sửa. Có thể mở và hoàn thành dự án website khi văn phòng chưa có sản phẩm bán hàng.

## Đối chiếu

Tuân thủ [giao diện](UI_SPEC.md), [kiến trúc](ARCHITECTURE.md), [dữ liệu](DATABASE.md), [lộ trình](ROADMAP.md) và [tiêu chí nghiệm thu](ACCEPTANCE_CRITERIA.md). Chức năng chưa hoạt động phải được ghi rõ. Không triển khai các công cụ rời rạc làm mất liên kết dữ liệu.
