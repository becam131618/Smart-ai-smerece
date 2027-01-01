# Hồ sơ giá v1

Nguồn là danh mục đóng trong observations.ts. Chưa tạo bảng nhà cung cấp riêng vì điểm bán trên hóa đơn chưa chắc là nhà cung ứng. Không gộp dữ liệu giữa sàn hay văn phòng.

| Thực thể | Dữ liệu và ràng buộc |
|---|---|
| market_batches | UUID, văn phòng, người yêu cầu theo membership, nguồn, giờ bắt đầu và kết thúc, kết quả. Lượt bỏ dở giữ nguyên |
| market_profiles | UUID ổn định theo văn phòng và khóa JSONB có thứ tự gồm nguồn, mã sản phẩm dạng chuỗi giữ số 0, mã điểm bán, biến thể, quy cách, đơn vị, tiền tệ. Với khai báo, thêm URL chuẩn và tên nhà cung cấp. Không so khớp gần đúng |
| market_observations | UUID, profile, office_id, batch, source, collected, version, record. FK ghép cùng văn phòng. Một hồ sơ một lần mỗi lô. Ghi thêm phiên bản khi đọc lại cùng khóa kể cả giá không đổi |
| execution_runs.observation | FK ghép theo office_id giữ đúng bản ghi khi trình duyệt. Không cập nhật hồi tố bản ghi đã duyệt |

## Trường record

- product, store, supplier, name, category, brand, variant, pack, unit, region giữ thuộc tính nguồn. product là mã vạch trong Open Prices, ref là ID lần công bố. URL bằng chứng API theo lần quan sát. Không dùng liên kết đó làm link Affiliate.
- price là giá tại ngày observed, tiền tệ currency. Số dương tối đa 999999999999, tối đa hai số thập phân, VND nguyên. Chấp nhận VND, EUR, USD, GBP, CAD, AUD, CHF. Chưa đổi ngoại tệ. list để trống khi chưa biết. Không lấy giá đã giảm làm giá phổ thông.
- Mọi giá trị cùng quan sát kế thừa source, url, observed, collected, method, status và verifiedAt. published là nguồn công bố, declared là khai báo, verifiedAt chưa ghi nhận. Không nâng cấp trạng thái khi duyệt. Không gộp dữ liệu tính toán hoặc dự báo vào quan sát. Fixture nằm riêng trong bộ thử.
- URL người dùng được chuẩn hóa bằng URL, lưu một biểu diễn HTTPS duy nhất, không truy cập. Loại cổng lạ, userinfo, query, fragment và mã hóa phần trăm. Bằng chứng khai báo là văn bản ngắn, không tải tệp. Không nhập dữ liệu cá nhân, token, hợp đồng mật hoặc URL có chữ ký. Bộ lọc không thể phát hiện mọi bí mật trong văn bản tự do.
- missing liệt kê trường trống, gồm tồn kho, doanh số, đánh giá, số lượt, hoa hồng và tư cách Affiliate. terms là điều kiện khai báo, không chứng minh quyền tham gia. Không sinh link, ID theo dõi hay doanh thu. Không thay thiếu bằng số 0.
- checksum SHA-256 của biểu diễn chuẩn do adapter dựng trước khi thêm checksum. Kiểm tra bằng cùng phiên bản adapter, không băm chuỗi JSONB đã đổi thứ tự. Không chứng minh người bán hoặc tính xác thực của chứng từ.
- Bản mới nhất là lần ghi gần nhất cho một khóa. Đối chiếu ngày quan sát trước khi dùng, kể cả nhập bù. Cảnh báo khi quá bảy ngày UTC là quy ước lab. Không tính trend. Không suy luận các quy cách có cùng giá. Trường hợp mã không phân biệt được biến thể cần đối chiếu thủ công.
