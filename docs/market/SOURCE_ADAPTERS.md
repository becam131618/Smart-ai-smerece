# Adapter quan sát 03A

Đọc [điều kiện nguồn](DATA_SOURCES.md) trước khi chạy. Không cần API key.

- market.open-prices v1 ở studio/lib/observations.ts và open-prices.ts. Nhân viên 1, hành động do người dùng kích hoạt. URL cố định tới GET /api/v1/prices?order_by=-id&size=100. Tìm cục bộ theo tên, danh mục, nhãn hiệu và mã. Không gửi mục tiêu, từ khóa, hồ sơ khách hàng hoặc dữ liệu tài chính. Chỉ nhận tối đa 20 kết quả/lần. Không tìm toàn bộ cơ sở dữ liệu.
- Hỗ trợ đọc, chuẩn hóa và kiểm tra tính nhất quán của bản ghi. CLI so sánh chi tiết theo ID số do schema xác nhận. Không tìm nhà cung cấp tự động, xác minh hàng còn bán, thu thập nền hoặc mua hàng.
- Server dùng HTTPS, xác minh TLS, phân giải một IPv4 công khai và ghim vào socket, không đi theo redirect. Từ chối địa chỉ nội bộ, loopback, link-local, mạng dành riêng và phản hồi nén ở đường trực tiếp. Trong lab riêng khi bật cờ Node --use-env-proxy và có HTTPS_PROXY, cổng mạng môi trường xử lý DNS và TLS theo chính sách của nó. Chưa chứng minh ghim DNS trên đường qua proxy. Không dùng để vượt chặn.
- Timeout 10 giây. Chỉ nhận JSON, đọc giới hạn 6.000.000 byte kể cả luồng đã giải nén ở fetch, kiểm tra độ sâu 96 và 150.000 dấu phân tách trước parse. Không chạy script bên ngoài. Thông báo lỗi nguồn gộp cho người dùng, giới hạn tách riêng. Không fallback. Không tự thử lại, không giữ transaction trong lúc gọi mạng.
- PostgreSQL tuần tự hóa đặt chỗ. 24 lượt thu thập mỗi văn phòng mỗi giờ gồm cả khai báo. Mỗi database một lượt công khai đang chờ tối đa 20 giây, giãn ít nhất 3 giây, khóa 1 ngày sau khi ghi lỗi 429. Không điều phối được nhiều cụm độc lập. CLI chẩn đoán nằm ngoài bộ đếm, không chạy liên tục.
- market.review v1 tham chiếu kết quả, dùng lại execute_step và hạn mức 02D. Không nhận URL tùy ý, chỉ chạy bước market đầu kế hoạch kinh doanh đã duyệt, tiếp theo là source, đã chọn hình thức và tắt tự động. Người dùng phải duyệt riêng. Không mở cho worker. Xem [hợp đồng](PRODUCT_SCHEMA.md).

## Tái lập

Từ gốc sau khi cài theo [SETUP](../SETUP.md), dùng PostgreSQL tạm và Chromium. Hai lệnh cuối có đọc mạng, chỉ dùng trong lab được phép. Nếu mạng trực tiếp đã cho phép có thể bỏ cờ Node ở CLI.

```sh
pnpm install --frozen-lockfile
pnpm --dir studio run build
pnpm run verify:studio
bash scripts/verify-worker.sh
bash scripts/verify-backup.sh
node --use-env-proxy studio/scripts/prices.mjs coffee noodle sausage yogurt
bash scripts/verify-studio.sh --prices-lab
```

Bài cuối tạo tài khoản thử trên cụm tạm, cổng web 3219 và PostgreSQL 54619. Tìm coffee trong lô hiện tại. Có thể không có kết quả khi nguồn đổi. Không thay bằng fixture. Bài CI mặc định chỉ nhập báo giá thử. Thêm adapter phải có căn cứ quyền, đích mạng cố định, thông tin định danh, bộ lọc, kiểm thử lỗi, xác nhận quyền và hạn mức trước khi đưa vào danh mục.
