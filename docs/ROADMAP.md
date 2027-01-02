# Lộ trình AI Business Studio

PRD 1.0 Baseline quy định thứ tự dưới đây. [ROADMAP.md ở gốc](../ROADMAP.md) thuộc Smart AI Commerce. Số nhánh, số PR và tiêu đề trong nhật ký cũ dùng để truy vết, không xác nhận nghiệm thu giai đoạn.

| Giai đoạn | Phạm vi đã chốt | Kết quả cần đối chiếu khi nghiệm thu |
|---|---|---|
| 00 | Đồng bộ định hướng | Đối chiếu hiện trạng, ghi quy định và kế hoạch tích hợp |
| 01 | Nền móng ứng dụng | Ba cổng, nền tảng kỹ thuật, quyền truy cập và giao diện đúng mẫu |
| 02 | Giám đốc AI | Điều phối hai phòng, quản lý công việc và kiểm duyệt |
| 03 | Thị trường và nguồn hàng | Từ nhu cầu đến nguồn, phân tích và sản phẩm được chọn |
| 04 | Chiến lược marketing | Dùng sản phẩm đã chọn để lập chiến lược, kênh và ngân sách |
| 05 | Xưởng sản xuất nội dung | Chuyển chiến lược thành nội dung có phiên bản và trạng thái duyệt |
| 06 | Truyền thông tự động | Đăng nội dung đã duyệt và chuyển kết quả cho bán hàng |
| 07 | Nhân viên bán hàng AI | Liên kết tư vấn, khách hàng và đơn với sản phẩm, chiến dịch |
| 08 | Phòng thiết kế website | Quy trình dịch vụ website độc lập với bán hàng |
| 09 | Tài chính và tối ưu | Đối chiếu chi phí, doanh thu, lợi nhuận và hiệu quả thực tế |
| 10 | Thương mại hóa | Dịch vụ thương mại, gói thuê và quyền sử dụng văn phòng |

## Cách tiếp tục

- Chủ dự án đã nghiệm thu 00B trong phạm vi năm file. 00C hoàn thiện [PRD](PRD.md), [giao diện](UI_SPEC.md), [dữ liệu](DATABASE.md), [kiểm kê](LEGACY_INVENTORY.md) và [tiêu chí nghiệm thu](ACCEPTANCE_CRITERIA.md). Dừng chờ nghiệm thu 00C, không tự chuyển sang 01.
- Thực hiện đúng thứ tự và phạm vi được duyệt. Đối chiếu mã có sẵn trước mỗi giai đoạn theo [kế hoạch tích hợp](INTEGRATION_PLAN.md). Ưu tiên tận dụng, sửa chữa, nâng cấp rồi hoàn thiện.
- Tiếp tục trực tiếp trên `studio/09-tools` cho các nhiệm vụ đã duyệt, không tạo nhánh hay PR theo giai đoạn. Kiểm thử và cập nhật [tiến độ](PROGRESS.md) sau mỗi nhiệm vụ theo [AGENTS.md](../AGENTS.md).
