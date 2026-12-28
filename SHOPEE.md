# Săn hàng với Shopee Affiliate Việt Nam

Trên nhánh `studio/09-tools`, dùng Node 24 và pnpm 11.25.0. Xem [hướng dẫn cài đặt](docs/PACKAGES.md).

## So sánh giá khi lượt bán tăng

Mục **Đối chiếu giá và lượt bán** hiện trong **Theo dõi lượt bán theo tuần** khi có sản phẩm đạt ngưỡng tăng. Các sản phẩm được xếp theo số lượt tăng tuyệt đối. Bộ lọc **Có giảm** nghĩa là giá thấp nhất giảm ít nhất một lần giữa hai mốc liền nhau, kể cả khi giá sau đó tăng trở lại. **Không giảm** chỉ mô tả ba thời điểm chốt. Không suy ra giá trong các ngày ở giữa.

Các mốc trước V8.41.0 vẫn tính được lượt bán. Khi thiếu giá, ứng dụng hiển thị **Thiếu mốc giá**. Chỉ nhập lại tệp gốc đầy đủ đúng ngày nếu muốn bổ sung, vì thao tác này thay toàn bộ mốc ngày đó. Giá trong tệp được ghi chú riêng khi có dữ liệu bán phù hợp và không ghi đè giá trang công khai.

## Tra theo cửa hàng và sản phẩm

Từ V8.39.0, cập nhật cả ứng dụng và máy chủ riêng trước khi dùng **Tra mã qua API Shopee**. GitHub Pages chỉ chạy giao diện. Máy chủ nhận hai chuỗi số `shopId`, `itemId` qua POST tại `/api/shopee/offers`, ký truy vấn productOfferV2 giới hạn một kết quả. Không gửi URL hay từ khóa trong lượt tra này. Phản hồi khác mã bị loại. Tên, ảnh, giá và kỳ ưu đãi vẫn phải vượt qua các bước kiểm tra dữ liệu. Truy vấn tính vào hạn mức nếu sàn áp dụng.

Nếu không có quyền hoặc API lỗi, ứng dụng không tự thay bằng danh mục cũ. Có thể chủ động tra tệp CSV, JSON, HTML hoặc bản lưu Safari. Đây là dữ liệu của tệp tại lúc lưu. Khi tra đúng mã, bộ lọc từ khóa cũ và dữ liệu lịch sử không được trộn vào kết quả. Kho đã có sản phẩm thì danh sách sản phẩm mới loại trùng.

Đã thử với máy chủ mô phỏng. Cần thử bằng tài khoản được Shopee cấp quyền để xác nhận bộ lọc và dữ liệu thực. Không nhập khóa Shopee vào giao diện, tệp sản phẩm hoặc cuộc trò chuyện.

Có thể dùng [máy chủ HTTPS riêng](GATEWAY.md) để kết nối từ giao diện GitHub Pages khi đã có quyền Open API. Không cần mở laptop nếu dịch vụ chạy trên máy khác.

## Kiểm tra trước khi săn

- Trên điện thoại, **Kiểm tra danh mục Shopee** đọc lại URL hoặc kiểm tra bản tệp đã lưu trên trình duyệt. Kết quả không chứng minh quyền API.
- Trên bản riêng, bật tìm qua Shopee rồi chọn **Kiểm tra quyền đọc Shopee**. Máy chủ gửi một truy vấn productOfferV2 với giới hạn một sản phẩm và không kèm từ khóa. Thao tác có thể tính vào hạn mức API. Không lưu sản phẩm hoặc ghi mốc bán trong lần kiểm tra.
- Nếu sai mã ghép nối, tắt tìm rồi nhập lại mã hiện tại. Nếu bị từ chối, kiểm tra quyền trong cổng đối tác. Nếu danh sách trống hoặc sản phẩm không hợp lệ, thử tìm bằng từ khóa. Đọc được sản phẩm chưa xác nhận quyền hưởng hoa hồng.
- **Săn riêng Shopee ngay** bắt đầu lượt tìm mới, dùng các nguồn Shopee đang bật và yêu cầu tìm hàng hiện tại.

## Săn riêng Shopee

Trong [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), **Săn riêng Shopee** dùng cùng ô yêu cầu với **Tìm hàng**, nhưng chỉ đọc danh mục Shopee đã nối trong **Danh mục theo sàn**, mốc Shopee lưu trên thiết bị và API nếu đã bật. Chế độ này không truy vấn Tiki, Wikipedia hoặc URL của sàn khác. Ảnh vẫn tải từ nguồn sản phẩm.

- **Hồ sơ và API** mở trang hướng dẫn. Tiến độ hồ sơ do người dùng tự ghi. Bật API trên máy chủ riêng chỉ cho phép thử truy vấn. Kiểm tra dòng phản hồi sau khi tìm để biết đã đọc thành công hay gặp lỗi. Chỉ máy chủ riêng có thông tin được Shopee cấp mới truy vấn API.
- **Thêm tệp hoặc URL Shopee** lưu một danh mục trên thiết bị. URL sẽ được đọc lại khi bấm săn. Tệp lưu trên máy chỉ được cập nhật khi thay tệp. Đọc trang Safari và chọn tệp phân tích một lần không tự thay danh mục đã lưu. Chỉ dùng URL được phép đọc công khai, không chứa mật khẩu hoặc khóa.
- Mục API có cùng mã cửa hàng và mặt hàng được ưu tiên trước khi lọc giá và hoa hồng. Không lấy lại giá rẻ hơn từ tệp cho cùng mã khi giá API vượt ngân sách. Mục chỉ có trong tệp vẫn có thể hiện kèm nhãn nguồn, cần đối chiếu lại.
- Khi bấm săn riêng, ứng dụng lưu mốc trong IndexedDB nếu API hoặc URL danh mục theo định dạng Shopee trả tổng đã bán. Mỗi ngày giữ lần đọc cuối của từng sản phẩm theo giờ Việt Nam. Nên quét cùng giờ hằng ngày. Ba ngày đã kết thúc cách nhau 7 ngày, chênh giờ mỗi khoảng tối đa 2 giờ, cho phép ước tính chênh lệch hai tuần. Ngày cuối phải trong 7 ngày vừa qua. Không cộng dồn giữa URL và API, giữa hai cấu hình URL hoặc khi mở lại tệp. Không suy ra tăng trưởng nếu phát hiện bộ đếm giảm. Dữ liệu tuần do nguồn cung cấp được giữ nguyên.
- Bộ đếm có thể làm tròn hoặc thay đổi cách tính. Đây là tín hiệu tham khảo. Đối chiếu với số liệu chính thức trước khi quảng bá. Khi có mốc mới, ứng dụng giữ ngày hiện tại và tối đa 21 ngày trước. Chọn **Xóa mốc tự động** trong kết quả quét để dọn các mốc này. Chúng được lưu riêng trên trình duyệt, không nằm trong sao lưu kho. Không có quét nền khi đóng ứng dụng.

## Dò chủ đề khi chưa có tài khoản

Mở [Shopee Affiliate trên iPhone](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate) rồi chạm **Dò chủ đề cho Shopee**. Ứng dụng hỏi Wikipedia tiếng Việt về lượt đọc của 40 chủ đề trong hai tuần. Tối đa năm chủ đề tăng đủ mạnh sẽ hiện kèm liên kết tìm trên Shopee và Google Trends. Khi nguồn bị chặn hoặc chưa có tín hiệu, có thể tự xem năm nhóm hàng. Lượt đọc không cho biết số bán hay hoa hồng. Thao tác này không gửi yêu cầu đến API Shopee.

## Quét nhiều mặt hàng từ một trang đã lưu

Trong Safari, mở trang tìm kiếm hoặc gian hàng công khai của Shopee Việt Nam. Chờ tải ảnh và giá rồi chọn **Chia sẻ → Tùy chọn → Kho lưu trữ web → Lưu vào Tệp** nếu trình duyệt hỗ trợ. Quay lại mục Shopee Affiliate và chọn **Quét trang Shopee đã lưu**. Chỉ chọn trang công khai được phép sử dụng, tránh trang tài khoản, thanh toán hoặc dữ liệu cá nhân.

- Đọc tài liệu chính trong một tệp Safari `.webarchive` dạng nhị phân tối đa 30 MB, phần HTML tối đa 6 MB. Tệp `.html` riêng tối đa 5 MB cần địa chỉ trang gốc qua canonical hoặc og:url. Ứng dụng xử lý trên thiết bị, không chạy mã trang. Trình duyệt tải ảnh từ URL nguồn khi hiển thị.
- Thử đọc tối đa 1.000 mục từ dữ liệu Product trong JSON-LD và các liên kết chứa thẻ sản phẩm. Cần đúng mã shop, mã hàng, tên, ảnh nguồn và giá đơn nhất. Loại bản trùng và hàng đã có trong kho. Với thẻ HTML, tên lấy từ mô tả ảnh, giá cần có ký hiệu đồng. Một số trang chỉ có ảnh sau khi cuộn, giá dạng khoảng hoặc cấu trúc khác nên có thể thiếu kết quả. Soát lại giá, ảnh và nơi bán trước khi dùng.
- Nếu dòng cuối thẻ có tổng đã bán rõ ràng, ứng dụng có thể hiển thị số này. Không suy diễn mức tăng tuần hay hoa hồng từ bản lưu. Ảnh, giá, liên kết và quyền truy cập có thể thay đổi sau khi lưu.

## Sắp xếp và chuyển giao

Danh sách thuần Shopee được tự xếp hạng. Nếu có nhiều nguồn, chọn **Xếp hạng riêng Shopee** để xem các mục đã đọc theo định dạng Shopee. Nhóm ưu tiên cần lượt bán tăng đủ ngưỡng trong hai tuần mới nhất có dữ liệu, điểm sản phẩm từ 4,5/5 và tỷ lệ hoa hồng dương. Tiếp theo là nhóm tăng nhưng thiếu điểm hoặc tỷ lệ, nhóm cần xác minh sức mua và cuối cùng là nhóm có điểm dưới 4,5. Từng nhóm xét mức tăng tuyệt đối đủ ngưỡng, điểm sản phẩm, tỷ lệ và số đã bán. Đây là quy tắc sàng lọc thử nghiệm. Số bán của các nguồn có thể khác kỳ. Điểm sản phẩm chưa phản ánh uy tín của cả cửa hàng.

Nếu nhà cung cấp có sẵn hai tuần liên tiếp, có thể thêm ba cột CSV **Đã bán 7 ngày trước**, **Đã bán 7 ngày** và **Đến ngày** (YYYY-MM-DD), hoặc trường JSON `weeklySales` gồm `previous`, `current`, `end`. Đây là định dạng bổ sung của ứng dụng. Dùng số nguyên theo từng tuần, không điền tổng tích lũy. Khi thiếu số liệu, bỏ trống cả ba cột. Mốc cuối phải thuộc 7 ngày đã kết thúc gần đây theo giờ Việt Nam. Tuần trước cần ít nhất 10 lượt, tuần sau tăng ít nhất 5 lượt và 10%.

Trong phiếu duyệt, giá biến thể phải trong khoảng nguồn và đúng giới hạn tìm kiếm. Tên phân loại tự nhập được nối vào tên kho, liên kết gốc có thể vẫn mở trang chung. Ước tính bằng giá đã chọn nhân tỷ lệ tối đa, chưa tính trần hay điều kiện của sàn. **Lưu kho và mở phân công 7 nhân viên** chuyển thông tin sang Văn phòng AI. Ứng dụng lưu loại nguồn, thời điểm lưu, số đã bán, điểm và hạn ưu đãi nếu có trong trường tùy chọn `shopeeInfo` của sản phẩm. Sao lưu phiên bản 1 cũ vẫn đọc được. Khi đổi định danh trong Kho, ứng dụng gỡ thông tin nguồn cũ sau xác nhận. Ưu đãi hết hạn được cảnh báo trong quy trình, kiểm tra lại liên kết trước khi sử dụng.

## Bắt đầu trên iPhone

1. Trong Safari, mở [Săn hàng → Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate). Chạm **Đăng ký hoặc đăng nhập Shopee**. Nếu chưa có tài khoản, làm theo hướng dẫn trên trang chính thức của Shopee. Chỉ cung cấp thông tin đăng ký cho sàn.
2. Quay lại ứng dụng, mở dòng **Shopee · Chưa đăng ký** để tự cập nhật tiến độ. Marketing dùng chung trạng thái trên trình duyệt này. Đánh dấu tại đây chỉ giúp theo dõi, việc xét duyệt do Shopee thực hiện.
3. Đã có một sản phẩm thì chọn **Dán chia sẻ từ Shopee**. Với đường dẫn rút gọn, có thể cần mở trên trình duyệt và sao chép địa chỉ đầy đủ. Kiểm tra ảnh và giá tại nguồn.
4. Nếu đã có quyền xem ưu đãi, chọn **Mở ưu đãi sản phẩm Shopee**. Nếu đường dẫn thay đổi, vào [trang chính](https://affiliate.shopee.vn/) rồi tìm mục ưu đãi sản phẩm. Khi có tệp hợp lệ, lưu vào Tệp trên iPhone, nhập yêu cầu tìm hàng nếu muốn rồi chạm **Chọn tệp sản phẩm**. Việc sàn có cung cấp tệp và định dạng xuất phụ thuộc vào quyền tài khoản.
5. Chọn **Duyệt vào kho → Đối chiếu sản phẩm gốc**. Kiểm tra nhà bán, ảnh, biến thể, giá và thời hạn ưu đãi. Nếu có khoảng giá, điền giá đúng phiên bản. Chỉ đánh dấu gắn liên kết khi đã kiểm tra đúng sản phẩm và tài khoản nhận hoa hồng. Nếu chưa rõ, để trống ô xác nhận rồi bổ sung trong Marketing sau. Chọn **Xác nhận lưu kho → Mở chiến dịch**.

Bản GitHub Pages không đọc tài khoản Shopee đang đăng nhập. Ứng dụng không tạo liên kết tiếp thị, xác minh người hưởng hoa hồng, tự đăng bài hay ghi nhận đơn. Kiểm tra lại ưu đãi trên sàn trước mỗi lần sử dụng. Kho không tự cập nhật khi ưu đãi kết thúc.

## Dữ liệu chấp nhận

Chọn tối đa 5 tệp CSV hoặc JSON, mỗi tệp tối đa 5 MB và 1.000 sản phẩm. Trình duyệt đọc tệp tại chỗ và tải ảnh theo URL nguồn. Chỉ dùng tệp sản phẩm từ nguồn tin cậy. Với kết quả chỉ gồm dữ liệu Shopee từ tệp hoặc bản lưu, dùng **Lọc lại trên danh sách Shopee vừa đọc** để đổi điều kiện trong phiên. **Tìm hàng** bắt đầu lượt tìm mới qua các nguồn đã bật.

- CSV UTF-8 có các cột bắt buộc `Shop ID,Item ID,Product Name,Product Link,Image URL,Price`. Bấm **Các cột trong tệp Shopee → Tải mẫu cột Shopee**. Giá theo đồng, không phân cách hàng nghìn. Có thể thay Price bằng Price Min và Price Max. Các cột tùy chọn gồm Shop Name, Commission Rate (10 hoặc 10% đều là 10%), Offer Link, Sales, Rating Star, Period Start Time và Period End Time (giây Unix).
- JSON hỗ trợ mảng tại `data.productOfferV2.nodes`, `productOfferV2.nodes` hoặc `nodes`. Trường `commissionRate` dùng tỷ lệ thập phân, ví dụ 0.1 tương ứng 10%.
- Cần URL HTTPS sản phẩm đầy đủ trên shopee.vn có mã shop và mã hàng khớp, cùng ảnh từ máy chủ Shopee hoặc susercontent.com. Bỏ qua dòng lỗi, trùng mã trong tệp hoặc ngoài thời gian ưu đãi. Liên kết tiếp thị riêng chỉ là đề xuất. Ứng dụng không kiểm tra đích cuối của liên kết rút gọn.

## Tính lượt bán mỗi tuần từ ba mốc

Chỉ dùng cách này nếu có nguồn cung cấp **tổng lượt bán tích lũy** cho từng sản phẩm vào cuối ngày theo giờ Việt Nam. Số bán trong 30 ngày gần nhất, số đã làm tròn hoặc lượt bán của riêng một chiến dịch không phù hợp. Shopee có thể giới hạn quyền xuất dữ liệu. Hãy kiểm tra ý nghĩa cột Sales với bên cung cấp trước khi nhập.

1. Mở **Theo dõi lượt bán theo tuần**. Chọn ngày chốt gần nhất đã kết thúc, chọn tệp CSV hoặc JSON có Sales rồi bấm **Lưu mốc bán hàng**. Mỗi mốc dùng một tệp hoàn chỉnh. Hãy kiểm tra ngày và tên tệp trước khi lưu. Việc thay cùng ngày cần xác nhận và thay toàn bộ mốc đó. Nếu một dòng sai, trùng, thiếu số bán hoặc nằm ngoài kỳ ưu đãi ngày chốt, ứng dụng từ chối cả mốc để giữ dữ liệu cũ.
2. Chạm hai ngày còn thiếu rồi lần lượt lưu tệp tương ứng. Nếu chưa có lịch sử, lưu thêm sau 7 ngày và 14 ngày. Ứng dụng ghép theo mã shop và mã hàng. Trong ví dụ minh họa với ba tổng 100, 120 và 160, tuần trước bán 20 và tuần này bán 40, tăng 100%. Khi thiếu mốc hoặc tổng giảm, hệ thống bỏ qua kết luận tăng trưởng.
3. Chọn **Xem sản phẩm từ mốc đã lưu** để xem riêng danh sách mới nhất, có thể tải ảnh từ nguồn. Hoặc bấm **Tìm hàng** để tự kết hợp với các nguồn khác và áp dụng yêu cầu như “tai nghe Shopee có lượt bán tăng”. Để được đánh dấu tăng, tuần trước phải đạt ít nhất 10 lượt, tuần sau tăng ít nhất 5 lượt và 10%. Kết quả loại hàng đã có trong kho, ưu đãi đã hết hạn và danh sách quá 7 ngày. Vẫn cần đối chiếu giá, biến thể và tài khoản tiếp thị trên Shopee trước khi duyệt.
4. Khi lưu, IndexedDB giữ thông tin sản phẩm, ảnh dạng URL và liên kết tiếp thị nếu có của tệp mới nhất. Các mốc cũ giữ mã, tổng đã bán và giá thấp nhất nếu có. Mốc quá 21 ngày được loại ở lần lưu tiếp theo. **Các mốc đã lưu → Xóa tất cả mốc Shopee** xóa lịch sử riêng trên trình duyệt này và giữ nguyên kho. Lịch sử không nằm trong bản sao lưu. **Chọn tệp sản phẩm** để phân tích một lần vẫn không lưu mốc.

## Tìm trực tiếp qua laptop Windows 11 khi có quyền API

Tính năng thử nghiệm, đã kiểm tra bằng phản hồi mô phỏng. Trước khi dùng, kiểm tra [quyền Open API](https://affiliate.shopee.vn/open_api/list), tài liệu, điều khoản và hạn mức hiện hành với Shopee. Nếu chưa có quyền đọc ưu đãi, dùng tệp hoặc dán sản phẩm. Không cần Ollama cho chức năng này.

1. Cài [Node.js 24](https://nodejs.org/), [tải mã nguồn](https://github.com/becam131618/Smart-ai-smerece/archive/refs/heads/studio/09-tools.zip) và giải nén. Mở PowerShell trong thư mục chứa package.json rồi chạy từng dòng.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd run build
notepad .env.shopee
```

2. Điền giá trị do Shopee cấp sau từng dấu bằng và lưu đúng tên `.env.shopee` cạnh package.json. Tệp này là văn bản thuần, chỉ lưu trên máy riêng. Không đặt trong public hoặc dist, không dùng tiền tố VITE_, không gửi qua chat, ảnh chụp hay Git.

```dotenv
SHOPEE_APP_ID=
SHOPEE_APP_SECRET=
```

3. Nếu chỉ dùng laptop, chạy `pnpm.cmd run ai` rồi mở http://127.0.0.1:4317/#shopee-affiliate. Để dùng từ iPhone, cài Tailscale trên hai máy, bật cùng mạng riêng tin cậy. Chạy `pnpm.cmd run ai:phone`. Trong cửa sổ thứ hai chạy `tailscale serve status` để kiểm tra dịch vụ cũ. Nếu địa chỉ còn trống, chạy `tailscale serve http://127.0.0.1:4317`. Chỉ dùng Serve trong mạng riêng. Xem [lưu ý về HTTPS, chuyển dữ liệu và dừng dịch vụ](PHONE.md). GitHub Pages và địa chỉ riêng lưu hai kho độc lập.
4. Trên iPhone, mở đúng địa chỉ HTTPS đuôi .ts.net mà laptop hiển thị, vào **Săn hàng → Shopee Affiliate** và nhập mã ghép nối từ cửa sổ đầu. Chọn **Bật tìm qua Shopee** rồi bấm **Kiểm tra quyền đọc Shopee**. Khi tìm hàng, để trống hoặc nhập yêu cầu như “tai nghe Shopee dưới 500k hoa hồng từ 10%”. Chỉ khi có thông báo **Đã đọc API Shopee** thì ứng dụng mới nhận được danh sách từ API. Nhấn **Tắt tìm qua Shopee** để ngừng truy vấn. Dừng Serve và ứng dụng bằng Ctrl+C. Khởi động lại sẽ đổi mã ghép nối.

Mỗi lần tìm phù hợp sẽ gửi từ khóa công khai qua máy chủ riêng đến Shopee, truy vấn tối đa 50 ưu đãi đầu tiên theo lượt bán. Các nguồn khác của Tìm hàng vẫn có thể hoạt động. Lọc theo giá thấp nhất và hoa hồng tối đa. Số bán tích lũy không đủ để xác định xu hướng tăng tuần này. Khi chọn riêng Lazada hoặc phân tích tệp, ứng dụng bỏ qua API Shopee. Khi chọn riêng Shopee, tìm tăng trưởng có thể đọc API đã bật để ghi mốc. Nếu truy vấn thất bại, kiểm tra quyền, đồng hồ laptop, hạn mức và tài liệu API. Đừng gửi khóa hay mã ghép nối cho người hỗ trợ.
