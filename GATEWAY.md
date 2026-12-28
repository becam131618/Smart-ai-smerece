# Đọc ưu đãi Shopee từ iPhone qua HTTPS

Trên nhánh `studio/09-tools`, dùng Node 24 và pnpm 11.25.0. Xem [hướng dẫn cài đặt](docs/PACKAGES.md).

Dùng khi đã có quyền Shopee Open API và máy chủ riêng luôn chạy. GitHub Pages chỉ phục vụ giao diện. Nếu chưa có máy chủ hoặc chưa được cấp quyền, có thể tiếp tục dùng bản lưu Safari và danh mục. Không cần thuê dịch vụ để thử giao diện.

## Thiết lập trên máy chủ

1. Dùng Node.js 24 bản cập nhật mới, lấy mã từ nhánh `studio/09-tools` rồi chạy `pnpm --filter smart-ai-commerce install --prod --frozen-lockfile`. Chạy dịch vụ bằng tài khoản riêng không có quyền quản trị.
2. Tạo mã ghép nối ngẫu nhiên riêng bằng lệnh sau trong cửa sổ riêng tư. Giữ mã trong trình quản lý mật khẩu.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

3. Cấu hình bốn biến trong kho bí mật của máy chủ hoặc tệp `.env.shopee` chỉ tài khoản dịch vụ đọc được. Không đưa tệp vào thư mục web, Git, ảnh chụp hay tin nhắn.

| Biến | Giá trị |
|---|---|
| APP_ORIGIN | `https://becam131618.github.io` nếu dùng giao diện hiện tại. Không thêm tên kho, đường dẫn hay dấu gạch chéo cuối |
| PAIR_TOKEN | Mã 43 ký tự vừa tạo, khác khóa Shopee |
| SHOPEE_APP_ID | App ID do Shopee cấp |
| SHOPEE_APP_SECRET | Khóa bí mật do Shopee cấp |

4. Chạy `pnpm run gateway`. Dịch vụ chỉ lắng nghe tại `127.0.0.1` cổng 4318. Muốn máy chủ tự khởi động lại, dùng trình quản lý dịch vụ của hệ điều hành với thư mục làm việc là gốc dự án.
5. Trỏ một tên miền riêng đến máy chủ. Đặt reverse proxy HTTPS cùng máy và chỉ chuyển tiếp đúng đường dẫn đọc ưu đãi. Ví dụ cấu hình Caddy dưới đây cần thay tên miền bằng tên miền bạn quản lý.

```caddyfile
api.example.org {
    handle /api/shopee/offers {
        reverse_proxy 127.0.0.1:4318
    }
    handle {
        respond 404
    }
}
```

Giữ nguyên tiêu đề Origin và Authorization. Không ghi mã ghép nối, nội dung truy vấn hoặc tiêu đề xác thực vào nhật ký. Không mở cổng 4318 hay chuyển tiếp máy chủ phát triển Vite ra Internet. Chỉ cho phép ứng dụng bạn tin cậy trên toàn bộ miền APP_ORIGIN vì trình duyệt không phân biệt đường dẫn khi kiểm tra CORS.

## Trên iPhone

1. Mở [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate). Trong mục 4, chạm **Kết nối máy chủ HTTPS riêng**.
2. Nhập địa chỉ HTTPS của máy chủ bạn kiểm soát. Đối chiếu tên miền trước khi nhập mã ghép nối. Không nhập khóa Shopee vào điện thoại.
3. Chạm **Dùng máy chủ trong phiên này** rồi **Kiểm tra quyền đọc Shopee** ở đầu mục. Kiểm tra chỉ yêu cầu tối đa một ưu đãi. Quyền đọc chưa xác nhận quyền nhận hoa hồng.
4. Vào **Săn hàng**, chọn **Shopee** rồi bấm **Tìm hàng**. Kiểm tra nguồn, phân loại, giá và điều kiện trước khi duyệt.

## Giới hạn và xử lý lỗi

- Dịch vụ xử lý tối đa 30 yêu cầu đã xác thực mỗi phút cho cả tiến trình. Nếu bị giới hạn, chờ một phút. Không có tác vụ tự quét khi đóng ứng dụng.
- Nếu kết nối lỗi, kiểm tra chứng chỉ HTTPS, tên miền giao diện, đường dẫn proxy, mã ghép nối, đồng hồ máy chủ và quyền Open API.
- Chạm **Ngắt máy chủ Shopee** hoặc tải lại trang để quên mã trên giao diện. Muốn thu hồi mã đã chia sẻ hoặc nghi bị lộ, thay PAIR_TOKEN và khởi động lại dịch vụ. Mã còn hiệu lực trên máy chủ cho tới khi thay.
- Dịch vụ chỉ đọc ưu đãi, không đồng bộ kho hay cho phép AI cục bộ. Dữ liệu ứng dụng vẫn lưu trên thiết bị.
- Chạy `pnpm run test:server` và `python tests/gateway.py` trong môi trường phát triển có bản dựng chạy cổng 4173. Kịch bản dùng Chromium, Playwright và phản hồi Shopee giả lập. Cần kiểm chứng HTTPS, quyền và dữ liệu trên máy chủ thật sau khi cấu hình.
