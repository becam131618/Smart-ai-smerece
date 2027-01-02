# Đặc tả giao diện chính thức · AI Business Studio

Áp dụng [PRD 1.0 Baseline](PRD.md) cho cả ba cổng. Phong cách SaaS hiện đại, chuyên nghiệp. Văn phòng đặt công việc và kết quả ở trung tâm. Trò chuyện là một phương thức tương tác trong quy trình.

## Hệ thống hiển thị

**Dark Mode mặc định**, Light Mode tùy chọn. Ưu tiên lựa chọn đã lưu của người dùng sau lần đầu. Chế độ sáng giữ nguyên cấu trúc, thứ tự, ý nghĩa trạng thái và độ dễ đọc. Chưa có bảng mã màu sáng riêng được phê duyệt.

| Vai trò | Mã màu chuẩn |
|---|---|
| Background | `#0B1120` |
| Sidebar | `#111B2E` |
| Card | `#17243A` |
| Primary | `#2563EB` |
| Accent | `#38BDF8` |
| Success | `#22C55E` |
| Warning | `#F59E0B` |
| Error | `#EF4444` |
| Text | `#F8FAFC` |

Font **Be Vietnam Pro hoặc Inter**. Icon **Lucide**. Bo góc **8–12px**. Toàn bộ nhãn, thông báo, lỗi và hướng dẫn bằng tiếng Việt. Trạng thái dùng chữ kèm biểu tượng hoặc màu. Dùng màu Primary cho mục đang chọn và hành động chính. Không dùng màu làm dấu hiệu duy nhất.

## Menu /office và ánh xạ chức năng

Giữ đúng bốn nhóm và 15 mục theo thứ tự dưới đây. Mã trong cột cuối là khóa `m` hiện tại hoặc thành phần cần nối khi triển khai. Giữ lối vào chức năng cũ, ngữ cảnh nhiệm vụ và dữ liệu khi đổi tên hay gộp mục.

| Nhóm | Mục | Nguồn hiện tại và cách bố trí |
|---|---|---|
| VĂN PHÒNG | Tổng quan | `home`, bố cục bên dưới |
| VĂN PHÒNG | Giám đốc AI | `director`, giao việc, điều phối và duyệt |
| VĂN PHÒNG | Nhân viên AI | `staff`, đội ngũ và chuyên môn |
| VĂN PHÒNG | Công việc | Mục mới dùng lại danh sách nhiệm vụ và hàng chờ từ Tổng quan, Giám đốc |
| KINH DOANH | Thị trường | `market`, nghiên cứu thị trường |
| KINH DOANH | Nguồn hàng | `source`, tìm và đối chiếu nguồn |
| KINH DOANH | Sản phẩm | `analysis`, phân tích và lựa chọn |
| KINH DOANH | Marketing | `strategy` và `campaign` thành hai mục con chiến lược và chiến dịch |
| KINH DOANH | Xưởng nội dung | `content`, bản thảo, thư viện và duyệt |
| KINH DOANH | Lịch đăng bài | `calendar`, lịch và kết quả |
| KINH DOANH | Bán hàng | `sales` và `customers`, tư vấn và quản lý khách hàng |
| DỊCH VỤ | Thiết kế website | `website`, bảo toàn phiếu cũ khi tách luồng dịch vụ |
| QUẢN LÝ | Tài chính | `finance`, dự toán và sổ thực tế |
| QUẢN LÝ | Tích hợp | `tools`, kết nối và kiểm tra |
| QUẢN LÝ | Cài đặt | `settings`, tài khoản, gói thuê và hạn mức |

## Wireframe tổng quan bắt buộc

Sơ đồ thể hiện thứ tự đọc và quan hệ giữa các khối. Tham chiếu chính là A01 trong [danh mục do chủ dự án cung cấp](design-reference/README.md). Tệp gốc chưa có trong checkout. Không tự thay mẫu. Các hình còn lại chỉ hỗ trợ diễn giải thành phần, không đổi màu, ngôn ngữ hay thêm tính năng. Thanh chia sẻ và ô gửi tin của ứng dụng chụp ảnh nằm ngoài thiết kế.

### Desktop · 1440px

Sidebar trái **240–260px** khi mở, có thể thu gọn. Header ở trên, nội dung chính ở giữa vùng còn lại.

```text
+--------------------+----------------------------------------------+
| AI BUSINESS STUDIO | Header · Tổng quan văn phòng                  |
| Văn phòng kinh     +----------------------+-----------------------+
| doanh AI           | 1 Doanh thu          | 2 Lợi nhuận           |
|                    +----------------------+-----------------------+
| VĂN PHÒNG          | 3 Đang xử lý         | 4 Chờ duyệt           |
|   Tổng quan        +----------------------+-----------------------+
|   ...              | 5 Giám đốc AI · trạng thái                   |
| KINH DOANH         |   [Mục tiêu cần thực hiện                  ] |
|   ...              |   [             Giao nhiệm vụ              ] |
| DỊCH VỤ            +----------------------------------------------+
|   ...              | 6 Đội ngũ nhân viên AI                       |
| QUẢN LÝ            |   Thị trường   | Nguồn hàng                 |
|   ...              |   Phân tích    | Marketing                   |
|                    |   Nội dung     | Bán hàng                    |
|                    +----------------------------------------------+
|                    | 7 Tiến độ công việc                          |
|                    | 8 Hoạt động gần đây                          |
|                    | 9 Hạn mức tài nguyên                         |
+--------------------+----------------------------------------------+
```

### Mobile · 360px và 390px, chuyển tiếp ở 768px

```text
[Menu] Tổng quan văn phòng
[1 Doanh thu ] [2 Lợi nhuận]
[3 Đang xử lý] [4 Chờ duyệt]
[5 Giám đốc AI · trạng thái]
[  Mục tiêu                ]
[  Giao nhiệm vụ           ]
[6 Đội ngũ nhân viên AI    ]
[  Thẻ nhân viên theo hàng ]
[7 Tiến độ công việc       ]
[8 Hoạt động gần đây       ]
[9 Hạn mức tài nguyên      ]
[Điều hướng nhanh phía dưới]
```

Menu thu gọn mở được đủ bốn nhóm. Giữ thanh điều hướng dưới trên điện thoại, có khoảng trống cuối trang tránh che hành động. Ở 768px thu gọn sidebar khi thiếu chỗ. Cho phép xuống dòng hoặc xếp thẻ một cột theo thứ tự khi cần. Không tràn ngang, thao tác được bằng cảm ứng, không phụ thuộc rê chuột.

## Dữ liệu của chín khối

1. **Doanh thu** ghi rõ nguồn, kỳ, văn phòng và đơn vị tiền, đối chiếu [sổ thực tế](DATABASE.md).
2. **Lợi nhuận** dùng cùng kỳ, đơn vị và văn phòng với doanh thu. Tách dự báo, đơn dự kiến, hoa hồng chờ xác nhận khỏi số đã ghi nhận.
3. **Nhiệm vụ đang xử lý** dẫn đến danh sách đang chạy, tách riêng tạm dừng và hoàn thành.
4. **Công việc chờ duyệt** dẫn đến danh sách chờ quyết định khớp với số hiển thị.
5. **Khung giao nhiệm vụ cho Giám đốc AI** gồm trạng thái, ô nhập mục tiêu và nút giao theo quyền. Hiển thị kết quả hoặc lỗi, tránh gửi trùng.
6. **Đội ngũ nhân viên AI** hiển thị vai trò và trạng thái có căn cứ. Không mặc định mọi nhân viên sẵn sàng.
7. **Tiến độ công việc** thể hiện bước hiện tại, phần đã hoàn thành và việc còn chờ.
8. **Hoạt động gần đây** theo thời gian, chỉ gồm sự kiện được phép xem trong văn phòng.
9. **Hạn mức tài nguyên** hiển thị mức dùng và giới hạn. Tách chưa đo, chưa đặt giới hạn và đã hết hạn mức.

Không gán số 0 cho dữ liệu chưa có. Ghi rõ trạng thái đang tải, chưa có dữ liệu, lỗi, mô phỏng hoặc chưa kết nối. Không cho thao tác chưa hoạt động. Dữ liệu trong ảnh chỉ minh họa.

## Hai cổng còn lại

- `/storefront` theo thứ tự đầu trang và đăng nhập → giới thiệu dịch vụ → bảng giá và thuê văn phòng → thông tin hỗ trợ. Tham khảo B08.
- `/owner` theo thứ tự điều hướng và header → chỉ số khách hàng, văn phòng, gói thuê và tài nguyên → chi phí, doanh thu → danh sách quản trị, quyền và công cụ. Tham khảo B07.

Kiểm tra cả ba cổng theo [tiêu chí nghiệm thu](ACCEPTANCE_CRITERIA.md).
