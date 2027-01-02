# 03C · Tìm sản phẩm kinh doanh tại Việt Nam

Áp dụng từ 03C theo hai chỉ thị điều chỉnh của chủ dự án. Giữ phạm vi PRD dòng 40–42 và ROADMAP dòng 10. Không có ràng buộc trong hai tài liệu đó buộc phải dùng dữ liệu nhiều năm, chọn ngành cố định hoặc chỉ nhận hàng tăng trưởng. Các điều kiện phân tích v1 của 03B được lưu để đọc lịch sử.

## Cách sử dụng

- **Giao yêu cầu.** Từ Tổng quan có thể nhập “Tìm mặt hàng độc đáo trong 7 ngày” hoặc “Gợi ý sản phẩm nhu cầu cao để tự bán”. Giám đốc hiển thị kết quả từ bộ lọc của nhân viên nghiên cứu. Lệnh tìm đơn giản chạy tức thời theo quy tắc, không tạo thêm nhiệm vụ trước khi chọn. Từ khóa ngoài các mẫu nhận diện, giới hạn ngân sách và diễn giải ý định phức tạp chưa được giải quyết đầy đủ. Dùng Thị trường để chỉ định tên hoặc nhóm. Kế hoạch nhiều bước và website tiếp tục đi luồng hiện có.
- **Tự khám phá.** Mở Thị trường không cần từ khóa. Chọn phạm vi 7, 30, 90 ngày (mặc định 90), tất cả hình thức, tự bán hoặc Affiliate. Bật tự tìm cho văn phòng nếu muốn nhận danh sách trên Tổng quan. Công tắc chỉ ghi yêu cầu. Khi máy chủ chưa kích hoạt worker cho nguồn đã được duyệt, giao diện báo chờ. Không có dữ liệu thì danh sách trống. Tắt tự tìm sẽ ngừng làm mới và ẩn danh sách trên Tổng quan. Tra cứu chủ động vẫn dùng được.
- **Đưa dữ liệu vào.** Tại Thị trường nhập báo giá có chứng cứ, mã, nhà cung cấp, quy cách, khu vực VN và VND hoặc dùng biểu mẫu báo cáo của kế hoạch đã duyệt. Tín hiệu theo [hợp đồng](MARKET_SIGNALS.md). Có thể nhập đặc điểm khác biệt, công dụng, vấn đề cần giải quyết, khách hàng, cách làm nội dung, nguồn, giá, điều kiện Affiliate và rủi ro. Với mô tả chưa có số liệu dùng loại idea với một dấu ? tại ngày quan sát. Không tự gán số 0. Bản nhập phải có quyền sử dụng. Không nhập thông tin đăng nhập hoặc thông tin cá nhân.
- **Kiểm tra.** Xem chi tiết và bằng chứng, lưu để ưu tiên hoặc bỏ qua trong văn phòng. Một đề xuất dựa trên một báo giá hoặc một chủ đề trong báo cáo. Có thể chỉ là ý tưởng. Không tự gộp hai nguồn vì tên tương tự. Lưu và bỏ qua theo phiên bản chứng cứ. Hồ sơ quá hạn rời danh sách hiện tại, dữ liệu gốc được giữ.
- **Lựa chọn kinh doanh.** Xem kế hoạch, chọn hình thức rồi bấm duyệt và chuyển Nguồn hàng. Đây là xác nhận của người dùng cho hồ sơ và kế hoạch nội bộ. Dùng lại create_objective, advance_objective và submit_research trong một transaction. Lập kế hoạch tám bước, nhận hồ sơ và dừng ở bước tìm nguồn để xác minh. Mã hồ sơ gốc được giữ trong tham chiếu. Không tự quyết định thay người dùng về nhà cung cấp, tuyên bố sản phẩm, chi phí, đặt hàng, quảng cáo, đăng bài hay nhắn khách.

## Ranh giới đã triển khai

Dùng dữ liệu VN của cùng văn phòng. Trong từng lần quét lấy tối đa 40 lượt báo cáo đã duyệt trong kỳ, không quét vòng lại hồ sơ chuyển giao, và tối đa 50 báo giá gần đây. Tổng quan hiển thị tối đa 3 thẻ và Thị trường tối đa 30. Giới hạn có thể làm một số ứng viên không hiển thị. Kiểm tra lại kỳ, quyền và trường dữ liệu khi đọc. Dữ liệu nhập chưa xác minh không trở thành quan sát độc lập sau duyệt. Chưa hiển thị ảnh vì chưa có nguồn ảnh được phép dùng trong luồng này.

Nguồn ưu tiên cần duyệt riêng gồm Shopee, TikTok Shop, TikTok Creative Center, Google Trends, Facebook, YouTube, 1688, Alibaba, ACCESSTRADE, nhà sản xuất và nguồn thương mại hợp lệ. Chưa gắn tự động các nguồn này. Open Prices chỉ bổ trợ thông tin giá tương thích, không bắt buộc. Không lấy dữ liệu thực phẩm nước ngoài đại diện nhu cầu VN.

Phạm vi kỹ thuật hiện tại hỗ trợ sàng lọc nội bộ bằng quy tắc, chưa có bằng chứng AI tự khám phá ngoài Internet. Không coi nhãn chủ đề là SKU đã xác minh. Nghiên cứu nhu cầu chưa đáp ứng dựa vào mô tả vấn đề do người cung cấp ghi nhận, chưa có công cụ tự tìm khoảng trống thị trường. Không suy ra lợi nhuận từ chênh lệch giá.

## Tiếp nối quy trình

Mục tiêu nghiệp vụ xuyên suốt là nghiên cứu → tìm nguồn hoặc Affiliate → phân tích → chọn → Marketing → nội dung → lịch đăng → tư vấn và bán hàng → đánh giá. Hệ thống cần tái sử dụng dữ liệu đã duyệt và chỉ xin xác nhận tại quyết định quan trọng, tác động bên ngoài hoặc chi phí. Hiện bàn giao tự động tới Nguồn hàng sau quyết định chọn. Chưa cho phép báo cáo nghiên cứu thay thế bộ dữ liệu thương mại đầy đủ. Chưa tự chạy các bước sau, bỏ điểm phê duyệt cũ hoặc tự tạo ảnh và video. Không thay đổi quyền phòng website.
