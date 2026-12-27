# Nghiệm thu 03B · AI Business Studio

Ngày 27/12/2026 · [PR #5](https://github.com/becam131618/Smart-ai-smerece/pull/5) · Nhánh `studio/03b-market-check` · Mã đã kiểm tra `80c220f` · Nền `studio/03-discovery` tại `2a306fa`.

**Chưa đạt nghiệm thu kết nối cả ba sàn.** Quy trình nội bộ có thể thử trên môi trường kiểm thử. Chưa đủ bằng chứng để công bố tìm hàng tự động trên Shopee và Lazada. Giữ PR mở và chưa chuyển sang 04.

## Kiểm tra trực tiếp

Chạy bằng Node 24.22.3 trong studio, không nạp dữ liệu mô phỏng. Mỗi lần kiểm tra công khai chỉ đối chiếu đề xuất đứng đầu mỗi nguồn. Cả ba lệnh trả mã 1 vì có nguồn chưa đạt.

| Từ khóa | Tiki | Shopee công khai | Lazada |
| --- | --- | --- | --- |
| tai nghe | TK-272420799-272420800 · 434.000 ₫ · ảnh 280×280 | Không đọc được phản hồi | Từ chối truy cập |
| chuột máy tính | Trang chi tiết báo hết hàng, dừng trước khi tải ảnh | Không đọc được phản hồi | Từ chối truy cập |
| bàn phím | TK-275197306-276390027 · 470.000 ₫ · ảnh 280×280 | Không đọc được phản hồi | Từ chối truy cập |

- **Tiki** khớp mã, giá và giải mã được ảnh với hai truy vấn. Điểm đọc tìm kiếm có thể trả cả hàng đã hết. Kiểm tra chi tiết trước khi chọn. Kết quả không bảo đảm tồn kho hay giá thanh toán sau thời điểm kiểm tra.
- **Shopee công khai** gặp HTTP 403 khi proxy mở kết nối CONNECT cho “tai nghe”. Chưa nhận được phản hồi HTTP từ chính sàn.
- **Lazada** trả HTTP 200 cho “tai nghe” nhưng nội dung là trang xác minh truy cập. Không thu được danh sách sản phẩm.
- **Shopee Affiliate** chạy riêng với “tai nghe”, trả mã 1 khi thiếu cấu hình ghép nối. Chưa xác nhận API thật. Không lưu khóa vào mã nguồn.
- Nhập thủ công từ URL Shopee và Lazada vẫn cần người dùng kiểm tra giá, ảnh, nhà bán và tồn kho.

## Lỗi đã sửa khi rà soát

Nếu dữ liệu Tiki ghi hết hàng và mã chào bán hiện tại khác spid cần kiểm tra, phiên bản trước có thể ghi nhầm trạng thái hết hàng cho đề xuất. Bản 80c220f đối chiếu mâu thuẫn mã trước khi xác nhận hết hàng. Kiểm thử bổ sung yêu cầu trả lỗi không khớp và không đặt cờ hết hàng. Khi trang không cung cấp mã nhà bán, cảnh báo hết hàng ở cấp sản phẩm vẫn được giữ nếu mã sản phẩm khớp.

## Kiểm thử và tương thích

| Phạm vi | Kết quả |
| --- | --- |
| Studio | npm ci, lint, typecheck, build đạt. 39 kiểm thử đạt, gồm PostgreSQL, phân quyền văn phòng, phiên bản nhiệm vụ, chặn hết hàng, lưu phương án và từ chối sản phẩm. |
| Chromium | 3 giao diện, 360/390/768/1440 px, sáng và tối, 29 mục và 11 phiếu. Luồng nguồn hàng dùng dữ liệu mô phỏng trên cụm riêng, gồm so sánh, lưu lợi nhuận, trình duyệt, từ chối và trình lại. Chưa thử Safari trên iPhone thật. |
| Nâng cấp | Phục hồi bản sao ngoại tuyến của cụm thử nghiệm 003, chạy migrate đến 006 hai lần, đối chiếu tiêu đề nhiệm vụ, lịch sử và báo cáo mẫu. Chưa nâng cấp cơ sở dữ liệu thật. |
| Ứng dụng Vite và máy chủ | 382 kiểm thử Vite và 12 kiểm thử máy chủ đạt. Lint, typecheck, build và postbuild đạt. Vite cảnh báo gói JS chính vượt 500 kB, Rollup bỏ qua một số chú thích của Zod. |

## Điều kiện kiểm tra lại

1. Dùng máy chủ được phép truy cập Shopee và Lazada cùng miền ảnh được phản hồi trả về. Nếu trang công khai yêu cầu xác minh, dùng nguồn API được cấp quyền và ghi rõ kết quả từng kênh. Kết quả Affiliate không thay thế kết quả Shopee công khai.
2. Cấu hình gateway riêng theo [GATEWAY.md](../GATEWAY.md) và [hướng dẫn ghép nối Studio](PROGRESS.md). Kiểm tra trên máy có quyền. Không gửi khóa qua chat.
3. Chạy lại các lệnh dưới đây. Ghi mã, giá, kích thước ảnh, nguồn và thời điểm. Với kết quả hết hàng, giữ chặn và thử thêm từ khóa có hàng. Chỉ đánh dấu nguồn đạt khi đối chiếu được sản phẩm thật cùng ảnh.

```sh
cd studio
npm run check:markets -- "tai nghe"
npm run check:markets -- "chuột máy tính"
npm run check:markets -- "bàn phím"
npm run check:affiliate -- "tai nghe"
```
