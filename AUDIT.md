# Kiểm tra Smart AI Commerce 5.0.1

## Dùng trên điện thoại hôm nay

1. Mở [Săn hàng mỗi ngày](https://becam131618.github.io/Smart-ai-smerece/#san-moi) và chọn **Thiết lập**. Nếu chưa có tài khoản tiếp thị, thử nguồn Tiki công khai. Bỏ trống yêu cầu để dò chủ đề hoặc nhập tiêu chí như “tai nghe dưới 200k”. Tiki có thể chặn yêu cầu và không cung cấp hoa hồng.
2. Muốn bán hàng Shopee, dùng [tệp Shopee](SHOPEE.md) hoặc danh mục được nhà cung cấp cho phép. Kiểm tra trang gốc, ảnh, phân loại, giá, thời hạn và tài khoản nhận hoa hồng trước khi duyệt vào kho. Một sản phẩm đang được quan tâm trên Tiki không chứng minh mặt hàng tương ứng trên Shopee bán tốt.
3. Tạo bản nháp từ sản phẩm đã duyệt. Đối chiếu mã và liên kết khi chuyển sang tư vấn. Chỉ ghi nhận khoản đã được sàn xác nhận vào sổ tài chính.
4. Trước khi đổi trình duyệt hoặc chuyển sang biểu tượng trên màn hình chính, xuất bản sao lưu mã hóa và thử đọc lại tệp. Giữ mật khẩu ở nơi riêng.

## Tình trạng 12 phân hệ

| Phân hệ | Dùng được | Giới hạn |
|---|---|---|
| Tổng quan | Tổng hợp việc, lịch và gợi ý từ lần quét trong ngày | Cần thiết lập nguồn để có dữ liệu mới |
| Văn phòng AI | Giao việc cho 7 vai trò, theo dõi kết quả và bàn giao theo mã | Điều phối bằng quy tắc. Trợ lý web cần thao tác tay, Ollama cần máy chủ riêng |
| Săn sản phẩm | Tìm ngoài kho, so sánh các mốc bán, xếp hạng theo điều kiện | Wikipedia phản ánh sự quan tâm. Tín hiệu tăng bán cần dữ liệu qua nhiều mốc |
| Kho sản phẩm | Thêm, sửa, xóa, lọc, lưu ảnh và liên kết theo mã | Ảnh nguồn phụ thuộc máy chủ ảnh. Hàng mẫu có minh họa riêng |
| Xưởng nội dung | Soạn, sửa, duyệt và xuất bộ 7 mục | Hai mục ảnh và video là câu lệnh văn bản |
| Marketing | Nhập liên kết theo mã và quản lý chiến dịch | Phải có liên kết do chương trình tiếp thị cấp. Chưa xác nhận quyền hưởng hoa hồng trực tuyến |
| Lịch đăng bài | Lên lịch từ bản nháp đã duyệt | Mô phỏng, cần tự đăng lên mạng xã hội |
| Bán hàng AI | Thử tư vấn và gợi ý sản phẩm kèm liên kết | Mô phỏng theo quy tắc, chưa nhận hoặc gửi tin thật |
| Khách hàng | Ghi thông tin, theo dõi và hẹn chăm sóc | Nhập tay, chưa đồng bộ hộp thư sàn |
| Tự động hóa | Kiểm tra lịch khi mở ứng dụng, quét nguồn khi mở Tổng quan | Không có tiến trình chạy liên tục khi đóng ứng dụng |
| Báo cáo | Tổng hợp đơn, hoa hồng, chi phí và lãi lỗ theo số liệu đã nhập | Chưa tự đối soát với sàn |
| Cài đặt và kết nối | IndexedDB, sao lưu JSON hoặc mã hóa, chuyển bản chung qua máy chủ riêng | Dữ liệu cục bộ và JSON thường ở dạng rõ. Đồng bộ thủ công thay toàn bộ bản, chưa gộp thay đổi |

Shopee, Lazada, TikTok Shop và Droppii hỗ trợ danh mục qua tệp hoặc URL HTTPS cho phép trình duyệt đọc. URL có thể quét lại mỗi ngày khi mở Tổng quan. Tệp cần thay thủ công. Mở trang đăng nhập sàn chưa cấp quyền đọc dữ liệu cho ứng dụng. API Shopee cần quyền của sàn và cấu hình trên máy chủ riêng. Chưa có kết nối API tương đương cho ba nguồn còn lại.

## Hai lỗi đã sửa

- **Hai thẻ ghi đè nhau.** Trước đây đổi giao diện ở thẻ cũ có thể xóa bản nháp vừa lưu ở thẻ khác. Ứng dụng kiểm tra dữ liệu trong cùng giao dịch ghi IndexedDB. Nếu thấy cảnh báo, xuất bản sao lưu từ thẻ chưa lưu nếu có chỉnh sửa cần giữ, sau đó tải lại và nhập lại riêng phần cần thiết. Khôi phục toàn bộ tệp cũ có thể thay thế dữ liệu mới. Khi có lỗi lưu, ứng dụng chặn thay dữ liệu và gửi bản chung từ thẻ đó.
- **Ưu đãi Shopee đã hết hạn.** Khi có thời điểm kết thúc đã qua, nội dung mới và tư vấn bỏ liên kết tiếp thị, dùng URL gốc khác nếu có. Bản nháp chứa liên kết cũ cần tạo lại. Kiểm tra này dựa vào thời hạn lưu trên thiết bị. Không thể phát hiện ưu đãi bị thu hồi sớm hoặc thiếu hạn. Tệp đã xuất và bài đã đăng bên ngoài không tự cập nhật.

## Phạm vi kiểm tra

Bản 5.0.1 đạt 139 kiểm thử ứng dụng, 9 kiểm thử máy chủ và 31 kịch bản trình duyệt.

- Node 24, TypeScript, ESLint, Vitest, kiểm thử máy chủ và bản dựng Vite. Gói JavaScript chính còn vượt ngưỡng cảnh báo 500 kB trước khi nén truyền tải.
- Chromium với Playwright, gồm màn hình 360 px, sáng và tối, hai thẻ trong cùng trình duyệt, tệp Safari, luồng săn hàng, nội dung, tư vấn, tài chính và đồng bộ. Các dịch vụ bên ngoài dùng dữ liệu thử. Chưa kiểm chứng trên iPhone thật, Windows 11 hay tài khoản tiếp thị thật.
- Bản sao lưu kinh doanh không chứa danh mục nguồn tự quét, mốc theo dõi Shopee và trạng thái đăng ký tiếp thị. Cần thiết lập lại các mục này khi chuyển thiết bị. Xem [hướng dẫn máy chủ riêng](PHONE.md).

## Ưu tiên tiếp theo

1. Cho phép cập nhật ưu đãi mới của cùng sản phẩm trong kho sau khi kiểm tra lại mã, phân loại và giá. Yêu cầu duyệt lại bài có liên kết thay đổi.
2. Kiểm tra từ đầu đến cuối với tệp thật được cấp quyền trên iPhone, gồm đối chiếu ảnh và liên kết của đúng phân loại.
3. Giảm dung lượng tải lần đầu và bổ sung chuyển cấu hình nguồn giữa các thiết bị có chọn lọc.
