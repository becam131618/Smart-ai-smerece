# Săn hàng với Shopee Affiliate Việt Nam

## Dò chủ đề khi chưa có tài khoản

Mở [Shopee Affiliate trên iPhone](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate) rồi chạm **Dò chủ đề cho Shopee**. Ứng dụng hỏi Wikipedia tiếng Việt về lượt đọc của 40 chủ đề trong hai tuần. Tối đa năm chủ đề tăng đủ mạnh sẽ hiện kèm liên kết tìm trên Shopee và Google Trends. Khi nguồn bị chặn hoặc chưa có tín hiệu, có thể tự xem năm nhóm hàng. Lượt đọc không cho biết số bán hay hoa hồng. Thao tác này không gửi yêu cầu đến API Shopee.

## Bắt đầu trên iPhone

1. Trong Safari, mở [Săn hàng → Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate). Chạm **Đăng ký hoặc đăng nhập Shopee**. Nếu chưa có tài khoản, làm theo hướng dẫn trên trang chính thức của Shopee. Chỉ cung cấp thông tin đăng ký cho sàn.
2. Quay lại ứng dụng, mở dòng **Shopee · Chưa đăng ký** để tự cập nhật tiến độ. Marketing dùng chung trạng thái trên trình duyệt này. Đánh dấu tại đây chỉ giúp theo dõi, việc xét duyệt do Shopee thực hiện.
3. Đã có một sản phẩm thì chọn **Dán chia sẻ từ Shopee**. Với đường dẫn rút gọn, có thể cần mở trên trình duyệt và sao chép địa chỉ đầy đủ. Kiểm tra ảnh và giá tại nguồn.
4. Nếu đã có quyền xem ưu đãi, chọn **Mở ưu đãi sản phẩm Shopee**. Nếu đường dẫn thay đổi, vào [trang chính](https://affiliate.shopee.vn/) rồi tìm mục ưu đãi sản phẩm. Khi có tệp hợp lệ, lưu vào Tệp trên iPhone, nhập yêu cầu tìm hàng nếu muốn rồi chạm **Chọn tệp sản phẩm**. Việc sàn có cung cấp tệp và định dạng xuất phụ thuộc vào quyền tài khoản.
5. Chọn **Duyệt vào kho → Đối chiếu sản phẩm gốc**. Kiểm tra nhà bán, ảnh, biến thể, giá và thời hạn ưu đãi. Nếu có khoảng giá, điền giá đúng phiên bản. Chỉ đánh dấu gắn liên kết khi đã kiểm tra đúng sản phẩm và tài khoản nhận hoa hồng. Nếu chưa rõ, để trống ô xác nhận rồi bổ sung trong Marketing sau. Chọn **Xác nhận lưu kho → Mở chiến dịch**.

Bản GitHub Pages không đọc tài khoản Shopee đang đăng nhập. Ứng dụng không tạo liên kết tiếp thị, xác minh người hưởng hoa hồng, tự đăng bài hay ghi nhận đơn. Kiểm tra lại ưu đãi trên sàn trước mỗi lần sử dụng. Kho không tự cập nhật khi ưu đãi kết thúc.

## Dữ liệu chấp nhận

Chọn tối đa 5 tệp CSV hoặc JSON, mỗi tệp tối đa 5 MB và 1.000 sản phẩm. Trình duyệt đọc tệp tại chỗ và tải ảnh theo URL nguồn. Chỉ dùng tệp sản phẩm từ nguồn tin cậy. Khi đổi bộ lọc, chọn lại tệp.

- CSV UTF-8 có các cột bắt buộc `Shop ID,Item ID,Product Name,Product Link,Image URL,Price`. Bấm **Các cột trong tệp Shopee → Tải mẫu cột Shopee**. Giá theo đồng, không phân cách hàng nghìn. Có thể thay Price bằng Price Min và Price Max. Các cột tùy chọn gồm Shop Name, Commission Rate (10 hoặc 10% đều là 10%), Offer Link, Sales, Rating Star, Period Start Time và Period End Time (giây Unix).
- JSON hỗ trợ mảng tại `data.productOfferV2.nodes`, `productOfferV2.nodes` hoặc `nodes`. Trường `commissionRate` dùng tỷ lệ thập phân, ví dụ 0.1 tương ứng 10%.
- Cần URL HTTPS sản phẩm đầy đủ trên shopee.vn có mã shop và mã hàng khớp, cùng ảnh từ máy chủ Shopee hoặc susercontent.com. Bỏ qua dòng lỗi, trùng mã trong tệp hoặc ngoài thời gian ưu đãi. Liên kết tiếp thị riêng chỉ là đề xuất. Ứng dụng không kiểm tra đích cuối của liên kết rút gọn.

## Tính lượt bán mỗi tuần từ ba mốc

Chỉ dùng cách này nếu có nguồn cung cấp **tổng lượt bán tích lũy** cho từng sản phẩm vào cuối ngày theo giờ Việt Nam. Số bán trong 30 ngày gần nhất, số đã làm tròn hoặc lượt bán của riêng một chiến dịch không phù hợp. Shopee có thể giới hạn quyền xuất dữ liệu. Hãy kiểm tra ý nghĩa cột Sales với bên cung cấp trước khi nhập.

1. Mở **Theo dõi lượt bán theo tuần**. Chọn ngày chốt gần nhất đã kết thúc, chọn tệp CSV hoặc JSON có Sales rồi bấm **Lưu mốc bán hàng**. Mỗi mốc dùng một tệp hoàn chỉnh. Hãy kiểm tra ngày và tên tệp trước khi lưu. Việc thay cùng ngày cần xác nhận và thay toàn bộ mốc đó. Nếu một dòng sai, trùng, thiếu số bán hoặc nằm ngoài kỳ ưu đãi ngày chốt, ứng dụng từ chối cả mốc để giữ dữ liệu cũ.
2. Chạm hai ngày còn thiếu rồi lần lượt lưu tệp tương ứng. Nếu chưa có lịch sử, lưu thêm sau 7 ngày và 14 ngày. Ứng dụng ghép theo mã shop và mã hàng. Trong ví dụ minh họa với ba tổng 100, 120 và 160, tuần trước bán 20 và tuần này bán 40, tăng 100%. Khi thiếu mốc hoặc tổng giảm, hệ thống bỏ qua kết luận tăng trưởng.
3. Chọn **Xem sản phẩm từ mốc đã lưu** để xem riêng danh sách mới nhất, có thể tải ảnh từ nguồn. Hoặc bấm **Tìm hàng** để tự kết hợp với các nguồn khác và áp dụng yêu cầu như “tai nghe Shopee có lượt bán tăng”. Để được đánh dấu tăng, tuần trước phải đạt ít nhất 10 lượt, tuần sau tăng ít nhất 5 lượt và 10%. Kết quả loại hàng đã có trong kho, ưu đãi đã hết hạn và danh sách quá 7 ngày. Vẫn cần đối chiếu giá, biến thể và tài khoản tiếp thị trên Shopee trước khi duyệt.
4. Khi lưu, IndexedDB giữ thông tin sản phẩm, ảnh dạng URL và liên kết tiếp thị nếu có của tệp mới nhất. Các mốc cũ chỉ giữ mã và tổng đã bán. Mốc quá 21 ngày được loại ở lần lưu tiếp theo. **Các mốc đã lưu → Xóa tất cả mốc Shopee** xóa lịch sử riêng trên trình duyệt này và giữ nguyên kho. Lịch sử không nằm trong bản sao lưu. **Chọn tệp sản phẩm** để phân tích một lần vẫn không lưu mốc.

## Tìm trực tiếp qua laptop Windows 11 khi có quyền API

Tính năng thử nghiệm, đã kiểm tra bằng phản hồi mô phỏng. Trước khi dùng, kiểm tra [quyền Open API](https://affiliate.shopee.vn/open_api/list), tài liệu, điều khoản và hạn mức hiện hành với Shopee. Nếu chưa có quyền đọc ưu đãi, dùng tệp hoặc dán sản phẩm. Không cần Ollama cho chức năng này.

1. Cài [Node.js 24](https://nodejs.org/), [tải mã nguồn](https://github.com/becam131618/Smart-ai-smerece/archive/refs/heads/main.zip) và giải nén. Mở PowerShell trong thư mục chứa package.json rồi chạy từng dòng.

```powershell
npm.cmd ci
npm.cmd run build
notepad .env.shopee
```

2. Điền giá trị do Shopee cấp sau từng dấu bằng và lưu đúng tên `.env.shopee` cạnh package.json. Tệp này là văn bản thuần, chỉ lưu trên máy riêng. Không đặt trong public hoặc dist, không dùng tiền tố VITE_, không gửi qua chat, ảnh chụp hay Git.

```dotenv
SHOPEE_APP_ID=
SHOPEE_APP_SECRET=
```

3. Nếu chỉ dùng laptop, chạy `npm.cmd run ai` rồi mở http://127.0.0.1:4317/#shopee-affiliate. Để dùng từ iPhone, cài Tailscale trên hai máy, bật cùng mạng riêng tin cậy. Chạy `npm.cmd run ai:phone`. Trong cửa sổ thứ hai chạy `tailscale serve status` để kiểm tra dịch vụ cũ. Nếu địa chỉ còn trống, chạy `tailscale serve http://127.0.0.1:4317`. Chỉ dùng Serve trong mạng riêng. Xem [lưu ý về HTTPS, chuyển dữ liệu và dừng dịch vụ](PHONE.md). GitHub Pages và địa chỉ riêng lưu hai kho độc lập.
4. Trên iPhone, mở đúng địa chỉ HTTPS đuôi .ts.net mà laptop hiển thị, vào **Săn hàng → Shopee Affiliate** và nhập mã ghép nối từ cửa sổ đầu. Chọn **Bật tìm qua Shopee** rồi bấm **Tìm hàng**. Để trống hoặc nhập yêu cầu như “tai nghe Shopee dưới 500k hoa hồng từ 10%”. Chỉ khi có thông báo **Đã đọc API Shopee** thì ứng dụng mới nhận được danh sách từ API. Nhấn **Tắt tìm qua Shopee** để ngừng truy vấn. Dừng Serve và ứng dụng bằng Ctrl+C. Khởi động lại sẽ đổi mã ghép nối.

Mỗi lần tìm phù hợp sẽ gửi từ khóa công khai qua máy chủ riêng đến Shopee, truy vấn tối đa 50 ưu đãi đầu tiên theo lượt bán. Các nguồn khác của Tìm hàng vẫn có thể hoạt động. Lọc theo giá thấp nhất và hoa hồng tối đa. Số bán tích lũy không đủ để xác định xu hướng tăng tuần này. Khi chọn **Lượt bán tăng**, chọn sàn khác hoặc phân tích tệp, ứng dụng bỏ qua API Shopee. Nếu truy vấn thất bại, kiểm tra quyền, đồng hồ laptop, hạn mức và tài liệu API. Đừng gửi khóa hay mã ghép nối cho người hỗ trợ.
