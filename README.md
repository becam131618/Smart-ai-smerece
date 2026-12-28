# Smart AI Commerce 8.50.0

Trên nhánh `studio/09-tools`, dùng Node 24 và pnpm 11.25.0. Xem [hướng dẫn cài đặt](docs/PACKAGES.md).

## Kiểm tra khả năng đọc sàn trên điện thoại

Mở [Kiểm tra trực tiếp](https://becam131618.github.io/Smart-ai-smerece/#kiem-tra-san) và bấm **Kiểm tra hai sàn**. Trình duyệt tìm “tai nghe” trên Shopee và Lazada, thử đọc trang chi tiết của một kết quả mỗi sàn và tải ảnh nguồn. Báo cáo tách tình trạng ảnh khỏi kết quả đối chiếu mã và giá. Cần tự kiểm tra phân loại, tính chính xác của ảnh và quyền nhận hoa hồng.

Phép thử dùng trang công khai, không dùng tệp, danh mục, khóa API hoặc dữ liệu mẫu. Không lưu sản phẩm hay mốc giá. **Sao chép kết quả** đưa phần chữ trên màn hình vào bộ nhớ tạm. Nếu mở trang gốc được nhưng ứng dụng không đọc được, có thể thử bản lưu trong **Đọc nhiều sản phẩm từ Safari**.

## Săn sản phẩm trên điện thoại

Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang) rồi chọn nguồn.

- **Săn tự động** chạy một lượt khi bấm, xóa từ khóa cũ và xếp hạng theo quy tắc. Ở Tổng hợp khi chưa có nguồn, ứng dụng dò tối đa ba chủ đề tăng lượt đọc trên Wikipedia rồi thử tìm trên Shopee và Lazada. Nếu chỉ có các danh mục theo sàn, ứng dụng quét các danh mục đó. Với nguồn khác đã thiết lập, xem mô tả dưới nút.
- **Shopee + Lazada** khi chỉ có danh mục một sàn, Săn tự động đọc danh mục đó đồng thời dò chủ đề để tìm công khai trên sàn còn lại. Khi tìm theo tên, ứng dụng thử hai trang công khai và chỉ dùng danh mục dự phòng của sàn không đọc được. Chạm vào tên sàn trong bảng đối chiếu để lọc. Tiêu chí hoa hồng hoặc tăng lượt bán chỉ dùng nguồn danh mục.
- **Tìm hàng** dùng yêu cầu bạn nhập, chẳng hạn “tai nghe dưới 300k”. Có thể dán một link sản phẩm Shopee hoặc Lazada để chuyển sang đối chiếu link.
- **TikTok Shop và Droppii** chỉ tìm trong danh mục của sàn đã chọn. Bấm Kết nối để nhập tệp hoặc URL được phép đọc. Tệp lưu trên máy giữ nguyên số liệu đến khi bạn cập nhật.
- **Bộ lọc và nguồn nâng cao** chứa bộ lọc tăng lượt bán, quét danh mục và tùy chọn riêng Shopee.

Sàn có thể chặn đọc trực tiếp. Lượt đọc Wikipedia chỉ phản ánh sự quan tâm. Để xác nhận tăng trưởng cần số bán theo hai tuần. Ứng dụng chưa xác minh quyền nhận hoa hồng và không tự chạy liên tục khi đóng trang.

## Tra sản phẩm từ danh mục Shopee trực tuyến

1. Vào [Nguồn sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), chọn Shopee và **URL công khai, đọc lại khi tìm**. Dán địa chỉ danh mục CSV hoặc JSON mà bạn được phép đọc, có hỗ trợ CORS. Bấm **Kiểm tra và lưu URL** một lần trên trình duyệt này.
2. Vào [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), dán liên kết Shopee. Ứng dụng tải danh mục rồi so khớp trên thiết bị theo mã shop và mã sản phẩm hoặc trường Offer Link với link ngắn. Nhà cung cấp danh mục không nhận truy vấn chứa link bạn dán. Ảnh tải từ nguồn ảnh.
3. Kiểm tra tên, giá, ảnh, thời điểm cập nhật và hoa hồng nếu có. Bấm **Phân tích sản phẩm khớp** để dùng đúng bản vừa xem. Sau 5 phút hãy bấm **Đọc lại danh mục**. Nếu nguồn ghi thời điểm cập nhật quá 24 giờ, hãy chờ nguồn cập nhật.

Đây là tra cứu theo danh mục đã kết nối. Ứng dụng chưa xác minh đích chuyển hướng hay quyền nhận hoa hồng tại Shopee. Không nhập khóa API hoặc địa chỉ chứa thông tin đăng nhập.

## Đối chiếu liên kết rút gọn từ điện thoại

Vào [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang) và dán một liên kết rút gọn Shopee hoặc Lazada. Với Shopee, ứng dụng tự tìm trong danh mục đã lưu từ tệp trên trình duyệt này. Bạn cũng có thể chọn tệp CSV hoặc JSON Shopee tối đa 5 MB. Cần đúng một mã có đường dẫn khớp trường Offer Link, Affiliate Link hoặc offerLink, phân biệt chữ hoa và chữ thường, bỏ tham số truy vấn.

Nếu chưa có danh mục, mở trang sản phẩm bằng Safari. Chờ tải ảnh và giá, chọn **Chia sẻ → Tùy chọn → Bản lưu web → Lưu vào Tệp** nếu có. Quay lại ô tìm hàng và chọn tệp .webarchive hoặc .html của trang chi tiết. Tệp phải có mã, tên, giá và ảnh nguồn đọc được. Kiểm tra đúng sản phẩm rồi chọn **Đúng sản phẩm · Xem phân tích**. Bản lưu chỉ cho biết nội dung trang đã chọn. Bạn vẫn cần đối chiếu đích link và quyền nhận hoa hồng. Không tự gắn liên kết tiếp thị. Tệp được đọc tại chỗ, ảnh tải từ nguồn.

## Báo cáo đầu ngày trên điện thoại

Mở [Báo cáo đầu ngày](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh) hoặc vào **Tổng quan → Bắt đầu ngày làm việc**. Báo cáo tự tổng hợp theo quy tắc trên thiết bị khi trang mở. Ba mục đầu được hiển thị trước. Chạm vào từng mục để xem và quyết định. Có thể mở rộng để xem các mục còn lại.

Báo cáo ưu tiên hẹn khách, cảnh báo nguồn hàng, lịch mô phỏng và vấn đề chiến dịch. Với chiến dịch ngoài dữ liệu mẫu, ứng dụng nhắc bài chưa đặt lịch nếu đã qua giờ dự kiến hoặc còn tối đa 24 giờ. Một lịch cần kiểm tra nguồn và duyệt chỉ xuất hiện một lần trong báo cáo. Mục đối soát có thể gồm nhiều đơn. Báo cáo không tự duyệt, không gửi tin và không thông báo khi đóng trang.

## Theo dõi chiến dịch trên điện thoại

Mở [Tổng quan → Chiến dịch](https://becam131618.github.io/Smart-ai-smerece/#chien-dich). Bảng nhóm bản nháp theo mã chiến dịch, ưu tiên vấn đề nguồn hàng, lịch mô phỏng và việc chờ duyệt. Lọc theo nhân viên để tìm các chiến dịch có nhiệm vụ mở của người đó. Chạm vào nhiệm vụ, bài hoặc lịch để xem chi tiết. Bộ lọc **Lượt bán tăng** dùng số liệu hai tuần từ sản phẩm trong kho, không tính sản phẩm mẫu. Đây là thông tin do nguồn cung cấp, chưa đo được số đơn do chiến dịch mang lại. Bảng chỉ hiển thị chiến dịch còn ít nhất một bản nháp trên trình duyệt hiện tại.

## Từ bài đã duyệt đến chiến dịch

Mở **Xưởng nội dung**, chọn bài Facebook hoặc kịch bản TikTok đã duyệt có liên kết và chọn **Tạo chiến dịch từ bài đã duyệt**. Dùng bài độc lập, chưa có lịch, ngoài bộ nội dung và quy trình nhóm. Chọn giờ Facebook theo đồng hồ thiết bị rồi bấm **Tạo và giao 3 nhiệm vụ**. TikTok và YouTube Shorts dự kiến cùng giờ vào hai ngày kế tiếp.

Ứng dụng giữ nguyên bài đã duyệt. Ba bản mới dùng mẫu theo thông tin sản phẩm trong kho. Bạn cần chỉnh và duyệt từng bản. Trong **Marketing → Nhiệm vụ trong chiến dịch**, mở nhiệm vụ bán hàng, chọn **Xem nháp · Tư vấn khách hàng**, duyệt rồi **Thử tư vấn từ bài này**. Các nhiệm vụ dùng chung mã chiến dịch. Thao tác này không tạo lịch, chi tiền, gửi tin hay đăng bài.

## Giao viết nội dung từ điện thoại

Sau khi duyệt vào kho trong **Săn hàng**, mở **Giao viết nội dung** và chọn bài Facebook hoặc kịch bản TikTok. Bạn cũng có thể giao từ **Kho** với sản phẩm có liên kết và không phải mẫu. Ứng dụng dùng mẫu cục bộ, lưu nhiệm vụ và lịch sử nhân viên, rồi mở bản nháp trong Xưởng nội dung. Nếu đã có bản nháp chưa duyệt cùng định dạng và khớp thông tin sản phẩm, ứng dụng mở lại để giữ các chỉnh sửa.

Trong **Văn phòng AI**, mở nhiệm vụ soạn bài để xem lại bản nháp. Hoàn thành nhiệm vụ chỉ có nghĩa là đã soạn xong. Cần kiểm tra giá, nguồn và duyệt riêng trong Xưởng nội dung. Không tự đăng, không tự tạo liên kết tiếp thị.

## Chọn sản phẩm tăng lượt bán

Trong **Săn hàng**, bấm **Tìm hàng**. Khi nguồn có dữ liệu bán hai tuần liên tiếp và kỳ cuối kết thúc trong 7 ngày qua, ứng dụng chọn tối đa ba sản phẩm từ kết quả đã lọc. Tuần đầu cần ít nhất 10 lượt, tuần sau tăng ít nhất 5 lượt và 10%. Sản phẩm cần đạt từ 4,5/5 và có hoa hồng dương để được đề xuất. Nếu thiếu điểm hoặc tỷ lệ, sản phẩm chỉ vào nhóm cần kiểm tra. Trong mỗi nhóm, ưu tiên số lượt tăng thêm, rồi hoa hồng ước tính theo giá niêm yết và điểm đánh giá. Bấm **So sánh hai sản phẩm tăng lượt bán** để xem hai mục đầu tiên cạnh nhau. Kiểm tra lại kỳ bán, phân loại, quyền nhận hoa hồng và liên kết trước khi tiếp thị.

## Giá giảm đáng xem hôm nay

Trong **Săn hàng**, tìm lại cùng sản phẩm từ cùng nguồn vào các ngày khác nhau. Khi có giá hôm nay và ít nhất 3 ngày trong 7 ngày trước, ứng dụng chọn tối đa 3 sản phẩm có giá thấp hơn mọi mốc trong tuần trước đó và giảm ít nhất 5% so với trung vị các ngày đã ghi. Ưu tiên lượt bán tăng theo tuần rồi xét mức giảm. Bỏ qua điểm dưới 4,5, số bán theo tuần mới nhất giảm hoặc ưu đãi đã hết hạn. Bấm **Đối chiếu giá** để mở lịch sử. Kiểm tra phân loại, phí và hoa hồng trên sàn trước khi quảng bá.

## Lịch sử giá tự động trên điện thoại

Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), chọn sàn và bấm **Tìm hàng**. Khi đọc được sản phẩm hợp lệ trực tuyến, mở **Lịch sử giá** trên thẻ kết quả để xem giá và số đã bán nếu nguồn có cung cấp. Tìm lại cùng sản phẩm từ cùng nguồn vào những ngày sau để so sánh. Ứng dụng không chạy khi đóng trang.

Nguồn hỗ trợ gồm trang công khai Shopee và Lazada nếu trình duyệt đọc được, API Shopee đã kết nối và danh mục URL đã kết nối của Shopee, Lazada hoặc TikTok Shop. Tệp nhập, nội dung dán và bản lưu Safari không tạo mốc trực tuyến. Lượt bán hiển thị không tự động được coi là doanh số ngày.

Mỗi ngày giữ lần đọc cuối theo giờ Việt Nam. Danh mục có thời điểm cập nhật thì dùng thời điểm đó và bỏ qua mốc tương lai hoặc cũ hơn 24 giờ. Khi ghi, ứng dụng giữ tối đa 21 ngày và 5.500 chuỗi trên trình duyệt hiện tại. Lịch sử này không nằm trong bản sao lưu kho. Chọn **Xóa mốc tự động** dưới kết quả để xóa lịch sử giá và bộ đếm của các sàn, giữ nguyên kho và các mốc nhập từ tệp.

## Đối chiếu giá và lượt bán Shopee trên điện thoại

Mở [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate) → **Theo dõi lượt bán theo tuần**. Lưu ba tệp CSV hoặc JSON có giá và tổng lượt bán tích lũy, mỗi tệp chốt cách nhau 7 ngày. Khi có sản phẩm đạt tiêu chí tăng, mở **Đối chiếu giá và lượt bán** để lọc theo biến động giá và xem trang sản phẩm gốc.

Phân tích chạy trên điện thoại, chưa cần đăng nhập. Bạn cần có [tệp phù hợp](SHOPEE.md). Giá thấp nhất có thể thuộc các phân loại khác nhau. Ba lần quan sát chưa đủ để xác định nguyên nhân tăng lượt bán.

## Tìm theo ba chủ đề công khai trên điện thoại

Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), chọn **Shopee**, **Lazada** hoặc **Cả hai**. Khi chưa nối danh mục của sàn đã chọn và chưa bật API riêng, để trống yêu cầu rồi chạm **Tìm hàng**. Có thể chỉ nhập ngân sách, ví dụ “dưới 500k”. Nếu đã biết tên hàng, nhập trực tiếp để tìm theo tên.

Ứng dụng chọn tối đa ba chủ đề có mức tăng lượt đọc Wikipedia tiếng Việt cao nhất trong danh sách theo dõi đủ dữ liệu, rồi thử đọc tối đa ba trang tìm kiếm mỗi sàn. Chạm tên chủ đề để lọc kết quả trên thiết bị. Số trong ngoặc đếm sản phẩm mới sau khi lọc và bỏ trùng. Sản phẩm trùng chỉ tính vào chủ đề phù hợp đầu tiên. Lượt đọc phản ánh mức quan tâm đến chủ đề, chưa chứng minh sản phẩm bán chạy hay có hoa hồng.

Nếu một trang bị chặn, kết quả từ các trang đọc được vẫn hiển thị. Khi đã có chủ đề, bạn có thể mở liên kết tìm kiếm tương ứng trên sàn, dùng bản lưu Safari hoặc dán sản phẩm. Nếu không đọc được Wikipedia, nhập tên hàng để bỏ qua bước dò chủ đề.

## Tra đúng sản phẩm Shopee trên điện thoại

Mở [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate) → **Tra đúng sản phẩm Shopee**. Nhập mã dạng `SH-12-34` (ví dụ định dạng) hoặc URL đầy đủ. Nếu chỉ có link rút gọn, mở trên Shopee và sao chép địa chỉ dài.

- Chưa kết nối API thì chọn **Tra mã trong tệp Shopee** hoặc dùng danh mục Shopee đã kết nối. Ứng dụng đối chiếu dữ liệu có trong nguồn đã chọn.
- Đã có quyền Open API thì cập nhật [máy chủ riêng](SHOPEE.md), ghép nối, kiểm tra quyền đọc và chọn **Tra mã qua API Shopee**. Kiểm tra phân loại, giá và điều kiện tiếp thị trước khi duyệt vào kho.

## Bảng điều hành trên điện thoại

- **Tổng quan → Hôm nay** gom hẹn khách, lịch chưa chạy đến hết ngày trên thiết bị, nhiệm vụ mở và bản nháp chưa duyệt. Chạm một mục để xử lý.
- **[Duyệt lịch](https://becam131618.github.io/Smart-ai-smerece/#duyet-lich)** lọc theo ngày, kênh và trạng thái. Mở **Xem bài và duyệt**, kiểm tra nội dung và liên kết trước khi duyệt từng lịch mô phỏng. Khi nguồn có lỗi, bài đã đổi hoặc lịch đến hạn, mở mục liên quan để kiểm tra và sửa. Có thể vào từ **Lịch đăng bài**.
- **Bàn giao** hiển thị các quy trình sản phẩm chưa hoàn tất. Mở sản phẩm để đọc kết quả của nhân viên hiện tại, duyệt chuyển sang bước kế tiếp hoặc mở quy trình để phản hồi. Khi nhân viên tạm dừng hoặc sản phẩm thay đổi, kiểm tra lại trước khi tiếp tục.

Các bước dùng dữ liệu trên thiết bị và quy tắc cục bộ. Không có nhân viên chạy nền trên máy chủ và không đăng bài thật.

## Đổi giờ khi duyệt lại bài trên điện thoại

Sau khi sửa liên kết nguồn và duyệt lại bài, lịch đã đến hạn hiển thị ô **Giờ đăng mới**. Với lịch chưa đến hạn, chọn **Đổi giờ đăng** nếu cần. Nhập giờ theo thiết bị hoặc bấm **Gợi ý giờ trống**. Chọn **Lưu giờ mới và xem lại**, kiểm tra nội dung rồi **Duyệt lịch**.

Ứng dụng tìm phút trống trên cùng kênh sau ít nhất 15 phút. Nếu vượt hạn ưu đãi hoặc giá đã lưu, ứng dụng thử phút trống sớm nhất kể từ phút tiếp theo. Đây là gợi ý theo lịch cục bộ, chưa dự báo hiệu quả kinh doanh. Lịch chỉ chạy mô phỏng.

## Tiếp tục lịch sau khi đổi liên kết

Trong **Cảnh báo kinh doanh → Nguồn hàng**, chạm **Duyệt lại bài sau khi đổi nguồn**. Kiểm tra nội dung và đối chiếu sản phẩm trên sàn trước khi duyệt. Dưới bài đã duyệt, tìm đúng kênh và giờ, bấm **Cập nhật lịch cũ và xem lại**. Kiểm tra lần cuối rồi chọn **Duyệt lịch**. Mỗi lịch mô phỏng cần duyệt riêng. Không đăng bài thật.

Nếu đóng trang giữa chừng, mở lại cảnh báo để tiếp tục. Khi thông tin nguồn có vấn đề, kiểm tra lại trước khi khôi phục.

## Sửa liên kết nguồn trên điện thoại

Mở [Cảnh báo kinh doanh](https://becam131618.github.io/Smart-ai-smerece/#canh-bao) → **Nguồn hàng** → **Thử lại nguồn lỗi**. Chạm mã sản phẩm bị lỗi rồi chọn **Sửa liên kết nguồn**. Dán đường dẫn HTTPS đầy đủ của cùng sản phẩm Shopee hoặc Lazada và bấm **Kiểm tra liên kết mới**. Nếu sàn hạn chế truy cập, có thể chọn bản lưu trang Safari mới để đối chiếu mã. Bản lưu không xác nhận được liên kết đang hoạt động.

Kiểm tra tên, ảnh, giá, nhà bán và phân loại trước khi bấm **Xác nhận đổi liên kết**. Ứng dụng giữ giá kho và liên kết tiếp thị. Nếu bản nháp đổi đường dẫn mua hàng, hãy duyệt lại và sửa lịch chưa chạy. Nếu giá nguồn khác giá kho, kiểm tra lại giá trước khi tiếp tục.

## Hiểu lỗi nguồn Shopee và Lazada

Mở [Cảnh báo kinh doanh](https://becam131618.github.io/Smart-ai-smerece/#canh-bao) → **Nguồn hàng** → **Thử lại nguồn lỗi**. Chạm mã sản phẩm để xem thời điểm lỗi, hướng xử lý và liên kết đến sàn. Nếu chỉ có một nguồn lỗi, hướng dẫn tự mở.

- **Giới hạn lượt đọc** — Chờ rồi thử lại riêng sản phẩm đó.
- **Không tìm thấy trang** hoặc **mã không khớp** — Mở trang gốc, đối chiếu mã, cửa hàng và phân loại với kho.
- **Thiếu dữ liệu** — Đợi trang công khai hiện đủ tên, ảnh và giá. Mở **Cách lưu trang trên iPhone** để dùng bản lưu Safari.
- **Không đọc được trang trực tiếp** — Trình duyệt có thể ẩn mã HTTP. Kiểm tra kết nối và mở sản phẩm gốc. Lỗi này chưa đủ để xác định sàn từ chối truy cập.

Chỉ mã phân loại lỗi được bổ sung vào bản sao lưu. Lỗi truy cập không xác nhận sản phẩm hết hàng.

## Thử lại nguồn lỗi trên điện thoại

1. Khi kiểm tra nguồn công khai trong Lịch đăng bài bị lỗi, mở [Cảnh báo kinh doanh](https://becam131618.github.io/Smart-ai-smerece/#canh-bao) và chọn **Nguồn hàng**.
2. Trong **Thử lại nguồn lỗi**, giữ lựa chọn tất cả hoặc chọn một sản phẩm rồi bấm **Thử lại**. Giữ trang mở đến khi có kết quả. Nếu sàn vẫn chặn, có thể chọn tối đa 5 bản lưu Safari mới.
3. Chạm kết quả để xem lịch của sản phẩm. Đọc được đúng mã sẽ xóa lỗi truy cập. Nếu giá khác kho, hết hàng hoặc hết hạn, cảnh báo tương ứng vẫn còn và các lịch bị ảnh hưởng cần duyệt lại.

Danh sách chỉ gồm liên kết Shopee và Lazada đầy đủ từng đọc lỗi trực tiếp từ lịch chưa chạy trên thiết bị này. Tệp thiếu sản phẩm không tạo lỗi truy cập. Ứng dụng giữ kết quả cũ nếu đọc thất bại và không tự thử lại trong nền.

## Kiểm tra nhiều sản phẩm trong lịch

Mở [Lịch đăng bài](https://becam131618.github.io/Smart-ai-smerece/#lich-dang). Khi có ít nhất hai sản phẩm Shopee hoặc Lazada có liên kết đầy đủ trong các lịch chưa chạy, bấm nút ghi số sản phẩm trong mục **Kiểm tra hàng loạt**. Ứng dụng đọc lần lượt theo giờ đăng gần nhất và dùng chung kết quả cho các lịch trùng sản phẩm. Giữ trang mở đến khi có kết quả hoặc chọn **Dừng sau trang hiện tại** để lưu phần đã đọc.

Nếu sàn chặn truy cập, chọn 1–5 bản lưu Safari mới, tổng tối đa 30 MB. Chạm từng kết quả để xem chi tiết. Mã thiếu, giá mâu thuẫn giữa các tệp hoặc lỗi truy cập sẽ giữ kết quả trước đó. Khi phát hiện giá khác kho, hết hàng hoặc hết hạn, ứng dụng hủy duyệt lịch liên quan. Kiểm tra lại phân loại và duyệt lại thủ công. Không tự sửa kho hoặc đăng bài.

## Cảnh báo kinh doanh trên điện thoại

Mở [Cảnh báo kinh doanh](https://becam131618.github.io/Smart-ai-smerece/#canh-bao) hoặc chạm biểu tượng chuông rồi chọn **Cảnh báo kinh doanh**.

- **Nguồn hàng** gom các lịch theo sản phẩm Shopee và Lazada. Chạm một mục để mở đúng sản phẩm và đọc lại nguồn. Cảnh báo hết hàng, lệch giá hoặc hết hạn được ưu tiên. Lời nhắc đọc lại bản lưu, kiểm tra tồn kho chưa rõ hoặc nguồn chưa đọc hôm nay không tự hủy duyệt.
- **Lịch đăng** mở đúng bài quá hạn hoặc đến giờ trong 24 giờ tới, cùng những lịch cần lập lại. Lịch bị chặn do nguồn được xử lý trong mục Nguồn hàng.
- **Công việc** mở hẹn khách, kết quả cần xử lý và kế hoạch đến hạn. **Đối soát** mở đơn hoặc báo cáo liên quan.

Cảnh báo dựa trên dữ liệu đã lưu và giờ thiết bị. Ứng dụng không tự quét sàn hay gửi thông báo ngoài trình duyệt.

## Rà soát lịch đăng trên điện thoại

1. Mở [Lịch đăng bài](https://becam131618.github.io/Smart-ai-smerece/#lich-dang). Nếu có lịch chưa chạy của sản phẩm có URL Shopee hoặc Lazada, chọn sản phẩm trong **Rà soát nguồn trước khi đăng**.
2. Bấm **Kiểm tra lại các lịch** hoặc chọn bản lưu Safari mới. Kết quả dùng cho mọi lịch chưa chạy của sản phẩm, kể cả kênh hoặc ngày đang ẩn. Nếu đọc thất bại, kết quả cũ được giữ nguyên.
3. Khi đọc thấy giá khác kho, hết hàng hoặc hết hạn, ứng dụng hủy duyệt lịch bị ảnh hưởng. Đối chiếu phân loại, cập nhật kho và bài gốc nếu cần. Đọc lại nguồn rồi duyệt lại lịch.

Ứng dụng so hạn đã biết với giờ đăng đã chọn và thời điểm chạy mô phỏng. Chỉ đọc nguồn khi bạn yêu cầu. Thời gian đọc bản lưu khác với thời điểm lưu trang. Không tự đăng lên mạng xã hội.

## Kiểm tra nguồn trước khi duyệt nội dung

1. Mở nháp trong [Xưởng nội dung](https://becam131618.github.io/Smart-ai-smerece/#noi-dung) hoặc xem bài tại bảng điều phối đội AI.
2. Với sản phẩm Shopee hoặc Lazada có đường dẫn đầy đủ, bấm **Đọc lại trang sản phẩm** hoặc chọn bản lưu Safari mới. Ứng dụng chỉ đọc trang công khai. Bản lưu phản ánh thời điểm lưu, có thể đã cũ.
3. Nếu nguồn báo hết hàng, giá khác kho hoặc hết hạn, kiểm tra lại đúng phân loại, cập nhật kho và tạo lại bài khi cần. Hạn giá trên trang và hạn ưu đãi đã lưu được kiểm tra riêng với giờ đăng dự kiến.
4. Mở trang gốc để đối chiếu và đánh dấu xác nhận trước khi duyệt. Nếu không đọc được trang, bạn có thể tự kiểm tra. Xác nhận có hiệu lực 5 phút. Kết quả đọc chỉ giữ khi đang mở bản nháp. Không tự cập nhật kho hay đăng bài.

## Giao việc sau khi nhập kho

Nếu chỉ chọn lưu kho khi duyệt báo cáo, mở [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong) trên cùng trình duyệt. Trong **Đã nhập kho**, chạm vào sản phẩm, đối chiếu giá và phân loại trên sàn, chọn giờ dự kiến rồi bấm **Tạo 4 bản nháp và giao việc**. Nếu giá sai, cập nhật kho trước khi giao.

Hai nhiệm vụ Nội dung và Marketing cùng liên kết về chiến dịch. Bản nháp theo mẫu cần duyệt riêng. Không tự đăng bài hay xác nhận hoa hồng.

## Từ kết quả công khai đến Văn phòng AI

1. Trong [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), tìm trên trang công khai Shopee hoặc Lazada, dán sản phẩm hoặc đọc bản lưu Safari.
2. Xem **Ưu tiên nghiên cứu**. Ứng dụng chọn tối đa 3 sản phẩm ngoài kho từ kết quả đang lọc. Đầu tiên xét lượt bán tăng đủ ngưỡng, xếp mức tăng tuyệt đối lớn hơn trước. Tiếp theo xét điểm từ 4,5/5 kèm ít nhất 20 đánh giá. Sản phẩm có điểm thấp hơn hoặc lượt bán giảm trong kỳ gần đây không vào nhóm này. Chỉ có giá thấp hoặc tổng đã bán cao chưa đủ để đề xuất.
3. Các mục mới được chọn sẵn. Bỏ chọn mục không cần rồi chạm **Giao nghiên cứu**. Mỗi mục tạo một báo cáo chờ duyệt cho nhân viên nghiên cứu thị trường. Chạm **Mở nhiệm vụ đã giao** để xem nguồn và báo cáo. Thao tác này rời danh sách kết quả tạm.

Ứng dụng áp dụng quy tắc trên thiết bị, không tự xác minh hoa hồng, nhập kho hay đăng bài. Nhiệm vụ đang mở được giữ nguyên. Kiểm thử với trang giả lập bằng `python tests/research_picks.py` trên cổng 4173.

## Theo dõi giá công khai trên iPhone

1. Vào [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang). Tìm trên Shopee hoặc Lazada, dán liên kết đầy đủ hoặc đọc bản lưu Safari. Chọn **Theo dõi giá** trên sản phẩm ngoài kho.
2. Mở **Giá đang theo dõi** ở đầu ô tìm kiếm. Chạm **Kiểm tra lại giá cả danh sách** để đọc tối đa 5 trang công khai, không dùng API Affiliate. Mỗi mã có kết quả riêng, gồm chênh lệch so với giá lúc lưu, hết hàng nếu nguồn công bố hoặc chưa đọc được.
3. Nếu trình duyệt chặn trang, mở liên kết trong danh sách rồi dùng **Đọc nhiều sản phẩm từ Safari**. Khi khớp mã, thẻ sản phẩm và báo cáo nghiên cứu ghi chênh lệch so với mốc. Kiểm tra phân loại và ngày của trang đã lưu trước khi quyết định.

Mốc giữ nguyên đến khi chọn **Bỏ theo dõi**. Muốn đổi mốc, bỏ rồi lưu lại với giá đã kiểm tra. Không tự quét nền. Giá, mã, tên, nhóm hàng, URL sản phẩm, địa chỉ ảnh và thời điểm lưu được giữ trong IndexedDB riêng của trình duyệt. Danh sách không nằm trong sao lưu kho. Ảnh vẫn cần mạng để tải từ nguồn. Có thể thử bằng `python tests/price_pins.py` với phản hồi mô phỏng trên cổng 4173.

## Kết nối Shopee trên điện thoại qua HTTPS

Tại [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate), mục 4, có thể ghép nối với [máy chủ HTTPS riêng](GATEWAY.md). Cần quyền Open API và máy chủ đang chạy. Chỉ nhập mã ghép nối trên giao diện. Khóa Shopee ở máy chủ. Nếu máy chủ chạy độc lập, laptop có thể tắt.

## Tìm hàng qua Shopee Affiliate trên bản riêng

1. Trên bản riêng đã cấu hình máy chủ và quyền Open API, mở **Shopee Affiliate**, bật tìm qua Shopee và kiểm tra quyền đọc. Trên điện thoại cần ghép nối với máy chủ riêng. Không nhập khóa bí mật trên giao diện.
2. Trong **Săn hàng**, chọn riêng **Shopee** rồi chạm **Tìm hàng**. Để trống để hỏi API tối đa 50 ưu đãi hoặc nhập “tai nghe dưới 500k hoa hồng từ 10%”. Máy chủ nhận từ khóa đã tách. Ứng dụng lọc giá và hoa hồng trên thiết bị, đồng thời xét danh mục và mốc Shopee đã lưu.
3. Kiểm tra dòng nguồn kết quả. Nếu API lỗi, cảnh báo vẫn hiển thị khi có dữ liệu từ danh mục. Chỉ dùng **Tìm hàng tăng lượt bán** khi có dữ liệu theo tuần hoặc đủ mốc so sánh. Một lần đọc bộ đếm chưa xác nhận tăng trưởng.

**Cả hai** dùng trang công khai và danh mục theo sàn. **Tổng hợp** giữ cách tìm đa nguồn trước đây. GitHub Pages là bản tĩnh, cần ghép nối máy chủ để dùng API. Các luồng đọc trang công khai, liên kết và bản lưu Safari vẫn dùng được khi chưa bật Affiliate, tùy khả năng truy cập trang. Kiểm tra bằng `python tests/shopee_api.py` với máy chủ mô phỏng.

## Đọc nhiều trang Shopee và Lazada trên iPhone

1. Mở trang tìm kiếm công khai trên Safari, cuộn để tải ảnh và giá. Chọn **Chia sẻ → Tùy chọn → Lưu trữ web → Lưu vào Tệp** nếu trình duyệt hỗ trợ.
2. Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang). Chọn **Cả hai** hoặc một sàn, nhập tiêu chí như “tai nghe dưới 200k” hoặc để trống.
3. Chạm **Đọc nhiều sản phẩm từ Safari**. Chọn 1–5 tệp WebArchive hoặc HTML, tổng tối đa 30 MB. Cũng có thể dán vùng đã sao chép chứa ảnh, tên, giá và liên kết đầy đủ nếu trình duyệt giữ định dạng HTML.
4. Xem cảnh báo theo thứ tự tệp, lọc lại hoặc giao nghiên cứu trong Văn phòng AI. Giữa các trang cùng đợt, ứng dụng gộp sản phẩm cùng mã và giá, loại mã có giá mâu thuẫn hoặc được báo hết hàng.

Trang được đọc tạm trên thiết bị. Ảnh hiển thị từ địa chỉ nguồn, cần mạng để tải. Bản lưu có thể thiếu sản phẩm chưa tải hoặc chứa giá cũ. Không suy ra hoa hồng từ trang công khai. Kiểm thử với trang giả lập bằng `python tests/local_pages.py` trên cổng 4173.

## Tìm theo danh mục của sàn đã chọn

1. Vào [Nguồn sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san) để lưu tệp hoặc URL danh mục được phép dùng. Tệp là bản chụp tại thời điểm nhập. URL được tải lại khi quét danh mục.
2. Trong [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), chọn **Shopee**, **Lazada** hoặc **Cả hai**. Khi đã có danh mục phù hợp, để trống rồi chạm **Tìm hàng** để quét danh mục. Thử “tai nghe lượt bán tăng, hoa hồng từ 5%” để chỉ lấy sản phẩm đủ số liệu. Nếu chỉ có một danh mục khi chọn cả hai, ứng dụng báo rõ sàn còn thiếu.
3. Với tên hàng thông thường, ứng dụng thử trang công khai trước. Nếu không đọc được trang nào, ứng dụng tự chuyển sang danh mục đã nối của sàn đã chọn và giữ giới hạn giá. Khi một trang trả kết quả, ứng dụng giữ kết quả công khai riêng. Khi dán liên kết sản phẩm, ứng dụng luôn đối chiếu đúng mã.

Kiểm thử bằng `python tests/quick_catalog.py` với URL danh mục mô phỏng và máy chủ cổng 4173.

## Dán liên kết ở ô tìm hàng trên iPhone

1. Sao chép nội dung chia sẻ chứa một liên kết sản phẩm Shopee hoặc Lazada. Dán vào ô **Yêu cầu tìm hàng** trong [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang). Kiểm tra tên sàn trên nút trước khi đọc.
2. Với liên kết rút gọn như `vn.shp.ee`, mở trang bằng Safari và dán lại địa chỉ đầy đủ sau khi chuyển trang. Ứng dụng không tự theo chuyển hướng.
3. Nhấn **Đọc sản phẩm Shopee** hoặc **Đọc sản phẩm Lazada**. Nếu trình duyệt chặn đọc, lưu trang chi tiết công khai trong Safari rồi chọn **Đối chiếu bản lưu**. Ứng dụng chỉ giữ mục khớp mã. Không cần chọn ảnh trong thư viện.

Chỉ dùng đường dẫn gốc đã bỏ tham số để nghiên cứu. Liên kết này không dùng để ghi nhận hoa hồng. Kiểm thử giao diện bằng `python tests/public_link.py` trên cổng 4173 với trang mô phỏng.

## Đối chiếu lượt bán ngay khi tìm trên sàn

Trong [Nguồn sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), lưu tệp Shopee hoặc Lazada có số bán hai tuần. Có thể dùng ba mốc tổng bán Shopee cách nhau 7 ngày. Trở lại **Săn hàng**, chọn sàn, tìm và chạm **Lượt bán tăng**. Chạm **Nghiên cứu** để xem nguồn, kỳ so sánh và giao báo cáo.

Ứng dụng khớp mã shop và mã hàng Shopee hoặc mã hàng kèm phân loại Lazada trong liên kết. Chỉ dùng kỳ mới nhất đã kết thúc trong 7 ngày qua theo giờ Việt Nam. Nếu số liệu cùng kỳ mâu thuẫn, ứng dụng bỏ qua và cảnh báo. Ngưỡng tăng yêu cầu tuần trước từ 10 lượt, tuần sau tăng ít nhất 5 lượt và 10%. Mặt hàng dưới 4,5 sao kèm số đánh giá vẫn xếp cuối.

Khi đọc thành công, tìm công khai không tải lại URL đối tác và không lấy giá hay hoa hồng từ tệp. Nếu chưa có tệp hoặc mốc phù hợp, vẫn xem được sản phẩm mà trang cho phép đọc. Chạy thử bằng `python tests/public_evidence.py` với dữ liệu giả lập trên cổng 4173.

## Tìm hàng nhanh trên điện thoại

1. Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), chọn **Shopee**, **Lazada** hoặc **Cả hai**. Trình duyệt nhớ lựa chọn nếu cho phép lưu cục bộ. **Tổng hợp** là mặc định và giữ luồng sử dụng các nguồn đã cấu hình.
2. Nhập “tai nghe dưới 200k” hoặc để trống rồi chạm **Tìm hàng**. Với từ khóa cụ thể, chỉ tên mặt hàng được gửi tới sàn đã chọn. Ngân sách được lọc trên thiết bị.
3. Khi chưa có từ khóa và chưa có danh mục phù hợp, ứng dụng thử đọc lượt xem 40 chủ đề hàng hóa trên Wikipedia tiếng Việt. Chỉ xét chủ đề có đủ 14 ngày dữ liệu, tuần trước từ 30 lượt đọc, tuần sau tăng tối thiểu 10 lượt và 10%. Ứng dụng chọn chủ đề có tỷ lệ tăng cao nhất để thử tìm trên sàn. Mức quan tâm này chưa chứng minh doanh số. Nếu thiếu dữ liệu, hãy nhập tên mặt hàng.
4. Nếu nguồn công khai không đọc được, mở liên kết kết quả trên sàn hoặc chọn **Dùng bản lưu Safari hoặc dán sản phẩm**. Khi có dữ liệu, chạm **Nghiên cứu** để xem lý do và giao việc. Dùng **Tổng hợp** với nguồn có số liệu theo tuần hoặc hoa hồng để lọc theo các tiêu chí đó.

Truy cập trực tiếp còn phụ thuộc chính sách của trang nguồn và trình duyệt. Kiểm thử mô phỏng bằng `python tests/quick_hunt.py` trên cổng 4173.

## Thử một sản phẩm trên điện thoại

1. Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), chọn Shopee hoặc Lazada, mở **Thử … không cần Affiliate** → **Thử một liên kết**.
2. Dán đường dẫn HTTPS. Với link ngắn, chọn **Mở sản phẩm** và dùng Safari để sao chép địa chỉ đầy đủ sau khi chuyển trang. Dán lại địa chỉ chứa mã sản phẩm.
3. Chọn **Đọc đúng sản phẩm này**. Ứng dụng thử đọc trang gốc, không kèm thông tin đăng nhập hay tham số tiếp thị. Nếu trình duyệt không cho phép, chọn **Đối chiếu bản lưu với liên kết** rồi chọn tệp HTML hoặc WebArchive đã lưu. Không dùng trang tài khoản.
4. Kiểm tra lại giá và phân loại tại sàn. Chỉ kết quả có mã khớp mới được chuyển sang nghiên cứu. Sàn có thể yêu cầu đăng nhập hoặc không cung cấp đủ thông tin. Kiểm thử với phản hồi mô phỏng bằng `python tests/public_link.py` trên cổng 4173.

## Dán nhiều sản phẩm từ trang công khai

Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), chọn Shopee hoặc Lazada rồi mở **Thử … không cần Affiliate**. Trong Safari, sao chép vùng kết quả có liên kết đầy đủ, ảnh gốc, tên và giá. Trở lại ứng dụng, chọn **Dán nhiều sản phẩm** và nhấn giữ ô nhập để dán. Ứng dụng xử lý tối đa 2 MB trên máy, tải ảnh nguồn và chuyển các mục hợp lệ sang danh sách nghiên cứu.

Tùy trang và trình duyệt, bản sao có thể chỉ chứa chữ, ảnh riêng lẻ hoặc liên kết rút gọn. Nếu thiếu dữ liệu, dùng bản lưu Safari như hướng dẫn bên dưới. Chỉ sao chép thông tin công khai được phép sử dụng. Nhãn “Nội dung đã dán” cho biết xuất xứ dữ liệu. Cần kiểm tra lại giá và tình trạng hàng tại sàn.

Chạy `python tests/public_paste.py` với Chromium và Playwright sau khi chạy bản dựng ở cổng 4173 để kiểm tra sự kiện dán mô phỏng.

## Kiểm tra sản phẩm đang quảng cáo

1. Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), chọn Shopee hoặc Lazada, thử đọc trang công khai hoặc chọn bản lưu Safari mới. Nếu sản phẩm có trong kho, ứng dụng đối chiếu mã sàn trước khi lọc danh sách sản phẩm mới.
2. Xem **Kho cần đối chiếu** phía trên kết quả. Sản phẩm có bản nháp hoặc lịch đã duyệt được ưu tiên. Kiểm tra giá, phân loại và tình trạng bán trên trang gốc. Một kết quả vắng mặt không chứng minh sản phẩm hết hàng. Chỉ trạng thái hết hàng hoặc ngừng bán được ghi rõ trong dữ liệu có cấu trúc mới tạo cảnh báo tồn kho.
3. Nếu giá nguồn đúng với phân loại trong kho, chạm **Xác nhận giá nguồn và cập nhật kho**. Bạn cũng có thể giữ giá và bỏ duyệt nội dung. Cả hai thao tác đều cần xác nhận và sẽ bỏ duyệt bản nháp cùng lịch chưa hoàn thành của mã đó. Nội dung cũ và lịch đã hoàn thành được giữ để đối chiếu.
4. Mở chiến dịch hoặc bản nháp để rà soát và duyệt lại. Không có thay đổi nào được gửi đến sàn hoặc mạng xã hội.

Cảnh báo chỉ phản ánh lần đọc hiện tại. Bản lưu có thể cũ. Kiểm tra liên kết dựa trên mã, sàn, phân loại và thời hạn đã biết. Ứng dụng chưa kiểm tra được trang đích có truy cập được hay không.

## Nhập kho từ báo cáo Shopee hoặc Lazada trên điện thoại

1. Vào [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong), mở nhiệm vụ nghiên cứu sản phẩm công khai. Chọn **Đối chiếu nguồn sản phẩm** để kiểm tra ảnh, mã, nhà bán, phân loại và giá tại sàn.
2. Trở lại nhiệm vụ, mở **Duyệt báo cáo và nhập kho**. Nhập giá bằng đồng, ví dụ `225000`. Điền nhà bán và phân loại nếu có, rồi xác nhận đã kiểm tra. Thay đổi thông tin sẽ bỏ dấu xác nhận. Giá ban đầu vẫn nằm trong báo cáo.
3. Chọn **Duyệt và lưu vào kho**. Nếu muốn chuẩn bị chiến dịch ngay, bật **Giao thêm cho Nội dung và Marketing**, chọn giờ dự kiến rồi chọn **Duyệt, lưu kho và giao việc**. Ứng dụng tạo 4 bản nháp theo mẫu, kế hoạch 3 ngày và 2 nhiệm vụ chờ duyệt. Chưa đăng bài, gửi tin, đặt lịch hoặc chi tiền.

Giá do bạn đối chiếu thủ công. Ứng dụng lưu ảnh và liên kết gốc, chưa xác minh hoa hồng. Chức năng này dùng được với nhiệm vụ nghiên cứu công khai đã lưu từ 8.14.0. Nếu sửa báo cáo, hãy lưu nhiệm vụ và mở lại trước khi nhập kho.

## Nghiên cứu sản phẩm công khai

Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), thử tìm Shopee hoặc Lazada hoặc đọc bản lưu Safari. Trong danh sách kết quả, chạm **Nghiên cứu** dưới ảnh sản phẩm để xem căn cứ, dữ liệu còn thiếu và các mục nên kiểm tra.

- Quy tắc cục bộ ưu tiên xem phản hồi khi điểm từ 4,5/5 và có ít nhất 20 đánh giá. Đây là ngưỡng sàng lọc của ứng dụng. Điểm dưới 4,5 được xếp sau. Ứng dụng chỉ dùng điểm kèm số đánh giá trong dữ liệu có cấu trúc của sản phẩm. Tổng đã bán không cho biết tốc độ bán.
- Chạm **Giao nghiên cứu** để lưu nhiệm vụ, báo cáo chờ duyệt và lịch sử cho nhân viên nghiên cứu. Mở báo cáo trong Văn phòng AI để đối chiếu link gốc, thêm nhận xét và xét duyệt. Khi rời Săn hàng, danh sách tạm có thể mất. Báo cáo đã lưu giữ thông tin tại lúc giao việc, không tự cập nhật giá.
- Nút **Lưu nhiệm vụ** chỉ cập nhật báo cáo. Để nhập kho, dùng phần **Duyệt báo cáo và nhập kho** hoặc **Duyệt vào kho** từ kết quả Săn hàng.

## Tìm và so sánh hai sàn trên điện thoại

Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san) → Shopee → **Thử Shopee không cần Affiliate**. Nhập “tai nghe dưới 500k” rồi chọn **Tìm trên Shopee và Lazada**. Ứng dụng gửi từ khóa hàng hóa và lọc ngân sách trên thiết bị. Nếu một sàn không đọc được, xem thông báo bên cạnh kết quả còn lại.

Nếu trình duyệt bị chặn, mở từng liên kết kết quả, lưu hai trang công khai như hướng dẫn bên dưới rồi chọn **So sánh hai bản lưu Safari**. Dùng ô Yêu cầu tìm hàng để lọc lại danh sách vừa đọc. Chọn **So sánh hai mức giá** để đối chiếu hai sản phẩm giá thấp nhất, mỗi sàn một sản phẩm ngoài kho, trong kết quả lọc. Kiểm tra mẫu, phân loại, thời điểm lưu và phí vận chuyển trước khi duyệt. Hai sản phẩm có thể khác nhau. Giá thấp không xác nhận tăng trưởng.

## Thử Shopee hoặc Lazada trên điện thoại

1. Vào [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), chọn sàn, mở **Thử … không cần Affiliate**. Nhập từ khóa rồi chọn **Thử đọc trang công khai**. Trình duyệt gửi yêu cầu tìm kiếm không kèm thông tin đăng nhập.
2. Nếu sàn chặn đọc chéo trang hoặc chỉ trả khung trống, chọn **Mở kết quả**. Trong Safari, khi ảnh và giá đã hiện, dùng Chia sẻ → Tùy chọn → Kho lưu trữ web (nếu có) → Lưu vào Tệp. Chọn **Đọc bản lưu**. Chỉ dùng trang công khai được phép đọc. Sàn có thể yêu cầu đăng nhập mua sắm. Không lưu trang tài khoản.
3. Ứng dụng đọc tối đa 1.000 mục có mã, tên, ảnh nguồn và giá rõ ràng. Kết quả tạm thời không thay danh mục. Đối chiếu sản phẩm, giá và phân loại trước khi duyệt vào kho. Chưa có số liệu xác nhận xu hướng hay hoa hồng.
4. Khi cần, chọn **Mở … để đăng nhập khi cần** tại sàn tương ứng. Đăng nhập diễn ra trên trang chính thức. Cấp quyền API là bước riêng.

Kiểm tra giao diện bằng `python tests/public_market.py` với Chromium và Playwright khi bản dựng chạy ở cổng 4173. Phản hồi sàn được mô phỏng trong bài kiểm tra.

## Bàn giao cho Nội dung và Marketing khi duyệt nhập kho

1. Mở [Điều hành hôm nay](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh) và chọn báo cáo nghiên cứu đang chờ duyệt. Chạm **Đối chiếu nguồn trước khi nhập kho**. Nếu là sản phẩm có nhiều mức giá, nhập đúng phân loại và giá đã kiểm tra.
2. Bật **Giao thêm cho Nội dung và Marketing**. Giờ đề xuất là 19 giờ ngày mai theo thiết bị. Có thể đổi giờ trước khi chạm **Duyệt, lưu kho và giao việc**. Bỏ chọn nếu chỉ muốn lưu kho.
3. Xem chiến dịch vừa mở trong Marketing. Kế hoạch dự kiến lần lượt dành cho Facebook, TikTok và YouTube Shorts trong ba ngày liên tiếp. Kịch bản tư vấn chỉ dùng để tham khảo. Bốn bản nháp đều được tạo theo mẫu, chờ bạn kiểm tra.
4. Trong [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong), mở nhiệm vụ **Rà soát nội dung** để sửa từng bản nháp hoặc **Rà soát kế hoạch Marketing** để xem chiến dịch. Duyệt nhiệm vụ nội bộ không tự duyệt bài. Hãy kiểm tra giá và liên kết tiếp thị. Nếu sửa dữ liệu kho khiến bản nháp cũ không còn khớp, cần cập nhật nội dung trước khi duyệt.

Cả hai nhân viên cần đang nhận việc. Nếu ưu đãi Shopee hết hạn trước hoặc đúng giờ dự kiến của một kênh, hãy chọn giờ sớm hơn hoặc chỉ lưu kho. Thao tác bàn giao không tạo lịch đăng, không đặt ngân sách và không gửi nội dung ra ngoài.

## Từ nghiên cứu đến duyệt nhập kho trên điện thoại

1. Mở [Điều hành hôm nay](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh) → **Giám đốc AI**. Khi có đề xuất **Đánh giá** một sản phẩm, giao cho nhân viên nghiên cứu. Ứng dụng lập báo cáo theo quy tắc từ danh mục đã đọc. Các việc như sửa nguồn lỗi vẫn xử lý thủ công.
2. Chạm **Duyệt** ở bảng điều hành hoặc **Xem nhiệm vụ** của sàn. Xem ảnh gốc, giá, hoa hồng ước tính, lượt bán hai tuần và cảnh báo về điểm đánh giá, nhà bán, thời điểm cập nhật. Mức ước tính bằng giá nhân tỷ lệ trong danh mục, chưa tính giới hạn chi trả, phí hay đơn hoàn.
3. Chạm **Đối chiếu nguồn trước khi nhập kho**. Ứng dụng đọc lại URL đã lưu hoặc kiểm tra tệp trên thiết bị nhập trong ngày theo giờ Việt Nam. Với tệp, hãy nhập bản mới nhất trong Trung tâm nguồn hàng trước khi đối chiếu. Dữ liệu phải khớp sàn, mã, định danh liên kết, tên và nhà bán. Cần số bán hai tuần đủ mới, tăng trưởng đạt tiêu chí và hoa hồng dương. Nếu giá hoặc tỷ lệ thay đổi, xem lại số mới. Nếu có nhiều mức giá Shopee, nhập phân loại và giá đã xác minh.
4. Chọn **Duyệt và lưu vào kho** trong vòng 5 phút sau khi đối chiếu. Ứng dụng cập nhật kho, nhiệm vụ và lịch sử. Liên kết tiếp thị cần duyệt riêng. Chọn **Hoàn thành không nhập kho** ở bảng điều hành nếu chỉ muốn hoàn tất việc nội bộ.

Nhiệm vụ cũ chưa lưu dữ liệu đối chiếu vẫn mở được. Bản sao lưu mới có thể chứa mã, ảnh dạng URL, liên kết gốc, nhà bán, giá và số liệu của sản phẩm được đề xuất. Sau khi khôi phục trên thiết bị khác, cần thiết lập lại danh mục trước khi duyệt.

## Giám đốc AI rà soát nguồn hàng

Sau khi lưu danh mục trong [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), mở [Điều hành hôm nay](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh). Chạm **Giám đốc AI** để xem việc ưu tiên của từng sàn.

- Bảng dùng tệp trên thiết bị, lần kiểm tra URL trong thẻ hiện tại và kết quả theo dõi hằng ngày nếu đã thiết lập. Kiểm tra URL thủ công hết hiệu lực sau khi tải lại hoặc sang ngày mới theo giờ Việt Nam. Bảng không tự tải thêm URL. Dùng **Mở nguồn** để kiểm tra khi cần.
- Mỗi sàn có một đề xuất. Khi có nhiều sản phẩm ngoài kho đạt tiêu chí tăng trưởng và có hoa hồng dương, ưu tiên số bán tuần gần nhất cao nhất. Giá và điều kiện hưởng hoa hồng cần được đối chiếu với sàn. Đề xuất dựa trên quy tắc tại thiết bị.
- Chọn **Giao … nghiên cứu** để tạo việc chờ xử lý, ghi lịch sử cho Giám đốc và nhân viên nghiên cứu. Nếu một trong hai đang tạm dừng, không thể giao. Chọn **Xem nhiệm vụ** để cập nhật kết quả thủ công hoặc mở lại danh mục. Nhiệm vụ cùng tiêu đề chưa hoàn thành được dùng lại.

## Kiểm tra nguồn hàng trên điện thoại

Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san). Chọn Shopee, Lazada, TikTok Shop hoặc Droppii để xem hồ sơ đối tác, mở trang chính thức và thêm danh mục có quyền sử dụng.

- Nếu đã lưu nguồn, chạm **Kiểm tra tất cả nguồn đã lưu**. Ứng dụng đọc lại các URL và kiểm tra bản tệp trên thiết bị. Kết quả chỉ hiển thị trong phiên này. Sau khi tải lại, dấu ✓ chỉ cho biết có danh mục đã lưu.
- Chọn từng thẻ để xem thời điểm kiểm tra, hướng dẫn khắc phục lỗi và số sản phẩm ngoài kho có hoa hồng dương hoặc có sẵn số bán hai tuần gần đây. Hai nhóm có thể trùng nhau. Việc kiểm tra không tạo mốc bán mới và không xác nhận quyền nhận hoa hồng.
- Nếu có số bán tuần phù hợp, chạm **Tìm hàng tăng lượt bán** trên thẻ sàn đã chọn để lọc trong danh mục đó theo yêu cầu hiện tại. Với URL chỉ có bộ đếm tích lũy, dùng nút tìm hàng hằng ngày để lưu mốc.

## Ước tính lượt bán Lazada và TikTok Shop

1. Trên điện thoại, mở [Danh mục theo sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), chọn Lazada hoặc TikTok Shop rồi mở **Theo dõi lượt bán**. Dùng URL danh mục được cấp quyền mà trình duyệt có thể đọc. Liên kết trang sản phẩm riêng lẻ không cung cấp danh mục này.
2. Ngoài các trường sản phẩm và ảnh HTTPS trong mẫu, CSV cần **Tổng bán tích lũy** (Lifetime Units Sold) và **Nguồn cập nhật lúc** (Source Updated At). JSON dùng `lifetimeUnitsSold` và `sourceUpdatedAt`. Dùng số nguyên sản phẩm đã bán từ đầu và thời điểm thống kê có múi giờ như `2026-05-10T09:00:00+07:00`. Không thay bằng số đơn hoặc lượt bán 30 ngày. Nếu có sẵn số bán hai tuần, điền các cột tuần để dùng trực tiếp.
3. Lưu URL rồi chọn **Tìm hàng tăng lượt bán** mỗi ngày. Ứng dụng dùng ngày Việt Nam của nguồn, chỉ nhận mốc trong 24 giờ qua. Ba mốc cần cách nhau từng tuần, sai lệch tối đa hai giờ mỗi khoảng. Ví dụ tổng 100, 120, 160 vào ngày 1, 8 và 15 cho ước tính 20 và 40 lượt, có thể xét từ ngày 16.
4. Giữ ổn định nguồn, liên kết định danh sản phẩm, mã hàng và tên nhà bán. Thay nguồn sẽ bắt đầu chuỗi mới. Lịch sử mốc nằm trong IndexedDB của trình duyệt, tách khỏi bản sao lưu kho. **Xóa mốc tự động** xóa lịch sử bộ đếm của cả ba sàn.

Chưa có kết nối API tài khoản Lazada hoặc TikTok Shop. Tệp trên máy cần có số bán hai tuần để lọc tăng trưởng. Thử nghiệm dùng dữ liệu mô phỏng.

## Tìm sản phẩm tăng lượt bán trên điện thoại

Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang) và chạm **Tìm hàng tăng lượt bán**. Để trống để tìm trên các nguồn đã nối hoặc nhập “tai nghe dưới 500k hoa hồng từ 10%”. Nếu chưa có dữ liệu, chọn **Chọn nguồn để tìm theo lượt bán** để thiết lập danh mục được cấp quyền. GitHub Pages dùng tệp và URL đọc được từ trình duyệt. API Shopee cần máy chủ riêng đã kết nối.

Chỉ sản phẩm ngoài kho có hai tuần liên tiếp kết thúc trong 7 ngày qua mới được xét. Tuần trước phải đạt ít nhất 10 lượt bán, tuần sau tăng ít nhất 5 lượt và 10%. Bộ lọc bỏ qua lượt đọc Wikipedia và xếp hạng Tiki. Kết quả trống có thể do chưa đủ mốc.

Khi quét, ứng dụng tự lưu bộ đếm từ API Shopee hoặc URL danh mục Shopee có số đã bán tương thích trên thiết bị. Quét lại cùng giờ mỗi ngày, dùng cùng nguồn. Ví dụ, các mốc ngày 1, 8 và 15 cho phép ước tính hai tuần từ ngày 16. Mở lại một tệp cũ không tạo mốc mới. Dùng **Xóa mốc tự động** để xóa lịch sử bộ đếm. Ứng dụng không tự quét khi đã đóng.

## Dùng lại mẫu cột theo nguồn quảng cáo

Trong **Báo cáo → Nhập chi phí quảng cáo từ CSV**, chọn tệp ngoài mẫu chuẩn và đối chiếu cột như hướng dẫn dưới đây. Khi bản xem trước có ít nhất một khoản hợp lệ để nhập, mở **Lưu cách ghép cột cho lần sau**, nhập **Tên nguồn báo cáo** rồi chạm **Lưu mẫu cột**. Dùng lại tên cũ để cập nhật sau khi xác nhận. Mở **Mẫu cột đã lưu** để xem hoặc xóa mẫu mà vẫn giữ các khoản chi.

Lần sau, nếu toàn bộ tên cột trùng khớp, ứng dụng có thể ghép lại dù thứ tự cột thay đổi. Nếu có nhiều mẫu phù hợp, hãy chọn đúng nguồn. Nếu thêm, bớt hoặc đổi tên cột, hãy đối chiếu lại. Kiểm tra tiền tệ từng tệp và xem lại các khoản trước khi ghi. Mẫu chỉ chứa tên nguồn, tiêu đề và cách ghép cột.

## Đối chiếu cột CSV quảng cáo trên điện thoại

Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao) → **Nhập chi phí quảng cáo từ CSV** → **Chọn tệp chi quảng cáo**. Mẫu năm cột của ứng dụng vẫn dùng VND và mở thẳng bản xem trước. Tệp khác có thể thêm cột, đổi thứ tự hoặc dùng tiêu đề tiếng Anh. Dùng CSV UTF-8, phân cách bằng dấu phẩy, dấu chấm phẩy hoặc tab, tối đa 120 cột.

1. Kiểm tra dòng đầu bên dưới từng trường. Ứng dụng nhận diện các tên như `Transaction ID`, `Day`, `Campaign ID`, `Campaign name`, `Amount spent (VND)`, `Cost` và `Currency`. Chọn lại nếu có nhiều cột phù hợp. Cần một mã giao dịch ổn định cho từng dòng. Không dùng báo cáo tổng hợp thiếu mã giao dịch.
2. Chọn đúng cột tiền tệ nếu chưa tự nhận diện. Tất cả cột tiền tệ đã nhận diện đều được kiểm tra. Dòng có đơn vị trống, mâu thuẫn hoặc khác VND bị loại. Khi tệp ngoài mẫu không có cột tiền tệ và tiêu đề số tiền không nêu VND, chỉ xác nhận nếu đã kiểm tra toàn bộ tệp. Ứng dụng không đổi ngoại tệ.
3. Chạm **Xem trước theo cột đã chọn**. Kiểm tra từng khoản trước khi ghi. Đổi cột sẽ xóa bản xem trước và lựa chọn cũ. Chỉ số tiền đồng nguyên dương không có dấu phân cách mới được chấp nhận.

Đây là trình nhập tệp cục bộ, chưa có kết nối trực tiếp tài khoản quảng cáo. Khả năng nhận diện phụ thuộc vào tên cột và dữ liệu có trong tệp.

## Nhập chi quảng cáo và kiểm tra chiến dịch trên điện thoại

Trong [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao), mở **Nhập chi phí quảng cáo từ CSV** dưới nút ghi chi phí chung. Tải mẫu, chuẩn hóa dữ liệu thành CSV UTF-8, rồi chọn tệp. Tối đa 1.000 dòng và 2 MB. Mỗi dòng là một giao dịch đã chi.

| Cột | Quy cách |
| --- | --- |
| Mã giao dịch | Duy nhất toàn sổ, phân biệt hoa thường. Tối đa 80 ký tự, bắt đầu bằng chữ Latin không dấu hoặc số, có thể thêm dấu chấm, gạch ngang, gạch dưới. Giữ nguyên qua các lần nhập. |
| Ngày chi | YYYY-MM-DD hoặc DD/MM/YYYY, từ năm 2000 đến hôm nay |
| Mã chiến dịch | Dùng đúng mã đã đặt trong kế hoạch hoặc sổ đơn |
| Nội dung chi | 1 đến 150 ký tự |
| Số tiền | Đồng Việt Nam nguyên dương, không ký hiệu hay dấu phân cách |

**Chọn các khoản mới** chọn toàn bộ dòng hợp lệ không có cảnh báo, kể cả dòng chưa mở rộng. Kiểm tra riêng mã chiến dịch mới và khoản trùng ngày, số tiền. Các dòng lặp mã giao dịch trong tệp hoặc đã có mã trong sổ đều bị chặn. Nếu sai dữ liệu, sửa khoản hiện có trong sổ. Mã giao dịch được giữ khi sửa và sao lưu. Khi xóa khoản chi, mã đó cũng được xóa.

Kiểm tra tổng tiền và xác nhận trước khi ghi. Trình nhập đọc tại thiết bị và xét toàn sổ kể cả khi lọc tháng. Không nhập lại khoản đã nằm trong chi phí từng đơn. Giao dịch có mã khác và sai ngày hoặc số tiền có thể không được phát hiện là trùng.

Mục **So sánh chiến dịch Affiliate** hiển thị chiến dịch có chi quảng cáo và tiền còn lại âm. Chạm cảnh báo để đưa chiến dịch vào cột A. Chỉ hiện **Lỗ trong kỳ** khi đủ điều kiện tính ROI. Nếu chưa đủ đơn hoặc còn chờ tiền, số âm là **Tạm thiếu**. Khi thiếu chi phí đơn, chưa tính được số âm. Không tự dừng quảng cáo.

## Ngân sách và quảng cáo trên điện thoại

1. Trong [Marketing](https://becam131618.github.io/Smart-ai-smerece/#marketing), mở **Tạo chiến dịch** và chọn sản phẩm thật. Nhập mã mới và ngân sách quảng cáo. Khi giao việc từ màn hình săn hàng hoặc Văn phòng AI, bạn cũng có thể nhập mã ở **Yêu cầu chung cho cả đội**. Khi có mã, chi phí dự kiến là ngân sách quảng cáo. Để trống hoặc nhập 0 nếu chưa đặt giới hạn.
2. Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao), chọn **+ Ghi chi phí chung** và gắn mã cho từng khoản quảng cáo đã chi. Nếu từng ghi khoản này rồi, chọn **Sửa chi** để thêm mã. Không ghi lại khoản đã tính trong chi phí đơn. Chi phí chung khác để trống mã.
3. Dùng đúng mã trên đơn Affiliate tương ứng. Mã nội bộ không tự truyền đến sàn. Chỉ ghép khi có bằng chứng về nguồn đơn. Để trống bộ lọc tháng để xem cả kế hoạch chưa có đơn. Thanh ngân sách luôn cộng tiền quảng cáo trong toàn bộ chiến dịch, kể cả khi lọc tháng.

Bảng so sánh tính chi phí đơn theo ngày đặt và quảng cáo theo ngày chi. Tỷ suất hoàn vốn (ROI) bằng tiền còn lại chia tổng chi phí đơn và quảng cáo gắn mã, nhân 100%. Ứng dụng ẩn ROI khi tổng chi bằng 0 hoặc chưa đủ điều kiện tính bình quân. Khi lọc theo một sản phẩm, ứng dụng bỏ qua quảng cáo của cả chiến dịch và ẩn ROI. Báo cáo lãi lỗ toàn cửa hàng vẫn tính mỗi khoản chi chung một lần và dùng hoa hồng đã xác nhận, kể cả phần chưa nhận.

## So sánh chiến dịch Affiliate trên điện thoại

Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao), chọn **Ghi đơn** hoặc sửa đơn Affiliate và nhập **Mã chiến dịch** theo báo cáo đối tác. Có thể thêm cột **Mã chiến dịch** hoặc **Campaign Code** vào CSV Shopee. Mã dài 1–48 ký tự, bắt đầu bằng chữ hoặc số, dùng chữ Latin không dấu, số, gạch ngang hoặc gạch dưới. Chữ hoa và chữ thường được phân biệt. Dùng một mã riêng cho từng chiến dịch. Đơn chưa rõ nguồn nên để trống mã. Khi cập nhật CSV, mã trống giữ nguyên mã cũ, mã khác bị từ chối để kiểm tra thủ công.

Trong **So sánh chiến dịch Affiliate**, chọn A và B. Bộ lọc tháng dùng ngày đặt đơn. Chỉ tính đơn Affiliate đã có mã, bỏ đơn ghép được với sản phẩm mẫu. Tiền còn lại bằng hoa hồng đã đánh dấu nhận đủ trừ chi phí của mọi đơn, gồm cả hủy và hoàn. Trừ thêm chi phí quảng cáo gắn mã khi xem toàn chiến dịch. Bình quân chia cho tổng số đơn và làm tròn đến đồng. Mỗi bên cần ít nhất ba đơn, đủ chi phí, không còn đơn chờ xác nhận hoặc hoa hồng chưa nhận. Đây là số liệu mô tả trong kỳ, không chứng minh hiệu quả quảng cáo.

Mở **Sản phẩm và đơn hàng** để xem lý do gợi ý theo quy tắc, kiểm tra đơn hoặc chuyển sang Văn phòng AI. Khi một mặt hàng cần tạm dừng, ứng dụng có thể gợi ý mặt hàng khác cùng nhóm trong chiến dịch đủ điều kiện tiếp tục, có liên kết khớp mã và đã nhận đủ hoa hồng. Bạn quyết định việc thay thế. Ứng dụng không tự sửa liên kết, chạy quảng cáo hoặc lấy mã từ tên sản phẩm.

## Từ săn hàng đến giao việc trên điện thoại

1. Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang) hoặc danh sách theo dõi trong Tổng quan. Chọn **Xem trước chiến dịch** trên sản phẩm mới. Với ưu đãi Shopee, chọn **Duyệt vào kho**, kiểm tra giá và phân loại rồi chọn **Xem trước chiến dịch** trong hộp thoại. Chỉ đánh dấu gắn liên kết tiếp thị sau khi tự kiểm tra.
2. Đối chiếu trang gốc, giá, số bán và hoa hồng. Mở **Phân công 7 nhân viên** để xem vai trò từng người. Trong **Yêu cầu chung cho cả đội**, nhập nhóm khách, đặc điểm đã kiểm chứng và chi phí dự kiến nếu có.
3. Mở hai bản xem thử Facebook và TikTok. Chỉnh yêu cầu để xem nội dung thay đổi. **Quay lại** đóng bản xem thử, bỏ yêu cầu vừa nhập và giữ nguyên kết quả săn hàng.
4. Chạm **Lưu kho và bắt đầu giao việc** để lưu sản phẩm cùng nhiệm vụ đầu tiên. Duyệt từng bước trong Văn phòng AI. Khi nhân viên nội dung nhận việc ở bước 4, ứng dụng lưu hai bản nháp chưa duyệt. Bạn có thể mở lại quy trình theo mã sản phẩm trong Văn phòng AI.

Quy trình dùng mẫu cục bộ. Không tự đăng bài, gửi tin hoặc chi tiền. Mức hoa hồng chỉ để tham khảo.

## Kiểm tra nguồn Shopee trên điện thoại

Mở [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate). Chọn **Thêm danh mục Shopee từ tệp hoặc URL** nếu chưa có nguồn. Sau khi lưu, quay lại và bấm **Kiểm tra danh mục Shopee**. Xem số mặt hàng hợp lệ, tỷ lệ hoa hồng dương và cảnh báo về thời điểm cập nhật. Chọn **Săn riêng Shopee ngay** để tìm theo yêu cầu hiện tại.

Bản GitHub Pages kiểm tra dữ liệu đã cung cấp. Muốn thử quyền đọc trực tiếp, dùng [bản máy chủ riêng](SHOPEE.md) với tài khoản đã được Shopee cấp Open API. Không gửi khóa trong trò chuyện hoặc nhập khóa trên trang công khai.

## Đối chiếu giá và hoa hồng trên điện thoại

Trong [Nguồn theo sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san), tải mẫu CSV. Nếu đối tác cung cấp mốc cập nhật giá và hoa hồng của từng mặt hàng, giữ nguyên mốc đó trong cột **Nguồn cập nhật lúc** hoặc **Source Updated At**. JSON dùng `sourceUpdatedAt`. Ví dụ hợp lệ là `2026-06-15T09:30:00+07:00`. Để trống cột hoặc bỏ trường JSON nếu chưa biết. Không thay bằng giờ tải tệp.

**Điều hành hôm nay** loại khỏi ưu tiên bán những mặt hàng có mốc quá 24 giờ, sau lần đọc hoặc trước khi kết thúc kỳ bán. Tệp cũ thiếu mốc vẫn dùng được và có ghi chú. Mở **sản phẩm lệch hoa hồng** để so sánh từng mã trong kho với nguồn rồi kiểm tra trong Marketing. Thẻ gợi ý phân biệt tỷ lệ tự nhập và tỷ lệ khớp danh mục. Cả hai đều cần kiểm tra quyền hưởng tại sàn.

## Kiểm tra nguồn trước khi bán trên điện thoại

Trong **Điều hành hôm nay**, chạm **nguồn cần kiểm tra** khi có cảnh báo. Mục **Độ mới của số bán** cho biết lần cập nhật thành công và số mặt hàng có kỳ bán kết thúc từ 1 đến 7 ngày trước theo giờ Việt Nam. Nếu kỳ bán đã cũ, cần cập nhật số liệu ở nguồn hoặc nhập tệp mới. Quét lại cùng dữ liệu không thay đổi ngày kết thúc kỳ.

Để được ưu tiên, sản phẩm trong kho phải khớp mã hàng, giá hoặc khoảng giá, hai tuần số bán và tỷ lệ hoa hồng nếu nguồn có cung cấp. Chỉ dùng nguồn đã quét thành công hoặc tệp đã nhập trong ngày. Khi một sàn lỗi, ứng dụng giữ mốc so sánh và tạm bỏ qua sàn đó. Kiểm tra này dựa trên dữ liệu được cung cấp, chưa xác thực trực tiếp với đối tác.

## Điều hành hôm nay trên điện thoại

Mở [kế hoạch ngày](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh) hoặc vào **Tổng quan → Bắt đầu ngày làm việc**. Chạm từng nhóm để mở hẹn khách đầu tiên, lịch mô phỏng hôm nay hoặc quá hạn, kết quả nhân viên đang chờ duyệt và bản nháp. Dùng các thẻ Nhân viên, Xu hướng và Cảnh báo để xem chi tiết.

Gợi ý ưu tiên bán dựa trên danh sách xu hướng trong kho tăng theo tuần. Chỉ chọn sản phẩm có tỷ lệ hoa hồng đã nhập lớn hơn 0 và mã trên liên kết khớp nguồn. Bỏ qua hàng mẫu, hàng cần cập nhật hoặc có đề xuất tạm dừng từ báo cáo. Khớp mã không đảm bảo được nhận hoa hồng. Sản phẩm có tín hiệu sớm vẫn xem được trong Xu hướng.

Chạm nhóm liên kết để mở đúng bộ lọc Marketing. Khoản chờ thanh toán và chờ duyệt được tính trên toàn sổ Affiliate. Chạm từng khoản để mở nhóm tương ứng trong Báo cáo. Sau khi xử lý, dùng **← Việc hôm nay** để xem lại kế hoạch đã cập nhật. Các nhóm trống được ẩn.

## Đối soát hoa hồng trên điện thoại

Vào [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao) → **Đối soát hoa hồng Affiliate**. Chạm từng nhóm để xem đơn và mở chi tiết. Bộ lọc tháng dựa trên ngày đặt hàng. Báo cáo riêng từng sản phẩm chỉ gồm đơn khớp mã. Tiền dự kiến, đơn hủy và hoàn trả bị loại khỏi thu nhập. Đánh dấu nhận đủ không làm tăng hoa hồng ghi nhận lần nữa.

Để cập nhật nhiều đơn, mở báo cáo toàn sổ và để trống tháng. Mở **Đối chiếu tiền đã nhận bằng CSV**. Chuẩn bị CSV UTF-8 từ chứng từ đã nhận tiền, đúng hai cột `Mã đơn hàng,Hoa hồng thực nhận`, một dòng mỗi mã, số đồng nguyên dương không dấu phân cách. Tối đa 5 MB và 1.000 dòng. Không nhập thông tin khách hàng hoặc ngân hàng.

Xem lại các dòng khớp và bị bỏ qua, chọn đơn rồi xác nhận khi đã kiểm tra tiền về. Ứng dụng chỉ đánh dấu nhận đủ với đơn Affiliate hoàn tất, chưa nhận và số tiền khớp tuyệt đối. Tệp không tạo đơn, không đổi số hoa hồng. Mã lặp, khoản trả một phần, chênh lệch phí và thu hồi cần đối chiếu riêng. Ứng dụng lưu trạng thái nhận đủ, chưa lưu ngày chuyển khoản hoặc chứng từ.

## Kiểm tra liên kết tiếp thị

Mở [Marketing](https://becam131618.github.io/Smart-ai-smerece/#marketing). Nếu chưa có liên kết, tìm **Tiếp thị liên kết** rồi nhập thông tin từ tài khoản đối tác. Bảng **Kiểm tra liên kết đã lưu** xuất hiện sau khi lưu. Chọn nhóm, chạm tên sản phẩm để xem mã, đối chiếu nguồn, sửa liên kết hoặc mở bài và báo cáo.

- **Tạm ngưng** khi có xung đột sàn, mã hàng, phân loại, link trùng đường dẫn nguồn hoặc ưu đãi Shopee đã quá hạn ghi nhận. Khi tạo nội dung hoặc tư vấn, ứng dụng dùng lại đường dẫn gốc riêng nếu còn.
- **Cần đối chiếu** khi thiếu mã, gồm link rút gọn và các đường dẫn Droppii chưa có quy tắc nhận diện. Mở thủ công và kiểm tra đúng cửa hàng, hàng hóa, phân loại trước khi chọn.
- **Khớp mã** chỉ so sánh thông tin trên URL. Ứng dụng không tự truy cập link để xác minh chuyển hướng, trạng thái hoạt động hoặc quyền nhận hoa hồng. Báo cáo đếm đơn khớp sản phẩm, chưa quy đơn về từng liên kết.

## Làm tiếp công việc theo sản phẩm

Trong [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong), chọn sản phẩm trong kho, mở phân công và bắt đầu giao việc. Về **Tổng quan → Tiếp tục công việc**. Nếu có nhiều đội, chọn mã hàng cần làm. Thẻ nhớ đội vừa chọn trong phiên của tab này. Dữ liệu công việc vẫn lưu trên thiết bị.

Duyệt các vai trò rồi mở việc tiếp theo. **Marketing** mở trang chiến dịch đúng mã hàng. **Tư vấn thử** dùng bài đầu tiên đã duyệt còn khớp sản phẩm, ẩn khi ưu đãi hết hạn. **Báo cáo** lọc sổ đơn và chỉ số theo sản phẩm, gồm các phân loại khớp mã. Chọn xem toàn bộ báo cáo để nhập CSV và xem chi phí chung. Các thao tác mô phỏng không tạo đơn hoặc hoa hồng.

## Săn sản phẩm từ nhiều sàn trên điện thoại

1. Mở [Danh mục theo sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san). Chọn Shopee, Lazada, TikTok Shop hoặc Droppii. Mở **Hồ sơ đối tác** để xem hướng dẫn, vào trang chính thức và ghi tiến độ trên thiết bị. Thao tác này không đăng ký thay bạn. Sàn tự quyết định điều kiện và quyền truy cập. Không nhập mật khẩu hoặc OTP vào Smart AI Commerce.
2. Thêm danh mục được phép dùng cho từng sàn bằng tệp hoặc URL. Dấu ✓ nghĩa là đã lưu nguồn trên trình duyệt. Mở ứng dụng từ cùng địa chỉ và trình duyệt để thấy dữ liệu cũ.
3. Tại [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang), để trống yêu cầu hoặc ghi tiêu chí rồi chọn **Quét danh mục đã lưu**. Ví dụ “đèn dưới 300k hoa hồng từ 5%”. Nếu ghi tên sàn, chỉ sàn đó được quét. Nút **Chỉ săn trong danh mục** ở mỗi sàn cũng giới hạn phạm vi. Muốn dùng thêm API Shopee trên máy chủ riêng, chọn **Săn riêng Shopee**.
4. Trong **Đối chiếu nguồn hàng**, chạm một sàn để thu hẹp kết quả. Chọn **Bán tăng + hoa hồng** để xem sản phẩm có hoa hồng dương và đạt ngưỡng tăng trưởng hai tuần. Bỏ lọc để xem lại danh sách ban đầu mà không tải lại nguồn. “Mới” nghĩa là chưa có trong kho và khớp yêu cầu, không nhất thiết mới ra mắt.
5. Khi một URL gặp lỗi, các nguồn còn lại vẫn dùng được. Chọn **Kiểm tra lại nguồn** để mở cấu hình của sàn đó. Tệp trên máy chỉ thay đổi khi bạn nhập lại. Không suy ra quyền nhận hoa hồng từ việc đọc được danh mục.

## Săn riêng Shopee trên điện thoại

Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang). Chọn **Thêm tệp hoặc URL Shopee** để lưu danh mục được phép sử dụng. Điền yêu cầu như “tai nghe dưới 500k hoa hồng từ 10%” hoặc để trống, rồi chạm **Săn riêng Shopee**. Kiểm tra nguồn, ảnh, giá và phân loại trước khi duyệt vào kho và giao việc. Không cần đăng nhập vào ứng dụng để đọc tệp. Nếu chưa có danh mục, có thể chọn đọc trang sản phẩm công khai đã lưu từ Safari khi trình duyệt hỗ trợ.

Bản GitHub Pages không truy vấn trực tiếp tài khoản Shopee. Xem [cách kiểm tra nguồn, API và số bán theo tuần](SHOPEE.md).

## Bắt đầu ngày làm việc

1. Mở [Điều hành hôm nay](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh) trên điện thoại, chạm **Bắt đầu ngày làm việc**. Ứng dụng đề xuất việc tiếp theo theo thứ tự khách quá hẹn, lịch mô phỏng đến giờ, hẹn hôm nay, cảnh báo kinh doanh, việc còn lại rồi đến cơ hội sản phẩm. Nút chỉ mở kế hoạch, không chạy hàng loạt.
2. Nếu có kết quả, chạm **Duyệt** để đọc kết quả đầu tiên hoặc chọn **Nhân viên → Xem và duyệt tại đây**. Kiểm tra nội dung và người nhận trước khi xác nhận. Nhiệm vụ độc lập sẽ hoàn thành. Với quy trình 7 bước, mỗi lần duyệt chuyển đúng một bước hoặc kết thúc quy trình. Việc này không duyệt bản nháp, đăng bài hay gửi tin. Dùng nút mở quy trình để yêu cầu sửa.
3. Chạm chân dung bất kỳ trong **Nhân viên** để xem lịch sử, chỉnh tên, mô tả quyền mô phỏng và bật hoặc tắt nhận nhiệm vụ. Nếu nhân viên kế tiếp tạm nghỉ, cần bật lại trước khi bàn giao. Khi dữ liệu kho thay đổi, kiểm tra quy trình trước khi duyệt.
4. Mở **Cảnh báo** để sửa từng đơn chưa phân loại, bổ sung chi phí hoặc xem báo cáo đã lọc theo gợi ý tạm dừng, kiểm tra liên kết hay đối chiếu kho. Gợi ý theo sản phẩm chỉ hiện khi nhân viên phân tích nhận việc. Dữ liệu đến từ sổ trên thiết bị.


## Cập nhật từ bản cũ trên điện thoại

1. Xuất bản sao lưu trước khi đối chiếu lại. Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao). Nếu có đơn chưa phân loại, chạm dòng nhắc, chọn loại đơn đúng và lưu. Hoa hồng của đơn chưa phân loại được giữ trong sổ nhưng không cộng vào tổng Affiliate.
2. Mã đơn Shopee CSV được khóa. Đơn cũ từng đổi mã và ghi trùng cần đối chiếu với bản gốc trên sàn. Không tự xóa hay hợp nhất đơn. Không nhập lại hàng loạt nếu đã đổi mã.
3. Bản sao lưu cũ vẫn mở được. Các trường mới `productId`, `variantId` và `sourceItem` đều tùy chọn. CSV thiếu mã hoặc đơn nhập từ phiên bản cũ được giữ riêng theo mã đơn cho đến khi có định danh. Nếu dữ liệu khớp, có thể duyệt cập nhật từ CSV có mã sàn. Nếu cần ghép tay, mở **Sửa đơn**, chọn đúng sản phẩm và đánh dấu **Xác nhận ghép đơn** trước khi lưu. Kiểm tra kỹ vì liên kết đã xác nhận trên đơn Shopee sẽ được khóa. Đơn khác mã shop hoặc mặt hàng, dù trùng tên, sẽ không được gộp.
4. Đơn nhập tay khi chọn đúng hàng trong kho sẽ lưu mã nhận diện theo liên kết sàn nếu đọc được, nếu không dùng mã kho. Không tái sử dụng mã kho của sản phẩm khác. Đơn nhập tay cũ thiếu định danh vẫn dựa vào mã và tên, cần xác minh trước khi lưu lại.


## Đánh giá từng sản phẩm trên điện thoại

Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao), chọn tháng đặt hàng hoặc để trống để xem toàn bộ. Trong **Hiệu quả Affiliate theo sản phẩm**, lọc theo đề xuất, chọn **Đối soát** rồi mở từng đơn để sửa thông tin. Chỉ ghi chi phí bằng 0 nếu đã biết chắc không có chi phí. Đơn đã có mã sàn tiếp tục khớp sau khi đổi tên nếu đường dẫn vẫn chỉ đến đúng sản phẩm. Không gán tổng đơn nhiều mặt hàng cho một sản phẩm.

Hoa hồng chỉ tính trên đơn Affiliate hoàn tất, kể cả phần chưa nhận. Số sau chi phí đơn trừ chi phí của mọi trạng thái trong kỳ, chưa trừ chi phí chung. Dữ liệu lấy từ sổ trên thiết bị, chưa xác minh thanh toán qua sàn.

- Sản phẩm mẫu và đơn chưa khớp kho không được đề xuất quảng bá. Ưu đãi đã hết hạn được khuyến nghị tạm dừng ngay.
- Các trường hợp khác cần đủ chi phí, hết đơn chờ và ít nhất 3 đơn có kết quả. Tạm dừng nếu tỷ lệ hủy và trả từ 50% hoặc chi phí đơn vượt hoa hồng.
- Chỉ gợi ý tiếp tục khi có liên kết Affiliate đã lưu, ít nhất 3 đơn hoàn tất trong 30 ngày và có đơn hoàn tất trong 7 ngày qua. Tỷ lệ hủy và trả phải dưới 50% và hoa hồng phải vượt chi phí đơn ở cả hai khoảng và toàn kỳ đã chọn. Các khoảng tính đến hôm nay theo ngày đặt hàng trên thiết bị, chỉ gồm đơn thuộc kỳ đang xem. Đây là ngưỡng tham khảo. Ứng dụng không tự thay đổi chiến dịch.

Chọn **Mở trong Văn phòng AI** để xem quy trình của sản phẩm. Khi nhận việc ở bước 7, nhân viên phân tích ghi lại kết quả 30 ngày gần nhất của sản phẩm trên toàn sổ, gộp các phân loại và so sánh hoa hồng 7 ngày gần nhất với 7 ngày liền trước. Báo cáo tính lại khi sổ thay đổi. Nếu nhân viên tạm nghỉ, báo cáo chỉ hiện số liệu.

## Nhập báo cáo Shopee Affiliate từ điện thoại

1. Nếu tài khoản Shopee Affiliate cho phép xuất báo cáo, tải tệp về ứng dụng Tệp. Giữ bản gốc để đối chiếu. Chỉ dùng báo cáo của bạn, bỏ thông tin cá nhân khách hàng và lưu bản dùng để nhập dưới dạng CSV UTF-8. Bạn có thể sao lưu sổ trước khi nhập.
2. Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao) → **Nhập báo cáo Shopee Affiliate**. Tải mẫu CSV trống nếu cần. Chọn tệp tối đa 5 MB, từ 1 đến 1.000 dòng dữ liệu. Chấp nhận dấu phẩy, dấu chấm phẩy hoặc tab. Mỗi mã đơn chỉ có một dòng tổng. Nếu báo cáo có nhiều dòng cùng mã, tất cả các dòng của mã đó đều bị bỏ qua. Cần đối chiếu số tổng trên sàn để tránh cộng lặp giá trị đơn.
3. Chọn **Đối chiếu cột báo cáo** khi tên cột khác mẫu. Mỗi trường bắt buộc phải khớp một cột riêng. Nếu có nhiều cột hoa hồng, chọn đúng số tiền được sàn đối soát, không chọn phần trăm. Sau khi đổi cột, nhấn **Xem trước theo cột đã chọn** và chọn lại đơn cần nhập.

| Trường | Cách chuẩn bị |
|---|---|
| Mã đơn hàng | Giữ nguyên mã dưới dạng văn bản. Ứng dụng chuẩn hóa chữ hoa |
| Ngày đặt hàng | DD/MM/YYYY hoặc YYYY-MM-DD, có thể kèm giờ HH:mm:ss |
| Tên sản phẩm | Tên trong báo cáo hoặc mô tả tổng hợp nếu đơn có nhiều mặt hàng |
| Giá trị đơn hàng | Số đồng nguyên dương, không dùng dấu phân cách hàng nghìn |
| Hoa hồng | Số đồng nguyên từ 0 đến giá trị đơn. Không tự suy từ giá trong kho |
| Trạng thái hoa hồng | Chờ xác nhận, Hoàn tất, Đã hủy hoặc Hoàn trả. Chỉ dùng Hoàn tất khi hoa hồng đã được duyệt. Trạng thái giao hàng không đủ để xác nhận hoa hồng |
| Shop ID và Item ID | Tùy chọn. Điền cả hai khi đơn gắn với một sản phẩm. Tự đối chiếu đường dẫn Shopee trong kho. Nếu không khớp, giữ mã và tên trong tệp |
| Model ID hoặc Variation ID | Mã phân loại dạng số tùy chọn, cần đủ Shop ID và Item ID |

4. Kiểm tra số dòng mới, thay đổi và bỏ qua. Chọn từng dòng hoặc **Chọn tất cả đơn mới**. Các thay đổi của đơn cũ cần được chọn riêng. Xem chênh lệch hoa hồng ghi nhận rồi xác nhận ghi sổ. Chọn **Hủy nhập** để bỏ bản xem trước.
5. Đối chiếu **Sổ đơn hàng** và lọc theo tháng đặt hàng. Đơn hoàn tất chỉ đóng góp hoa hồng vào thu nhập Affiliate. Khi thực nhận tiền, chọn **Sửa đơn** và đánh dấu đã nhận sau khi đối chiếu. Bổ sung chi phí theo chứng từ để tính lợi nhuận.

Tệp được đọc trên trình duyệt. Chỉ các đơn được xác nhận mới vào sổ. Cột riêng không được chọn không được lưu trong đơn. Không tự đăng nhập, xác minh hoặc cập nhật qua API. Tên cột và trạng thái của tệp xuất thực tế có thể khác. Chưa hỗ trợ XLSX, thanh toán một phần hoặc nhiều dòng hàng cho một đơn.

Khi nhập lại, ứng dụng giữ chi phí và khách hàng đã gắn. Đơn nhập tay, đơn đã nhận tiền, đơn có dữ liệu mâu thuẫn hoặc đã hủy, hoàn trả không được ghi đè. Tệp sao lưu cũ vẫn đọc được vì trường `orders[].source` là tùy chọn. Đơn không có trường này được bảo vệ như đơn nhập tay.

## Điều hành hôm nay trên điện thoại

Mở [Tổng quan](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh). Bốn số đầu màn hình lần lượt cho biết số việc ưu tiên, số nhân viên đang nhận việc trên tổng số 7, số sản phẩm có tín hiệu tăng và số nhóm cảnh báo. Một đơn có thể nằm trong nhiều nhóm.

- **Ưu tiên** hiện ba việc đầu. Khách quá hẹn đứng trước lịch mô phỏng đến giờ và hẹn khách hôm nay. Chạm một việc để mở đúng hồ sơ, bài viết, lịch hoặc nhiệm vụ. Bấm xem thêm để mở phần còn lại. Nút đối chiếu kho chỉ xuất hiện khi phát hiện thay đổi cần duyệt.
- **Nhân viên** gom việc theo người phụ trách. Một nhân viên có thể có nhiều việc. Bảng phân biệt kết quả cần duyệt, việc trả lại để sửa, nhân viên tạm dừng và quy trình có sản phẩm đã thay đổi. Chạm từng dòng để tiếp tục. Sau khi bàn giao, mục này chuyển sang nhân viên đang nhận việc.
- **Xu hướng** kết hợp hàng ngoài kho từ lần quét thành công trong ngày và hàng trong kho có dữ liệu phù hợp. Chạm hàng ngoài kho để xem nguồn và duyệt. Chạm hàng trong kho để mở phân công theo mã. Bảng hiển thị bốn sản phẩm đầu và có nút xem tiếp.

Dữ liệu tuần cần kỳ kết thúc cách hôm nay 1–7 ngày theo giờ Việt Nam, tuần trước ít nhất 10 lượt bán và tuần sau tăng ít nhất 5 lượt và 10%. Tín hiệu sớm dùng tốc độ tăng bộ đếm qua ba ngày. Hàng Shopee ngoài kho có đủ điểm đánh giá, tăng trưởng và hoa hồng dương được ưu tiên, sau đó đến tăng theo tuần và tín hiệu sớm. Trong cùng mức, ưu tiên mức tăng tuyệt đối cao hơn.

Hàng mẫu, ưu đãi đã hết hạn, sản phẩm có điểm dưới 4,5 hoặc đang chờ đối chiếu kho không được đưa vào danh sách tăng trưởng. Khi chưa thiết lập nguồn theo dõi, số liệu tuần đã lưu trong kho vẫn có thể đủ điều kiện. Thẻ gợi ý ở mục Ưu tiên có thể giới thiệu thêm một mặt hàng chưa đủ bằng chứng tăng trưởng, có ghi chú riêng. Số bán của nguồn không xác nhận đơn hàng, thu nhập hay hiệu quả quảng bá của bạn.

## Điều phối 7 nhân viên trên một màn hình điện thoại

1. Mở [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong), chọn sản phẩm trong kho và nhấn **Xem phân công**. Khi săn hàng, cũng có thể chọn **Giao việc cho 7 nhân viên AI** sau khi duyệt sản phẩm.
2. Mở **Yêu cầu chung cho cả đội** trước khi bắt đầu. Điền nhóm khách mục tiêu, một đặc điểm đã kiểm tra trên trang gốc và chi phí dự kiến bằng đồng. Có thể bỏ trống. Không nhập dữ liệu riêng của khách hoặc đường dẫn. Yêu cầu được lưu cùng quy trình và xuất hiện trong câu lệnh nếu dùng trợ lý. Muốn thay yêu cầu chung, đóng quy trình rồi lập lại. Bản nháp cũ vẫn được giữ.
3. Nhấn **Bắt đầu giao việc → Xem 7 vai trò**. Chạm từng nhân viên để xem đề xuất hoặc kết quả đã lưu. Vai trò chưa được giao chỉ hiện dự kiến. Từng bước cần người dùng duyệt trước khi bàn giao. Có thể trả lại để sửa.
4. Khi An nhận việc nội dung, chọn **Xem bài của đội** rồi mở **Xem tại đây** dưới từng bài Facebook hoặc TikTok. Kiểm tra giá, đặc điểm, liên kết và thông báo hoa hồng trước khi **Duyệt riêng bài này**. Nếu còn chỉnh sửa tạm trong phiên hiện tại, mở bài ở Xưởng nội dung để xử lý. Duyệt bài không duyệt nhiệm vụ hay lịch đăng thay bạn.
5. Chọn **Thử trả lời khách** để xem phản hồi về giá, tồn kho hoặc lựa chọn rẻ hơn. Phản hồi dùng quy tắc và dữ liệu kho. Không gửi tin thật. Xem bước phân tích để kiểm tra số đơn hòa vốn dự kiến.

Ví dụ, với giá 290.000 đồng, tỷ lệ 12% và chi phí dự kiến 100.000 đồng, cần ít nhất 3 đơn đủ điều kiện nếu mỗi đơn có một sản phẩm. Ước tính chưa tính trần hoa hồng, hoàn hàng và các chi phí khác. Khi chưa gắn liên kết, phép tính chỉ mô phỏng theo dữ liệu tham khảo. Không tạo đơn hay ghi chi phí vào sổ.

Trường `teams[].brief` là tùy chọn. Bản sao lưu cũ mở được mà không cần chuyển đổi. Quy trình cũ tiếp tục dùng cách soạn mặc định. Khi tạo lại bài bị thiếu, ứng dụng sử dụng yêu cầu đã lưu của quy trình đó.

## Bài Shopee đầu tiên trên điện thoại

1. Mở [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate) hoặc **Tổng quan → Bắt đầu trên điện thoại → Bắt đầu với Shopee Affiliate**. Chuẩn bị địa chỉ kênh nội dung rồi đăng ký trên trang chính thức. Trong ứng dụng, chạm **Shopee · Chưa đăng ký** để tự ghi tiến độ. Chỉ chọn **Đã được duyệt** sau khi nhận xác nhận từ Shopee. Tiến độ lưu riêng trong trình duyệt, không nằm trong bản sao lưu.
2. Nếu chưa có danh mục, chọn **Dò chủ đề cho Shopee** để lấy ý tưởng rồi đối chiếu sản phẩm trên sàn. Dùng **Quét trang Shopee đã lưu**, **Chọn tệp sản phẩm** hoặc **Dán chia sẻ từ Shopee**. Xem [hướng dẫn nguồn](SHOPEE.md). Kiểm tra mã, nhà bán, ảnh, giá và phiên bản trước khi duyệt vào kho. Liên kết rút gọn chưa xác định được sản phẩm cần thay bằng URL đầy đủ.
3. Chạm **Kiểm tra hoa hồng** cạnh mã vừa duyệt hoặc chọn sản phẩm ở bước 3 trong Shopee Affiliate. Khi chưa gắn tiếp thị, có thể soạn bài bằng liên kết gốc. Để gắn tiếp thị, sau khi cập nhật trạng thái hồ sơ, lấy liên kết từ tài khoản của bạn trên Shopee, nhập tỷ lệ phần trăm và xác nhận đúng sản phẩm, phân loại, tài khoản. Kiểm tra thời hạn và mức trần trên sàn. Ví dụ với giá 125.000 ₫ và tỷ lệ 10%, ước tính trước giới hạn là 12.500 ₫.
4. Chọn bài Facebook hoặc kịch bản TikTok. Nhấn **Lưu liên kết và tạo bản nháp** để chuyển sang Xưởng nội dung, xem lại giá, liên kết và thông báo hoa hồng. Có thể mở lại bản nháp cùng định dạng còn khớp sản phẩm. Ứng dụng không tự đăng bài.

Kiểm tra cục bộ phát hiện một số lỗi như sai tên miền, mã đích hiện rõ khác sản phẩm, tỷ lệ ngoài 0–100%, liên kết đã dùng cho mã khác hoặc ưu đãi đã hết hạn theo dữ liệu lưu. Ứng dụng không xác minh được quyền nhận hoa hồng, điểm đến của liên kết rút gọn hoặc trạng thái hồ sơ trên sàn. Quyền Open API được cấp riêng.

## Kết nối nguồn hàng từ điện thoại

1. Mở [Trung tâm nguồn hàng](https://becam131618.github.io/Smart-ai-smerece/#nguon-san) hoặc vào **Cài đặt và kết nối → Mở trung tâm nguồn hàng**. Chọn Shopee, Lazada, TikTok Shop hoặc Droppii. Nút mở sàn dẫn đến trang chính thức. Đăng nhập tại đó và giữ mật khẩu, khóa API trên hệ thống của sàn hoặc máy chủ riêng.
2. Nếu mới bắt đầu với Shopee, chọn **Hồ sơ, quét trang Safari và API Shopee**. Có thể dò chủ đề hoặc đọc trang đã lưu theo hướng dẫn trong [Shopee Affiliate](SHOPEE.md). Việc mở trang và ghi tiến độ không cấp quyền đọc tài khoản. Chỉ dùng danh mục mà bạn được phép sử dụng.
3. Nếu có danh mục, chọn tệp CSV hoặc JSON trong ứng dụng Tệp hoặc nhập URL HTTPS công khai cho phép trình duyệt đọc. Mỗi sàn giữ một nguồn trên trình duyệt. Mẫu CSV Shopee có các cột Shop ID, Item ID, Product Name, Price, Image URL và Product Link. Các cột tiếp theo là tùy chọn. Cần giá theo đồng, ảnh gốc HTTPS, liên kết sản phẩm đầy đủ. Tỷ lệ 10% nhập là 10%. Không dán link sản phẩm vào ô URL danh mục.
4. Xem kết quả ngay khi lưu hoặc nhấn **Kiểm tra nguồn Shopee** để đọc lại. So sánh số sản phẩm hợp lệ, số ngoài kho, số có tỷ lệ hoa hồng và tối đa hai sản phẩm xem trước. Ưu tiên hiển thị hàng ngoài kho. Liên kết tiếp thị cần xác minh với tài khoản riêng trước khi gắn. Dấu ✓ chỉ cho biết đã lưu nguồn trên thiết bị.
5. Với URL, chọn **Theo dõi URL mỗi ngày** để theo dõi riêng sàn này. Khi mở Tổng quan vào ngày mới, ứng dụng sẽ đọc lại URL. Với tệp, chọn **Dùng tệp để theo dõi hôm nay**. Tệp cần được cập nhật thủ công. Đọc lại tệp cũ không làm mới ngày nhập. Chỉ có một danh sách theo dõi, cần xác nhận trước khi thay. Xem **Kho cần xem lại** và **Săn hàng mỗi ngày** trong Tổng quan.

Nếu URL gặp lỗi, hãy kiểm tra quyền công khai và CORS hoặc dùng tệp được cấp quyền. Nguồn đã lưu vẫn còn. Không có tiến trình nền khi đóng ứng dụng. Khi đổi trình duyệt, cần thiết lập lại các nguồn này.

## Cập nhật hàng đã có trong kho trên điện thoại

1. Mở [Tổng quan → Săn hàng mỗi ngày](https://becam131618.github.io/Smart-ai-smerece/#san-moi). Thiết lập nguồn, quét và duyệt sản phẩm vào kho. Với tệp, chọn **Cập nhật tệp** khi có danh mục mới. Với URL được phép đọc, chọn **Quét lại nguồn** hoặc mở Tổng quan vào ngày tiếp theo.
2. Kéo lên **Kho cần xem lại** phía trên mục săn hàng. Khi có dữ liệu khác, chọn mã để so sánh giá, hoa hồng nguồn, đánh giá, lượt bán, kỳ bán hai tuần và hạn Shopee nếu nguồn cung cấp. Sản phẩm ngoài mức giá tìm kiếm vẫn được đối chiếu nếu xuất hiện trong dữ liệu trả về. Chỉ ghép theo định danh từ đường dẫn sản phẩm hoặc URL đầy đủ khi không tách được mã. Kho có nhiều mã dùng chung một định danh sẽ không được cập nhật qua thẻ này.
3. Mở **Xem nguồn** và đối chiếu đúng phân loại. Nếu có khoảng giá, nhập giá chính xác của phiên bản đang bán. Hệ thống chỉ phát hiện thay đổi giá chắc chắn khi giá trong kho nằm ngoài khoảng mới. Khi giá còn trong khoảng, nguồn không đủ dữ liệu để kết luận biến thể đó đã đổi giá.
4. Xác nhận rồi chọn **Duyệt cập nhật kho**. Mã, tên, ảnh và đánh giá thủ công được giữ nguyên. Khi hoa hồng nguồn hoặc hạn ưu đãi thay đổi, liên kết tiếp thị cũ được gỡ. Nếu nguồn Shopee có liên kết đủ điều kiện, chỉ tích gắn sau khi xác minh đúng tài khoản. Có thể bổ sung thủ công trong Marketing. Không tự tạo liên kết hoặc xác nhận hoa hồng thực nhận.
5. Nhấn **Phân công sau cập nhật** để làm việc với đội AI theo đúng mã. Khi đổi giá, hạn hoặc liên kết, kiểm tra lại nội dung và lịch đăng. Tạo bản nháp mới nếu thông tin cũ không còn khớp.

Mục này cũng báo ưu đãi Shopee đã hết hạn hoặc còn tối đa 72 giờ theo dữ liệu đã lưu. Với nguồn trực tuyến có bộ đếm, xem **Lượt bán tăng nhanh** khi đủ tín hiệu qua ba ngày. Dữ liệu trong tệp có thể cũ ngay cả khi vừa nhập. Không có cảnh báo đẩy khi đóng ứng dụng. Sản phẩm vắng mặt trong danh mục chưa được coi là hết hàng.

[Xem tình trạng 12 phân hệ, nguồn săn hàng và hướng xử lý khi hai thẻ cùng sửa](AUDIT.md)

## Đồng bộ thủ công và sao lưu mã hóa

Trên [Cài đặt](https://becam131618.github.io/Smart-ai-smerece/#dong-bo), chọn mật khẩu riêng từ 12 ký tự và tải tệp mã hóa. Đọc lại tệp để kiểm tra trước khi chuyển máy. Tệp mã hóa dùng Web Crypto, AES-GCM 256 bit và PBKDF2 SHA-256 với 600.000 vòng. Dữ liệu trình duyệt và tùy chọn xuất JSON thông thường vẫn ở dạng rõ.

Để chia sẻ một bản chung giữa iPhone và laptop, làm theo [PHONE.md](PHONE.md). Chỉ máy chủ riêng chạy với Tailscale và mã ghép nối mới nhận đồng bộ. Không cần Ollama cho chức năng này. Mỗi lần gửi thay toàn bộ bản chung. Máy chủ từ chối ghi nếu phiên bản đã thay đổi kể từ khi kiểm tra. Cần chủ động nhận trên thiết bị kia. Giới hạn gần 12 MB và chưa hỗ trợ gộp.

## Sổ tài chính trên điện thoại

Mở [Báo cáo](https://becam131618.github.io/Smart-ai-smerece/#bao-cao) → **Ghi đơn**. Chỉ nhập đơn đã phát sinh và đối chiếu với báo cáo của sàn. Chọn đúng hình thức kinh doanh.

- **Affiliate** tính phần hoa hồng đã xác nhận của đơn hoàn tất. Đánh dấu **Đã nhận đủ hoa hồng** khi đã nhận toàn bộ. Chưa hỗ trợ thanh toán một phần.
- **Bán trực tiếp** tính giá trị đơn hoàn tất. Nhập giá vốn và các phí thực trả vào chi phí của đơn. Nếu đơn hủy hoặc hoàn trả, sửa chi phí thành phần còn thực trả sau hoàn tiền.
- **Ghi chi phí chung** dùng cho quảng cáo hoặc chi phí chưa tính vào từng đơn. Có thể sửa hoặc xóa. Tránh nhập trùng.
- **Lãi lỗ tạm tính** bằng doanh thu trực tiếp cộng hoa hồng Affiliate đã xác nhận, trừ chi phí tất cả đơn và khoản chi chung. Lọc theo tháng đặt đơn và ngày chi chung. Kết quả bao gồm hoa hồng chưa nhận nên có thể khác dòng tiền thực tế.

Sao lưu cũ vẫn đọc được. Sổ chi chung khởi tạo trống. Chọn **Sửa đơn** để phân loại đơn cũ và bổ sung chi phí. Nhập 0 khi đã xác nhận không phát sinh phí. Nếu còn đơn thiếu dữ liệu trong kỳ, ứng dụng tạm ẩn kết quả lãi lỗ. Dữ liệu chỉ lưu trên trình duyệt, chưa đối soát tự động với sàn.

## Theo dõi tư vấn từ bài viết

Mở [Xưởng nội dung](https://becam131618.github.io/Smart-ai-smerece/#noi-dung), chọn bài đã duyệt và **Thử tư vấn từ bài này**. Chọn **Lưu tóm tắt & hẹn chăm sóc** để ghi nhận hồ sơ cùng nguồn bài khi có sự đồng ý của khách. Dùng biệt danh khi thử nghiệm.

Trở lại bài và mở **Hồ sơ từ bài này**. Danh sách sắp theo ngày hẹn, mỗi khách hiện một lần và loại khách đã ngừng chăm sóc. Chạm tên để tiếp tục. Ứng dụng chỉ mở lại ngữ cảnh bài gần nhất nếu phiên bản còn được duyệt, khớp kho và đúng sản phẩm đang quan tâm. Khi sửa bài hoặc duyệt lại, danh sách của phiên bản trước không chuyển sang phiên bản mới. Ghi chú lịch sử vẫn ở hồ sơ khách.

Gợi ý chăm sóc dựa trên giá, ngân sách và giai đoạn. Chỉ dùng để mô phỏng, không tự gửi tin, không nhập khách từ mạng xã hội. Hồ sơ cũ không có thông tin bài vẫn dùng được. Bản xuất JSON thông thường chứa dữ liệu cá nhân không mã hóa.

## Bộ nội dung trên điện thoại

Mở [Xưởng nội dung](https://becam131618.github.io/Smart-ai-smerece/#noi-dung), chọn **Trọn bộ 7 mục**, chọn sản phẩm rồi điền nhóm khách và đặc điểm đã kiểm chứng. Chọn **Tạo bộ 7 bản nháp**. Ứng dụng soạn theo mẫu trên thiết bị, mỗi lần tạo là một bộ riêng.

Chạm từng mục để kiểm tra bài Facebook, kịch bản TikTok, quảng cáo, YouTube Shorts, tư vấn, câu lệnh tạo ảnh và câu lệnh tạo video. Có thể biên tập từng mục bằng trợ lý có sẵn. Lưu thay đổi và duyệt từng mục. Khi đủ bảy mục khớp với kho, chọn **Tải bộ nội dung (.txt)**. Tệp chứa văn bản và liên kết mua hàng ở các mục bán hàng. Hai câu lệnh sản xuất không kèm liên kết. Không xuất ảnh hoặc video, không tự đăng bài.

Nếu giá hoặc liên kết thay đổi, hãy tạo bộ mới. Dữ liệu cũ vẫn đọc được. Bản nháp trước 4.4 không có trường tùy chọn packId sẽ tiếp tục hoạt động độc lập.

## Trợ lý cho bảy vai trò

Mở [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong) → **Công việc theo sản phẩm** → chọn mã → **Xem phân công** → **Bắt đầu giao việc**. Trong từng bước chọn **Giao việc cho trợ lý AI**. Nhập mục tiêu, xem yêu cầu và kiểm tra nội dung trước khi gửi.

- Trên GitHub Pages, chọn **Sao chép yêu cầu**, chuyển sang ứng dụng AI bạn tin dùng và dán kết quả trở lại. Loại thông tin riêng tư trước khi gửi đi. Không tự gọi dịch vụ AI.
- Trên máy riêng, thiết lập Ollama theo mục bên dưới, dùng mô hình cục bộ đã tải. Chạy `pnpm run ai` trên laptop hoặc `pnpm run ai:phone` với Tailscale cho điện thoại. Mở địa chỉ riêng do chương trình in ra và nhập mã ghép nối trong phiên. Chọn **Chạy với Ollama**. Bản riêng và GitHub Pages lưu dữ liệu riêng theo địa chỉ, cần sao lưu và nhập lại khi chuyển.
- Kiểm tra đề xuất và chọn **Lưu kết quả chờ duyệt**. Việc này thay kết quả hiện tại, không ghi đè bản nháp, không đăng bài. Chỉ khi duyệt, bước sau mới nhận bàn giao. Quy trình bảy bước vẫn theo thứ tự cố định, mỗi bước chạy khi người dùng yêu cầu.

Máy chủ nhận yêu cầu POST tại `/api/team` với cùng điều kiện ghép nối như trình biên tập. Dữ liệu gửi gồm yêu cầu, một số trường sản phẩm, tối đa 450 ký tự mỗi kết quả trước đã duyệt và bước hiện tại, cùng phản hồi sửa. Bỏ trường ảnh, liên kết mua hàng và dữ liệu hồ sơ khách hàng. Văn bản do người dùng nhập vẫn có thể chứa thông tin riêng. Yêu cầu và phản hồi giới hạn 6.000 ký tự.

## Danh mục theo sàn trên điện thoại

1. Mở [Danh mục theo sàn](https://becam131618.github.io/Smart-ai-smerece/#nguon-san) và chọn Shopee, Lazada, TikTok Shop hoặc Droppii. Nút mở trang sàn để bạn đăng nhập riêng. Dấu ✓ chỉ báo danh mục đã lưu trên thiết bị.
2. Nếu được cấp danh mục, chọn CSV hoặc JSON trên điện thoại, hoặc nhập URL công khai cho phép đọc qua CORS. Google Sheets công khai cũng được hỗ trợ. Không nhập khóa, URL có mã truy cập hoặc dữ liệu khách hàng. Mỗi sàn lưu một nguồn, tối đa 5 MB và 1.000 sản phẩm.
3. Dùng mẫu cột CSV tải trong ứng dụng hoặc JSON mảng sản phẩm theo định dạng dự án. Cần mã, tên, giá đồng, liên kết gốc đầy đủ của sàn và URL ảnh HTTPS. JSON cần thêm ngành hàng. Có thể bổ sung nhà bán, tỷ lệ hoa hồng theo phần trăm và số bán hai tuần. Shopee còn hỗ trợ tệp Affiliate theo hướng dẫn riêng. Tệp xuất của từng sàn có thể cần đổi tên cột hoặc chuyển định dạng. Không tự tạo link tiếp thị.
4. Chọn **Tìm trong nguồn đã lưu** để chỉ dùng các danh mục này, theo yêu cầu tìm hàng ở đầu trang. **Tìm hàng** thông thường cũng dùng các nguồn khác đã bật. Quét lại URL mỗi lần tìm. Dữ liệu tệp giữ nguyên tới khi thay tệp. Ảnh tải từ máy chủ nguồn khi xem. Hãy đối chiếu trang gốc trước khi duyệt, đặc biệt với Droppii vì chỉ kiểm tra tên miền và đường dẫn khác trang chủ.
5. Để tự quét URL khi mở Tổng quan mỗi ngày, chọn [Săn hàng mỗi ngày](https://becam131618.github.io/Smart-ai-smerece/#san-moi) → **Thiết lập** hoặc **Chỉnh** → **Các URL đã lưu theo sàn**. Sàn lỗi giữ mốc riêng để đối chiếu khi kết nối lại. Đổi URL chỉ đặt lại mốc của sàn đó. Nếu tất cả cùng lỗi, ứng dụng báo lỗi và giữ kết quả trước. Chọn **Tăng theo tuần và có hoa hồng** khi có kết quả đủ điều kiện. Tỷ lệ do nguồn cung cấp, cần kiểm tra lại quyền hưởng hoa hồng. Ứng dụng không chạy nền khi đóng.
6. **Gỡ nguồn** dừng sử dụng nguồn cho các lần tìm tiếp theo. Kho và kết quả theo dõi cũ vẫn còn. Dùng **Dừng theo dõi** để xóa danh sách theo dõi. URL và dữ liệu tệp ở IndexedDB của trình duyệt, độc lập với bản sao lưu kinh doanh.

Kết nối danh mục không cấp quyền truy cập tài khoản. Shopee có tùy chọn API qua máy chủ riêng khi được phê duyệt. Chưa có API tài khoản Lazada, TikTok Shop hay Droppii trong bản này.

## Xu hướng hôm nay

Mở [Săn hàng mỗi ngày](https://becam131618.github.io/Smart-ai-smerece/#san-moi), chọn **Thiết lập** và quét nguồn. Khi có kết quả ngoài kho, xem số sản phẩm có dữ liệu tuần còn mới và chạm một trong tối đa ba gợi ý để đối chiếu giá, nhà bán và liên kết trước khi duyệt.

- **Tăng theo tuần** cần kỳ kết thúc cách đây 1–7 ngày, tuần trước có ít nhất 10 lượt bán, tuần sau tăng từ 5 lượt và 10%.
- **Tín hiệu sớm** dùng bộ đếm lượt bán từ URL danh mục hoặc Tiki. Mở Tổng quan cùng giờ trong ba ngày liên tiếp theo giờ Việt Nam. Hai khoảng quét cần dài 20–28 giờ mỗi khoảng. Ứng dụng quy đổi mức tăng về 24 giờ, yêu cầu mức đầu từ 5 và mức sau tăng thêm ít nhất 5 lượt và 25%. Dữ liệu cập nhật trễ có thể gây sai lệch. Không suy ra đơn hàng hay doanh thu.
- Chỉ giữ tối đa ba mốc gần nhất cho mỗi URL sản phẩm trên thiết bị. Quét cùng ngày thay mốc cuối. Đổi nguồn, mất ngày hoặc bộ đếm giảm sẽ bắt đầu lại. Danh sách cũ vẫn mở được và tích lũy mốc từ lần quét mới. Tệp nhập tay chỉ dùng số bán tuần có sẵn. Dừng theo dõi xóa các mốc này.
- Mức độ đầy đủ và ngày kết thúc kỳ giúp đánh giá dữ liệu nguồn. Ứng dụng chưa xác minh độc lập số liệu hay uy tín nhà bán. Việc quét cần mở ứng dụng.

## Từ săn hàng đến bản nháp trên điện thoại

1. Mở [Tìm hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang) hoặc chọn sản phẩm đáng xem ở **Điều hành hôm nay**. Kiểm tra ảnh, giá và trang nguồn.
2. Nếu có bước duyệt Shopee, nhấn **Duyệt vào kho**, kiểm tra phân loại và giá. Chỉ tích gắn liên kết tiếp thị sau khi đối chiếu sản phẩm và tài khoản. Khi bỏ trống, bài dùng liên kết gốc.
3. Mở **Lưu kho và tạo bản nháp** ngay trên kết quả hoặc trong hộp duyệt. Chọn **Bài Facebook** hoặc **Kịch bản TikTok**. Ứng dụng lưu sản phẩm cùng một bản nháp trên thiết bị rồi mở bài trong Xưởng nội dung.
4. Kiểm tra thông tin, sửa và duyệt bài. Mẫu soạn cục bộ không tạo video hay tự đăng. Nếu đã lưu riêng vào kho, chọn sản phẩm trong Xưởng nội dung để viết thêm.

Văn phòng kinh doanh thử nghiệm bằng tiếng Việt. Ứng dụng mặc định chạy trong trình duyệt, không cần tài khoản, dịch vụ trả phí hay khóa API.

## Điều hành hôm nay

Mở [Tổng quan trên điện thoại](https://becam131618.github.io/Smart-ai-smerece/#dieu-hanh). Thẻ đầu tiên hiện tối đa ba ưu tiên. Chọn **Xem thêm** để mở rộng. Chạm một dòng để xem đúng hồ sơ, lịch, kết quả hoặc bản nháp. Khi quay lại, danh sách được tính lại. Tên khách và ngày hẹn hiển thị trên Tổng quan, nên tránh chia sẻ màn hình khi có dữ liệu riêng.

Ứng dụng xếp khách quá hẹn trước, tiếp theo là lịch mô phỏng đến giờ và hẹn hôm nay, rồi kế hoạch đến hạn, việc cần sửa, lịch cần kiểm tra, kết quả và bản nháp. Các nhiệm vụ chưa có kết quả vẫn nằm trong **Việc hôm nay**. Không tự phê duyệt, đăng bài hoặc gửi tin.

**Sản phẩm đáng xem** lấy từ lần quét trong ngày của Săn hàng mỗi ngày. Ưu tiên sản phẩm Shopee đủ tín hiệu, sau đó là hàng tăng theo tuần, tín hiệu sớm, hàng mới, hàng có biến động và mục phù hợp khác. Loại sản phẩm có điểm dưới 4,5 hoặc số bán tuần mới giảm, ưu đãi đã hết hạn và hàng đã có trong kho. Chạm thẻ để kiểm tra đúng mặt hàng trước khi duyệt. Nếu chưa có gợi ý, chạm **Tìm sản phẩm ngoài kho** hoặc thiết lập nguồn bên dưới. Việc xếp thứ tự dùng quy tắc cục bộ, không đưa dữ liệu khách vào truy vấn tìm hàng.

## Săn hàng mỗi ngày trên điện thoại

1. Mở [Tổng quan](https://becam131618.github.io/Smart-ai-smerece/#san-moi) → **Săn hàng mỗi ngày → Thiết lập**. Chọn một nguồn theo dõi. Tiki công khai là thử nghiệm, chỉ lọc theo từ khóa và giá, không có hoa hồng. Để trống để dò chủ đề trên Wikipedia tiếng Việt và tìm sản phẩm Tiki. Các dịch vụ có thể chặn truy vấn.
2. Với Shopee, chọn **Tệp Shopee hoặc nhà cung cấp** để dùng CSV hoặc JSON chuẩn trong [SHOPEE.md](SHOPEE.md), tối đa 5 MB. Dùng **Cập nhật tệp** với bản mới từ cùng nguồn để so sánh. Nếu nhà cung cấp có danh mục công khai HTTPS hỗ trợ CORS, chọn **URL danh mục CSV hoặc JSON** để tự đọc. Chỉ dùng nguồn được phép, không nhập khóa, thông tin cá nhân hoặc URL có mã truy cập.
3. Nhập tiêu chí như “tai nghe dưới 200k” rồi chọn **Quét và lưu theo dõi**. Tiki và URL được quét lại khi mở Tổng quan sang ngày mới theo giờ Việt Nam hoặc khi Tổng quan đang mở và nhận biết ngày mới. Có thể **Quét lại nguồn** thủ công. Cần mở ứng dụng và có mạng để đọc nguồn trực tuyến. Khi lỗi, ứng dụng giữ kết quả trước đó. Danh sách từ ngày trước cần cập nhật trước khi duyệt.
4. Lần đầu tạo mốc. **Mới** là mã nguồn hoặc liên kết vừa xuất hiện so với lần quét thành công trước. **Biến động** cho biết thay đổi giá niêm yết thấp nhất, hoa hồng hoặc số đã bán nếu có dữ liệu. Số đã bán thay đổi giữa hai lần quét chưa đủ để kết luận xu hướng. Cả ba nhóm chỉ hiện sản phẩm ngoài kho còn phù hợp. Xem ảnh và kiểm tra liên kết trước khi duyệt. Sau khi duyệt, mở phân công theo mã sản phẩm.
5. **Dừng theo dõi** xóa danh sách theo dõi riêng, giữ nguyên kho. Bộ lọc, URL, dữ liệu sản phẩm và liên kết của lần quét được lưu cục bộ trong IndexedDB, không mã hóa và không nằm trong bản sao lưu kho. Chỉ duy trì một danh sách trên trình duyệt hiện tại. Tính năng quét danh mục trước đây ở Sản phẩm chờ duyệt có thiết lập riêng.

Thử bằng `python tests/watch.py` trên cổng 4173 với Chromium và Playwright. Kịch bản dùng nguồn mô phỏng và đồng hồ kiểm thử.

## Săn sản phẩm Shopee trên điện thoại

1. Mở [Săn hàng → Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate). Nếu chưa có tài khoản, chọn **Dò chủ đề cho Shopee** hoặc nhập từ khóa rồi mở tìm kiếm trên Shopee.
2. Trong Safari, mở trang danh sách công khai, chờ giá và ảnh tải xong. Chọn **Chia sẻ → Tùy chọn → Kho lưu trữ web** nếu có, rồi **Lưu vào Tệp**. Quay lại ứng dụng và chọn **Quét trang Shopee đã lưu**. Tính năng thử nghiệm chỉ lấy các mục nhận diện được từ bản lưu. Nếu trang động thiếu thông tin, dùng **Dán chia sẻ từ Shopee** cho từng sản phẩm hoặc **Chọn tệp sản phẩm** với tệp ưu đãi.
3. Xem lý do xếp hạng dưới ảnh. Thử nhập “tai nghe dưới 200k” và chọn **Lọc lại trên danh sách Shopee vừa đọc**. Bản lưu trang không xác nhận hoa hồng hoặc lượt bán tăng theo tuần. Tham khảo [hướng dẫn dữ liệu Shopee](SHOPEE.md) khi có tệp số bán.
4. Chọn **Duyệt vào kho**, đối chiếu trang gốc, điền phân loại và giá nếu cần. Xác nhận riêng liên kết tiếp thị sau khi kiểm tra. Chọn **Lưu kho và mở phân công 7 nhân viên** để xem trước công việc. Bạn quyết định khi nào bắt đầu.

Bản GitHub Pages chưa tự đọc tài khoản hoặc quét toàn sàn Shopee. Đã thử với tệp và phản hồi mô phỏng trên Chromium 360 px bằng `python tests/shopee_phone.py`, `python tests/shopee_weeks.py` và `python tests/shopee_api.py`. Cần đối chiếu thêm với trang Shopee thực tế trên iPhone.

## Việc tiếp theo của cả đội trên điện thoại

1. Mở [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong). Chọn quy trình đang có hoặc chọn sản phẩm → **Xem phân công** → **Bắt đầu giao việc**. Từ Tổng quan, bạn cũng có thể thử lệnh “Lập chiến dịch Facebook và TikTok cho SP001” rồi chọn **Xem quy trình 7 nhân viên**. Đây là quy trình cố định cho hai định dạng trên. Muốn giao đồng thời theo các định dạng khác trong lệnh, dùng **Xác nhận giao việc** ở phần bên dưới.
2. Duyệt từng kết quả. Từ bước nội dung, mở **Tiến độ theo sản phẩm**. Nút **Việc tiếp theo** dẫn đến đúng bài, lịch hoặc khách cần xử lý. Nút **← Văn phòng AI** đưa bạn trở lại quy trình. Dòng “Khi nhận việc” của Marketing và phân tích kinh doanh ghi số liệu lúc bàn giao. Bảng tiến độ tính lại khi dữ liệu thay đổi.
3. Chọn **Kiểm tra nội dung** và duyệt từng bài trong Xưởng nội dung. Nếu đã xóa bài, **Tạo bản nháp mới** tạo lại theo mẫu, không phục hồi phần sửa cũ. Kiểm tra các lịch cũ nếu có. Chọn **Đặt lịch cho bài**, kiểm tra giờ, tạo lịch và duyệt riêng. Khi đến hạn, **Chạy thử riêng bài này** chỉ chạy mô phỏng lịch đang chọn. Số lịch đã duyệt bao gồm lịch đã chạy còn khớp với bài trong quy trình.
4. Chọn **Thử tư vấn** hoặc **Thử tư vấn từ bài này** ở từng bài đã duyệt. Nếu kết quả của nhân viên bán hàng đã được duyệt, phòng thử dùng lời mở đầu đó. Không đưa dữ liệu riêng của khách vào kết quả dùng chung. Lưu tóm tắt và chọn ngày hẹn để thử nhắc việc.
5. Khách đến hẹn được ưu tiên theo ngày hẹn cũ nhất, sau đó tới lịch đến hạn và các việc duyệt bài, xử lý lịch. Mở **Khách quan tâm** để chọn hồ sơ khác. Ứng dụng chỉ ghép hồ sơ còn chăm sóc, có mã hoặc cặp mã và tên trùng sản phẩm. Đây là danh sách quan tâm theo kho, chưa xác định khách đến từ bài hay kênh nào.

Ứng dụng xử lý cục bộ, không tự liên hệ khách hoặc đăng bài. Bản sao lưu phiên bản 1 tiếp tục dùng được. Chạy `python tests/team_work.py` với Playwright, Chromium và ứng dụng tại cổng 4173 để kiểm tra luồng trên màn hình 360 px.

## Tư vấn và hẹn chăm sóc trên điện thoại

1. Mở [Bán hàng AI](https://becam131618.github.io/Smart-ai-smerece/#tu-van). Nếu còn kho mẫu, thử “Tôi cần tai nghe dưới 500k để học online”. Kiểm tra mục **Đang ghi nhớ**. Khi có nhiều lựa chọn, chọn mã khách quan tâm.
2. Thử hỏi “Gửi link”, rồi đổi thành “Tối đa 300k” và hỏi “Mẫu này giá bao nhiêu?”. Ứng dụng lọc các gợi ý mới theo ngân sách. **Dưới** loại giá bằng hạn mức, **Tối đa** cho phép bằng hạn mức. Chọn **Bỏ ngân sách** nếu khách đổi ý. Liên kết chỉ có khi mặt hàng đã được gắn URL.
3. Chọn **Lưu tóm tắt & hẹn chăm sóc**. Dùng biệt danh thử nghiệm hoặc chọn hồ sơ có sẵn. Kiểm tra nhu cầu, giá, mã hàng, sửa nếu cần rồi chọn ngày hẹn và lưu. Tóm tắt được thêm vào lịch sử. Muốn bỏ hẹn, xóa ngày hẹn và lưu lại.
4. Mở [Khách hàng](https://becam131618.github.io/Smart-ai-smerece/#khach-hang) → **Tiếp tục tư vấn** hoặc mở khách đến hạn từ **Việc hôm nay** → **Lưu và tiếp tục tư vấn**. Nếu tên hoặc mã đã đổi, hãy kiểm tra lại sản phẩm trong kho. Hồ sơ **Ngừng chăm sóc** không được nhắc hoặc chọn để tiếp tục.
5. Chọn **Cuộc trò chuyện mới** trước khi đổi khách. Trong phòng mở từ bài đã duyệt, bài gốc vẫn là điểm tham chiếu. Thoát phòng để đổi bài.

Tư vấn dùng quy tắc cục bộ, có thể hiểu thiếu ý khách. Ứng dụng không gửi tin hay tạo đơn. Hội thoại tạm thời mất khi rời phòng hoặc tải lại. Chỉ lưu tóm tắt đã kiểm tra với sự đồng ý của khách. Hồ sơ và tệp sao lưu không mã hóa, chưa đồng bộ thiết bị. Đóng tab cũ trước khi dùng bản mới. Bản sao lưu phiên bản 1 vẫn đọc được, trường `customers[].budget` là tùy chọn, gồm `limit` theo đồng và `strict` cho mức “Dưới”.

Kiểm tra trên màn hình 360 px bằng `python tests/consulting.py` với bản dựng chạy ở cổng 4173, Python Playwright và Chromium.

## Từ bản nháp đến lịch đăng và tư vấn trên iPhone

1. Mở [Xưởng nội dung](https://becam131618.github.io/Smart-ai-smerece/#noi-dung), chọn mặt hàng và định dạng, bấm **Tạo bản nháp**. Nếu có quy trình 7 nhân viên, mở bài từ **Văn phòng AI → Bản nháp của quy trình**. Kiểm tra giá, nội dung và liên kết rồi bấm **Duyệt nội dung**. Lưu các chỉnh sửa và duyệt lại để dùng phiên bản mới.
2. Ngay dưới bài đã duyệt trong Xưởng hoặc Văn phòng AI, chọn **Đặt lịch mô phỏng**. Kiểm tra kênh và giờ theo thiết bị. Nếu chiến dịch có lịch dự kiến còn ở tương lai, ứng dụng dùng giờ đó. Nếu không, ứng dụng gợi ý sau một giờ. Chọn **Tạo lịch chờ duyệt** để mở đúng mục trong Lịch đăng bài. Muốn thử nhiều kênh, đặt từng kênh hoặc dùng biểu mẫu đầy đủ ở Lịch đăng bài.
3. Chọn **Duyệt lịch** riêng cho từng kênh. Đặt nhanh sẽ chặn lịch chưa chạy của cùng bài trên cùng kênh. Chạm lịch hiện có để sửa hoặc xóa. Khi đổi bài, giá, liên kết hoặc hủy duyệt nội dung, lịch chưa chạy sẽ hiện **Cần lập lại**. Nhật ký đã chạy vẫn được giữ. Ưu tiên dùng **Mở bài gốc** để đối chiếu.
4. Chọn **Thử tư vấn từ bài này** ở bài đã duyệt hoặc mục lịch đã duyệt còn khớp bản gốc. Phòng thử hiện đúng mã, giá, lời mở đầu và liên kết mua nếu có. Khi có liên kết tiếp thị, ứng dụng ưu tiên liên kết này và hiển thị thông báo hoa hồng. Hỏi “Mẫu trong bài giá bao nhiêu?” để quay về mặt hàng gốc sau khi xem lựa chọn khác. Gợi ý mẫu thay thế theo nhóm và hai từ đầu của tên sản phẩm có thể bỏ sót tên gọi khác. Mặt hàng mẫu được tách khỏi hàng thật trong chế độ tư vấn theo bài.
5. Dùng nút quay lại phía trên để trở về lịch, bài hoặc quy trình vừa xem. Lịch lưu trên trình duyệt. Hội thoại thử và đường đi qua các màn hình không nằm trong bản sao lưu. Không gửi tin, đặt hàng hoặc đăng bài lên mạng xã hội. Chạy `python tests/distribution.py` và `python tests/shopee_api.py` với bản xem trước cổng 4173 để kiểm tra bằng dữ liệu thử.

## Bàn giao theo mã sản phẩm trên iPhone

1. Mở [Văn phòng AI](https://becam131618.github.io/Smart-ai-smerece/#van-phong), chọn một mặt hàng trong **Sản phẩm trong kho → Xem phân công**. Có thể thử với SP001 (mẫu). Từ kết quả **Tìm hàng** vừa duyệt vào kho, chạm **Giao việc cho 7 nhân viên AI**. Từ **Kho**, chạm **Văn phòng AI** bên dưới sản phẩm.
2. Kiểm tra tên, mã, giá, nguồn và bảy vai trò. Chọn **Bắt đầu giao việc**. Trợ lý dùng quy tắc và mẫu văn bản trên thiết bị. Mỗi mã chỉ có một quy trình bàn giao tại một thời điểm. Các lệnh giao việc tự do và chiến dịch bốn bản nháp trong Marketing hoạt động riêng.
3. Chọn **Duyệt và chuyển** để hoàn thành bước hiện tại và tạo nhiệm vụ cho người kế tiếp. Xem kết quả trước đó ở mục **Bàn giao từ**. Nếu cần sửa, chạm **Yêu cầu sửa**, nêu lý do, chọn **Trả lại để sửa**, chỉnh kết quả thủ công và **Trình lại kết quả**. Bật lại nhân viên đang tạm dừng trong Văn phòng AI trước khi giao việc.
4. Khi đến vai trò sản xuất nội dung, mở từng bản nháp Facebook và TikTok trong **Bản nháp của quy trình**. Duyệt bài riêng trong Xưởng nội dung rồi quay lại bằng **← Văn phòng AI**. Chỉnh kết quả nhiệm vụ không sửa nội dung bài. Duyệt đủ 7 bước không tự đăng, gửi tin hay tạo đơn. Hoa hồng chỉ là ước tính.
5. Để tiếp tục sau khi tải lại trang, mở **Văn phòng AI → Công việc theo sản phẩm** hoặc chạm nhiệm vụ trong **Việc hôm nay**. Khi thông tin hàng như giá hoặc liên kết đổi, ứng dụng dừng bàn giao. Đối chiếu với kho, đóng quy trình cũ và tạo lại nếu cần. Đóng quy trình loại nhiệm vụ đang chờ và giữ bản nháp, nhiệm vụ đã duyệt cùng lịch sử từng nhân viên.

Vẫn dùng định dạng sao lưu 1. Khi mở dữ liệu cũ, ứng dụng khởi tạo danh sách quy trình rỗng nếu thiếu trường `teams`. Mỗi quy trình lưu thông tin hàng tại thời điểm giao việc (trừ ảnh), mã nhiệm vụ, mã bản nháp và yêu cầu chỉnh sửa nếu có. Bản sao lưu có thể chứa liên kết tiếp thị. Giữ tệp riêng tư và đóng phiên bản cũ trước khi mở bản mới. Kiểm thử tính tương thích bằng `pnpm test` và kiểm tra luồng chạm bằng `python tests/handoff.py` khi đang chạy bản xem trước cổng 4173.

## Shopee Affiliate trên iPhone

Mở [Shopee Affiliate](https://becam131618.github.io/Smart-ai-smerece/#shopee-affiliate) và bấm **Dò chủ đề cho Shopee** để tìm theo lượt đọc trên Wikipedia tiếng Việt. Nếu có tệp tổng lượt bán tích lũy, dùng **Theo dõi lượt bán theo tuần** lưu ba ngày chốt cách nhau 7 ngày. Khi bạn bấm **Tìm hàng**, ứng dụng tự dùng lại danh sách mới nhất còn hạn và tính mức tăng cho từng mã đủ dữ liệu. Kiểm tra biến thể và liên kết tiếp thị trước khi lưu vào kho. [Hướng dẫn sử dụng, định dạng tệp và thiết lập Windows](SHOPEE.md). Truy vấn trực tiếp là tính năng thử nghiệm trên máy chủ riêng khi có quyền Open API, đã kiểm tra với dữ liệu mô phỏng.

## Tìm hàng ngoài kho trên điện thoại

Mở [Săn hàng](https://becam131618.github.io/Smart-ai-smerece/#tim-hang). Chọn **Tìm hàng** để dò tự động hoặc nhập “tai nghe dưới 500k”, “quạt Shopee tối đa 300.000đ, hoa hồng từ 10%”. Bộ lọc theo quy tắc nhận từ khóa, một sàn, trần giá và sàn hoa hồng. “Dưới” và “trên” loại mức bằng ngưỡng. “Tối đa” và “từ” bao gồm mức bằng ngưỡng. Kiểm tra tiêu chí hiển thị sau khi tìm.

- Khi để trống, ứng dụng dò 40 chủ đề tiêu dùng thuộc năm nhóm trên Wikipedia tiếng Việt. Khi nhập từ khóa, ứng dụng thử tra tên bài hoặc nhóm tương ứng. So sánh hai tuần trọn ngày theo UTC, bỏ ngày hiện tại, chấp nhận nguồn chậm tối đa hai ngày so với hôm qua. Bỏ chuỗi thiếu ngày. Chỉ liệt kê chủ đề có ít nhất 30 lượt đọc tuần trước, tăng tối thiểu 10 lượt và 10%. Lượt đọc trên toàn thế giới của bài tiếng Việt chỉ gợi ý chủ đề để kiểm tra thêm. Chưa có bằng chứng về mức tăng đơn hàng tại Việt Nam.
- Thử đọc danh sách công khai từ Tiki theo từ khóa hoặc tối đa hai chủ đề tăng mạnh nhất. Khi không có tín hiệu và không gõ từ khóa, thử nhóm điện gia dụng. Chỉ giữ sản phẩm có mã khớp URL, ảnh nguồn và giá. Bỏ qua truy vấn Tiki nếu yêu cầu sàn khác, có điều kiện hoa hồng hoặc chỉ lấy sản phẩm tăng lượt bán theo tuần. Nguồn thử nghiệm có thể bị từ chối, đổi định dạng hoặc giới hạn CORS.
- Trong **Nguồn hàng và đăng nhập**, mở cổng chính thức để đăng nhập trên sàn. Chưa có đồng bộ tài khoản sàn. Các nút tìm trên sàn và Google Trends mở trang bên ngoài theo từ khóa, cần kiểm tra bộ lọc tại đó. Muốn quét hàng từ đối tác, chọn **Kết nối danh mục nhà cung cấp**, dán URL công khai CSV, JSON hoặc Google Sheets, chọn **Quét ngay → Tự quét khi mở**. Sau đó bấm **Tìm hàng** để lấy lại dữ liệu từ URL này. Để dùng thêm danh mục, xem hướng dẫn bên dưới.
- Danh sách mới loại mẫu đã gắn nhãn, mục thiếu URL và liên kết trùng với kho hoặc nguồn đã đọc trước. Khi lọc hoa hồng, bỏ mục thiếu tỷ lệ. Ưu tiên mức tăng tuyệt đối của lượt bán theo tuần khi đủ điều kiện. Tiếp theo là lượt tìm có tăng hay không, điểm nghiên cứu, số đã bán và số đánh giá nếu có. Chưa xác minh số liệu đối tác. Điểm hiện tại vẫn theo quy tắc 0.2, chưa áp dụng trọng số dự kiến trong [lộ trình](ROADMAP.md).
- Kiểm tra **Xem nguồn → Duyệt vào kho → Mở chiến dịch**. Kết quả tìm tạm thời biến mất khi rời màn hình. Kho giữ thông tin sản phẩm đã duyệt theo định dạng sao lưu cũ. Không tự tạo liên kết Affiliate, không gửi bài hay chi tiền.
- Chỉ nhập từ khóa sản phẩm công khai. Khi tìm, trình duyệt có thể gửi từ khóa đến Wikipedia tiếng Việt và Tiki, liên hệ danh mục đã bật và tải ảnh từ nguồn. Không nhập dữ liệu cá nhân, mật khẩu, OTP hay khóa API. Nếu nguồn bị chặn, mở tìm kiếm trên sàn và dán liên kết sản phẩm để xem lại.
- Chạy `python tests/finder.py` với bản xem trước cổng 4173, Playwright và Chromium. Kịch bản 360 px sử dụng phản hồi giả lập để kiểm tra cả lúc nguồn không truy cập được.

### Quét nhiều nguồn và so sánh nhà bán

1. Trong **Nguồn hàng và đăng nhập → Kết nối danh mục nhà cung cấp**, dán URL HTTPS công khai, chọn **Quét ngay** rồi **Thêm nguồn cho Tìm hàng**. Lặp lại cho tối đa bốn danh mục bổ sung. Chỉ nguồn chính bật **Tự quét khi mở** được tải mỗi lần vào Săn hàng. Bấm **Tìm hàng** để quét lại cả năm danh mục cùng các nguồn công khai phù hợp. Nguồn lỗi được báo riêng. Gỡ nguồn bổ sung trong **Nguồn hàng và đăng nhập**. Với nguồn chính, chọn **Tắt tự quét**.
2. Nếu có tệp riêng, nhập tiêu chí nếu muốn, mở **Phân tích tệp nhà cung cấp → Chọn tệp để phân tích**. Tối đa năm tệp CSV hoặc JSON, mỗi tệp tối đa 5 MB và 1.000 dòng. Thao tác này bỏ qua truy vấn trực tuyến, đọc một lần rồi bỏ tệp. Trình duyệt vẫn tải ảnh từ đường dẫn nguồn. Dùng lại tệp nếu đổi từ khóa. Có thể tải mẫu tiêu đề CSV tại đây.
3. Chạm **Lượt bán tăng** hoặc nhập “tai nghe có lượt bán tăng”. Chọn **Chọn so sánh** trên hai kết quả để đối chiếu nhà bán, giá, hoa hồng dự kiến, nguồn hàng và số bán. Kiểm tra quy cách, ngày kết thúc và phí trước khi chọn. Nếu hai nguồn dùng chung mã nhưng liên kết khác nhau, Tìm hàng cấp hậu tố như `-2` cho mã kho và giữ mã nguồn ban đầu. Mã trong từng danh mục vẫn phải duy nhất. Hệ thống không tự xác nhận hai sản phẩm là cùng biến thể.
4. Bấm **Chọn vào kho** rồi **Mở chiến dịch** nếu muốn tiếp tục. Tên nhà bán và hai kỳ bán đi kèm sản phẩm đã duyệt. Khi đổi tên, mã hoặc liên kết trong kho, ứng dụng yêu cầu xác nhận trước khi tách thông tin nguồn cũ.

### Quy ước số bán trong danh mục

Dùng các cột hiện có, gồm mã, tên, giá và liên kết HTTPS. Nên kèm URL ảnh gốc, nhà bán, ngành hàng và tỷ lệ hoa hồng. Nếu có số bán theo tuần, điền đủ ba trường cuối, nếu không hãy bỏ trống cả ba. Hai kỳ là hai tuần liên tiếp, không chồng lấn.

| Tiêu đề CSV | Trường JSON | Ý nghĩa |
| --- | --- | --- |
| Nhà bán | `seller` | Tên theo nguồn |
| Đã bán 7 ngày trước | `weeklySales.previous` | Số bán từ ngày kết thúc trừ 13 đến ngày kết thúc trừ 7 |
| Đã bán 7 ngày | `weeklySales.current` | Số bán từ ngày kết thúc trừ 6 đến hết ngày kết thúc |
| Đến ngày | `weeklySales.end` | Ngày cuối tuần gần nhất, dạng YYYY-MM-DD |

Trong JSON, `weeklySales` là một đối tượng. Số bán phải là số nguyên không âm. Dòng thiếu một phần hoặc sai ngày bị loại. Bộ lọc thử nghiệm yêu cầu kỳ gần nhất kết thúc từ hôm qua đến bảy ngày trước theo giờ Việt Nam, tuần trước từ 10 lượt bán và tuần sau tăng ít nhất 5 lượt đồng thời đạt mức tăng 10% trở lên. Không tính phần trăm khi mốc trước bằng 0. Số tích lũy trên trang sản phẩm, số lượt đọc Wikipedia và số lượt tìm đều không thay thế được số bán hai tuần. Các ngưỡng này dùng để sàng lọc, không đảm bảo lợi nhuận.

**Mốc trên thiết bị.** Mỗi lần bấm **Tìm hàng** và nhận được kết quả trực tuyến, ứng dụng đối chiếu giá, tỷ lệ hoa hồng và số bán tích lũy nếu có với lần quét trước cùng nguồn, liên kết, mã, tên và nhà bán. Giữ tối đa 5.500 mốc gần nhất trong IndexedDB, bỏ mốc quá 30 ngày ở lần ghi tiếp theo. Nguồn lỗi không xóa dữ liệu của lần quét thành công trước. Dùng **Nhập nguồn → Theo dõi biến động → Xóa mốc so sánh** để xóa các mốc của cả hai chế độ. Mốc và danh sách URL lưu riêng trên thiết bị, không nằm trong sao lưu. Các trường mới trên sản phẩm là tùy chọn, bản sao lưu phiên bản 1 cũ vẫn đọc được. Chạy `python tests/market.py` để thử quy trình trên màn hình 360 px bằng nguồn giả lập.

## Cài và chạy

Dùng Node.js 24 và pnpm trên Windows, Linux hoặc macOS. Mở terminal tại thư mục chứa package.json.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Mở địa chỉ Local mà Vite in ra. Nếu Windows chặn pnpm.ps1, dùng pnpm.cmd trong PowerShell hoặc dùng Command Prompt.

### Thử trên điện thoại

Trên máy tính cùng Wi-Fi riêng với điện thoại, trong thư mục dự án đã cài thư viện, chạy

```sh
pnpm run build
pnpm run preview --host 0.0.0.0 --port 4173 --strictPort
```

Mở địa chỉ Network của Vite trên điện thoại, ví dụ http://192.168.1.20:4173 với IP thực của máy tính. Chỉ cho phép qua tường lửa mạng riêng. Không dùng localhost trên điện thoại. Dừng bằng Ctrl+C. Máy đám mây không nằm trên Wi-Fi của bạn.

## Ảnh từ nguồn sản phẩm trên điện thoại

Với liên kết rút gọn dạng `https://vn.shp.ee/MÃ`, có thể mở ứng dụng kèm `#shopee/MÃ` để mở màn hình nhận diện riêng trong Săn hàng. Nếu đã lưu, bạn sẽ thấy sản phẩm khớp liên kết trong kho. Chọn **Về danh sách săn hàng** để xem các sản phẩm khác và hàng mẫu. Bấm **Nhận diện và điền thông tin** để thử tải ảnh, không tự lưu sản phẩm. Nếu không đọc được ảnh, chọn **Mở sản phẩm trên Shopee** và thử lại bằng URL đầy đủ nếu có. Khi dán nội dung chia sẻ kèm đúng một đường dẫn ảnh Shopee được hỗ trợ, ứng dụng có thể nhận cả ảnh không có đuôi tệp. Tùy trình duyệt và nội dung sao chép, liên kết rút gọn có thể chỉ chứa văn bản. Chạy `python tests/shopee.py` với máy chủ xem thử tại cổng 4173 để kiểm tra bằng dữ liệu mô phỏng.

- Trong **Săn hàng**, dán chia sẻ có liên kết HTTPS rồi bấm **Nhận diện và điền thông tin**. Nếu văn bản có URL ảnh riêng, ứng dụng ưu tiên URL đó. Nếu thiếu, ứng dụng thử đọc dữ liệu Product trong JSON-LD, Open Graph hoặc Twitter Card trên trang sản phẩm. Hãy kiểm tra ảnh và biến thể trước khi lưu. Chạm ảnh để xem lớn và kiểm tra tên miền ảnh.
- Khi quét CSV hoặc dán Google Sheets, dùng cột **Ảnh sản phẩm** chứa đường dẫn ảnh HTTPS trực tiếp, mỗi dòng một sản phẩm. Ảnh chèn trong ô không đi kèm văn bản đã sao chép. JSON nhận trường `photo`, `imageUrl`, `image_url`, `image`, `images` hoặc `thumbnail`. Dùng link mua hàng riêng trong `url`. Xóa nhãn Mẫu khi sửa tệp mẫu thành danh mục của mình.
- Với hàng thiếu ảnh, chọn **Lấy ảnh** tại Săn hàng để thử đọc trang có liên kết. Khi nguồn đổi ảnh, quét lại và mở **Ảnh mới cho … sản phẩm trong kho**. Chỉ đề nghị thay khi trùng mã, tên và đường dẫn. Xem trước rồi chọn **Cập nhật ảnh kho**. Ảnh riêng đã lưu trên máy không bị thay bằng danh mục. Giá, liên kết mua, liên kết tiếp thị và điểm số được giữ nguyên.
- GitHub Pages chỉ đọc được trang cho phép trình duyệt truy cập (CORS). Sàn có thể yêu cầu đăng nhập, chặn tải ảnh, chỉ hiển thị sau khi chạy JavaScript hoặc dùng ảnh đại diện chung. Lúc đó ưu tiên danh mục chính thức từ nhà cung cấp. Không cần tải ảnh từ điện thoại. Không lấy ảnh từ sản phẩm khác theo tên. Các mặt hàng mẫu tích hợp không có trang bán dùng ảnh có nhãn **Minh họa AI**.
- Dùng nguồn đáng tin cậy và ảnh được phép sử dụng. Khi xem ảnh, trình duyệt liên hệ máy chủ ảnh. Ảnh trực tuyến cần mạng và có thể hết hạn. Chỉ URL ảnh được lưu trong kho và bản sao lưu. Trường `photo` tùy chọn vẫn đọc ảnh JPEG cũ, không cần đặt lại dữ liệu.
- Chạy `python tests/photos.py` khi bản preview đang chạy ở cổng 4173 để thử bằng nguồn mô phỏng trên màn hình 360 px.

### Khi liên kết bị chặn trên iPhone

1. Mở trang chi tiết của một sản phẩm công khai trong Safari, đợi trang tải xong. Chọn **Chia sẻ → Tùy chọn → Kho lưu trữ web** (Web Archive) nếu trình duyệt có tùy chọn này, sau đó **Lưu vào Tệp**.
2. Vào **Săn hàng → Nhập trang từ Safari → Chọn bản lưu trang**. Chọn tệp `.webarchive` vừa lưu. Không cần chọn ảnh từ thư viện. Ứng dụng cũng nhận tệp HTML có địa chỉ gốc trong `canonical` hoặc `og:url`.
3. Soát lại thông tin trên phiếu, chọn đúng giá và nhóm nếu còn trống rồi bấm **Lưu**. Phiếu dùng URL trong bản lưu, bỏ phần truy vấn của URL sản phẩm Shopee. Hãy kiểm tra đúng mặt hàng, vì ứng dụng không thể đối chiếu liên kết rút gọn bị chặn với trang bạn chọn. Thao tác này không tạo liên kết Affiliate.

Ứng dụng chỉ đọc tài liệu chính của bản lưu Safari dạng nhị phân, không tải tệp lên máy chủ, chạy mã trang hoặc đọc ảnh từ thư viện. Chỉ chọn trang công khai không có dữ liệu cá nhân. Bản lưu tối đa 30 MB, phần HTML UTF-8 tối đa 6 MB. Ảnh cần đường dẫn HTTPS còn hoạt động. Nếu có nhiều sản phẩm hoặc không tìm thấy URL ảnh, ứng dụng báo lỗi. Không hỗ trợ tệp PDF, trang đăng nhập hay nhận diện ảnh bằng cách đoán tên. Với liên kết cho phép đọc và bản lưu trang, ứng dụng ưu tiên dữ liệu Product, Open Graph, và chỉ gợi ý giá VND rõ ràng. Chạy `python tests/safari.py` để thử với tệp nhị phân được tạo bằng plistlib và nguồn mô phỏng.

## Dùng thử

- Tổng quan hiển thị số liệu từ dữ liệu hiện có. Lần đầu có 20 sản phẩm với giá mẫu, 7 nhân viên và 4 nhiệm vụ mẫu. Biểu tượng trăng đổi giao diện, chuông báo việc chờ và liên kết thiếu.
- Gõ “Viết bài giới thiệu bình giữ nhiệt”, chọn Giao việc, kiểm tra người nhận rồi lưu. Chọn nhiệm vụ để đổi trạng thái, nhập kết quả hoặc xóa. Trong Văn phòng AI, chọn nhân viên để xem lịch sử, đổi tên, quyền mô tả hoặc tạm dừng nhận việc. Việc đang giao cho người tạm dừng cần chuyển người hoặc bật lại trước khi sửa.
- Kho sản phẩm hỗ trợ mã duy nhất, giá nguyên dương, nhóm và liên kết HTTPS tùy chọn. Chọn bút để sửa. Chỉ dùng liên kết đáng tin cậy.
- Bán hàng AI mô phỏng và nhớ sản phẩm trong phiên. Thử “Tôi muốn mua SP001” hoặc “tai nghe”. Nếu đã lưu URL cho sản phẩm, tư vấn tự đưa liên kết. Nếu chưa, chỉ hiện thông tin mẫu. Không gọi mô hình, không tạo đơn hay gửi tin.
- Cài đặt và kết nối lưu địa chỉ dịch vụ dự kiến. Không đưa bí mật vào URL. Xuất JSON trước khi chuyển máy, đổi cổng hoặc xóa dữ liệu trình duyệt. Nhập bản tin cậy sẽ thay toàn bộ dữ liệu sau xác nhận. File không mã hóa. IndexedDB tách theo thiết bị, trình duyệt và nguồn trang. Dùng một tab để tránh ghi đè. Hội thoại thử chỉ tồn tại khi đang mở phòng.
- Khách hàng quản lý hồ sơ và ngày hẹn. Báo cáo tổng hợp sổ đơn hàng và hoạt động cục bộ.

## Kiểm tra và triển khai

```sh
pnpm run typecheck
pnpm run lint
pnpm test
pnpm run build
```

Kiểm thử trình duyệt tùy chọn dùng Python 3, chạy pip install playwright và python -m playwright install chromium. Giữ máy chủ preview ở cổng 4173 rồi chạy python tests/mobile.py trong terminal khác. Bài thử dùng hồ sơ trình duyệt tạm.

Có thể phục vụ thư mục dist ở gốc máy chủ tĩnh HTTPS trên Docker, VPS hoặc Cloud. Máy chủ preview chỉ dành cho kiểm thử. Bản tĩnh chuyển dữ liệu qua tệp.

## Cấu trúc

- src/main.tsx điều hướng, giao diện và trạng thái chung. Office, Products, Settings chứa giao diện nghiệp vụ.
- src/model.ts định nghĩa kiểu, kiểm tra dữ liệu và phân công theo từ khóa. src/seed.ts tạo dữ liệu lần đầu.
- src/services.ts chứa bộ lưu IndexedDB và SalesAdapter. Khi tích hợp dịch vụ từ xa, thêm lớp máy chủ để giữ bí mật, kiểm tra quyền và chuyển giao diện gọi sang bất đồng bộ.

## GitHub Pages

Trang thử nghiệm công khai dùng nhánh gh-pages, thư mục gốc. Chỉ đưa nội dung dist và tệp .nojekyll lên nhánh này. Vite dùng đường dẫn tương đối để tải tài nguyên dưới tên kho. Không đưa tệp sao lưu, cấu hình cá nhân hoặc khóa dịch vụ vào bản phát hành.

Sau khi cập nhật studio/09-tools, chạy pnpm install --frozen-lockfile, pnpm run lint, pnpm test và pnpm run build. Kiểm tra bằng pnpm run preview và bài thử trình duyệt trước khi cập nhật gh-pages. Đẩy main riêng lẻ sẽ không cập nhật trang web. Dữ liệu trên địa chỉ Cloud cũ không tự chuyển sang trang mới.

## Dùng phiên bản 0.2

- Mở Săn sản phẩm, chọn Chấm điểm hoặc tải mẫu JSON rồi nhập lại để thử. Tìm theo nhóm, tên hoặc nhà cung cấp. Dán liên kết HTTPS và tự điền chi tiết để thêm vào kho. Tệp nhập phải là mảng theo mẫu, không trùng mã.
- Chọn hai sản phẩm đã chấm để so sánh. Với cùng mặt hàng từ hai nguồn cung, dùng hai mã khác nhau. Dữ liệu do người dùng nhập chưa được xác minh. Điểm dùng để sàng lọc theo giả định, không dự báo doanh thu. So sánh lượt tìm của hai tháng tương đương. Quy tắc tính điểm được ghi trong mục nhập JSON.
- Trong Văn phòng AI, ghi kết quả rồi lưu. Mở báo cáo để duyệt, từ chối hoặc chuyển giao nhiệm vụ. Đây là mô phỏng thủ công trên một thiết bị.
- Trong Bán hàng AI, thử “SP001”, “đắt quá”, “so sánh”. Gợi ý dựa trên giá và nhóm, có thể gồm mặt hàng khác công dụng. Dùng Cuộc trò chuyện mới để xóa ngữ cảnh.
- Giữ nguyên IndexedDB smart-v1 và định dạng sao lưu 1. Các trường nguồn, nghiên cứu và duyệt là tùy chọn. Dữ liệu cũ thiếu nguồn hiện “Chưa rõ nguồn”. Đóng tab cũ trước khi dùng phiên bản mới để tránh ghi đè. Sao lưu trước khi nhập tệp thay thế.

## Săn tự động 0.3

Trong Săn sản phẩm, chọn Quét thử 3 mẫu để chạy với public/demo.json. Mọi kết quả cần được bạn chọn lưu. Chế độ dán đọc một sản phẩm từ nội dung chia sẻ HTTPS. Tên, mã và nhóm là gợi ý. Kiểm tra giá, biến thể và đích đến trước khi lưu. Nếu thiếu mã, ứng dụng sinh mã nội bộ. Trình duyệt thử đọc ảnh công khai từ trang sản phẩm. Ứng dụng không tạo link tiếp thị.

Để săn theo danh mục, dùng URL JSON công khai do nhà cung cấp cho phép truy cập từ trình duyệt (CORS). Dùng mảng theo public/demo.json, giá bằng đồng, bỏ origin mẫu và đặt research.sample thành false cho số liệu thật. Nếu thiếu research, ứng dụng không tính điểm. Quét tối đa 1.000 dòng, bỏ dòng lỗi, mã hoặc liên kết trùng và mặt hàng đã có trong kho. Lọc theo từ khóa, mức giá trần và hoa hồng tối thiểu. Kết quả không tự cập nhật giá các mặt hàng đã lưu.

Sau khi quét thành công, có thể bật Tự quét khi mở. Chỉ URL được lưu riêng trong localStorage trên trình duyệt hiện tại, không nằm trong sao lưu. Tắt tự quét để xóa URL. Không có tiến trình nền khi đóng trang. Tuyệt đối không nhập URL chứa thông tin bí mật.

## Theo dõi danh mục 0.4

Trong Săn sản phẩm, mở Quét tệp CSV hoặc JSON từ điện thoại. Tải tệp mẫu rồi chọn tệp để thử. Nhập tệp cập nhật cùng tên để xem thay đổi. Chỉ dùng cùng tên cho cùng một nguồn. Với URL công khai, dùng cùng địa chỉ HTTPS qua các lần quét. Không đưa khóa hoặc mã truy cập vào URL.

CSV dùng UTF-8, dấu phẩy, chấm phẩy hoặc tab. Mỗi dòng cần mã duy nhất (SKU, Mã sản phẩm hoặc Product ID), tên (Tên sản phẩm hoặc Product Name) và giá nguyên bằng đồng (Giá bán hoặc Price). Tùy chọn Ngành hàng, Hoa hồng (8 hoặc 8% đều là tám phần trăm), Link sản phẩm HTTPS. Xem public/mau.csv. Tệp tối đa 5 MB, danh mục tối đa 1.000 dòng. Ước tính hoa hồng bằng giá nhân tỷ lệ, chưa tính điều kiện của sàn. Không có doanh thu hoặc đơn hàng được ghi nhận.

Lần quét hợp lệ đầu tiên tạo mốc. Các lần sau so mã, giá và tỷ lệ hoa hồng, kể cả sản phẩm trong kho. Không kết luận hết hàng khi mã biến mất. Tệp có dòng lỗi hoặc mã lặp không thay mốc. Mốc được lưu trong IndexedDB riêng cho 10 nguồn gần nhất, nằm ngoài bản sao lưu. Xóa tại Theo dõi biến động. Kho và bản sao lưu cũ vẫn dùng được vì trường feedCommission là tùy chọn. Quét danh mục công khai hoạt động độc lập với API Shopee.

## Tiếp thị liên kết 0.5

Trong Marketing, chọn mã trong kho, nhập tên chương trình, tỷ lệ phần trăm và liên kết HTTPS do chương trình cấp. Chọn Kiểm tra trước khi lưu, đối chiếu tên miền và sản phẩm, tích chọn rồi áp dụng. Kiểm tra được một số mã sàn trên URL đầy đủ. Tự xác nhận đích của link rút gọn. Không nhập khóa hoặc mật khẩu.

Để ghép nhiều mã, tải mẫu theo kho trong Ghép hàng loạt bằng CSV. Giữ mã khớp với kho, điền ba cột cuối và xóa dòng không dùng. Tệp CSV UTF-8 tối đa 5 MB, 1.000 dòng. Tỷ lệ 8,5 hoặc 8,5% tương ứng 8,5 phần trăm. Dùng dấu chấm phẩy làm dấu phân cách hoặc đặt số thập phân có dấu phẩy trong dấu ngoặc kép nếu dùng CSV phân cách bằng dấu phẩy.

Liên kết đã duyệt được ưu tiên trong kho và phòng tư vấn. Chọn Gỡ trong Marketing để trở lại liên kết gốc. Sửa tên, mã hoặc liên kết gốc yêu cầu xác nhận gỡ. Trường affiliate là tùy chọn trong bản sao lưu cũ. Bản sao lưu mới chứa URL tiếp thị, cần giữ riêng tư. Danh mục quét không thể tự đặt trường affiliate. Tỷ lệ tự nhập tách khỏi số liệu nghiên cứu. Số tiền dự kiến chưa tính điều kiện của từng chương trình. Chưa có theo dõi lượt nhấp hoặc đối soát đơn.

## Xưởng nội dung 0.6

Chọn sản phẩm và một trong năm định dạng. Có thể thêm nhóm khách hàng và điểm nổi bật đã xác minh. Tạo bản nháp sẽ lưu ngay một bản mới trong thư viện. Sau khi sửa văn bản, chọn Lưu chỉnh sửa trước khi chuyển trang. Kiểm tra giá, thông tin và đích đến rồi chọn Duyệt nội dung để bật Sao chép. Nếu trình duyệt chặn quyền sao chép, chọn văn bản xem trước để sao chép thủ công.

Bài Facebook, kịch bản TikTok và quảng cáo ưu tiên liên kết tiếp thị kèm thông báo hoa hồng, sau đó dùng liên kết gốc. Thiếu cả hai thì mời nhắn tin. Câu lệnh tạo ảnh và video chỉ là văn bản. Các mẫu chạy cục bộ, không dùng mô hình AI hoặc đăng bài. Nội dung từ sản phẩm mẫu có nhãn thử nghiệm.

Bản nháp ghi lại thông tin sản phẩm lúc tạo. Khi giá, tên, nhóm hoặc liên kết dùng trong bài thay đổi, cần tạo lại trước khi duyệt hoặc dùng nút sao chép. Tệp sao lưu chứa bản nháp và có thể chứa liên kết tiếp thị cũ. Tệp trước 0.6 được đọc với thư viện trống. Giữ bản sao lưu riêng tư.

## Lịch đăng bài và Tự động hóa 0.7

1. Trong Xưởng nội dung, tạo và duyệt bài Facebook, kịch bản TikTok hoặc quảng cáo. Câu lệnh tạo ảnh và video không dùng để lên lịch.
2. Mở Lịch đăng bài, chọn bản đã duyệt, một hoặc nhiều kênh và giờ theo thiết bị. Chọn Tạo lịch. Mỗi kênh có một lịch riêng. Không đặt hai lịch đang chờ cùng kênh trong cùng một phút. Dùng bộ lọc ngày và kênh để tìm bài.
3. Xem trước và duyệt lịch từng kênh. Giờ hiện tại hay quá khứ dùng để thử ngay. Sửa lịch phải duyệt lại. Nếu bản nháp bị xóa, sửa, hủy duyệt hoặc thông tin sản phẩm không còn khớp, lịch chuyển sang Cần lập lại. Chọn một bản hợp lệ khác hoặc xóa lịch.
4. Trong Tự động hóa, chạy thử các lịch đã đến hạn hoặc bật tự chạy. Ứng dụng kiểm tra khoảng 10 giây một lần khi trang hiển thị, kể cả lúc đang xem mục khác. Tải lại trang hoặc nhập bản sao lưu sẽ tắt tự chạy. Chỉ sử dụng một tab để tránh ghi đè. Không có kết nối đăng bài, gửi tin hay chạy nền khi trình duyệt đóng.
5. Nhật ký phân biệt thời gian dự kiến và lúc mô phỏng. Lịch đã chạy giữ một bản nội dung gồm cả URL cũ cho tới khi xóa lịch. Sao lưu JSON bao gồm các lịch và nhật ký. Bản cũ chưa có trường posts sẽ khởi tạo danh sách trống.

## Khách hàng và Báo cáo 0.8

Trong Khách hàng, dùng biệt danh, thêm nhu cầu, sản phẩm quan tâm và ngày hẹn. Cập nhật hồ sơ để ghi thêm lịch sử tư vấn. Chuông và bộ lọc đến hẹn tính cả ngày hôm nay và các hẹn quá hạn theo thiết bị. Sau khi liên hệ, đổi hoặc xóa ngày hẹn. Giai đoạn Ngừng chăm sóc tắt nhắc. Không tự gửi tin. Khi xóa khách, ghi chú trong hồ sơ bị xóa, đơn hàng vẫn còn và bỏ liên kết với khách. Không ghi thông tin cá nhân vào trường mã đơn hay tên hàng.

Trong Báo cáo, chọn Ghi đơn để nhập một đơn đã phát sinh. Dùng mã đơn duy nhất và giá trị bằng đồng. Chọn một sản phẩm hoặc nhập tên nhóm cho cả đơn. Báo cáo gộp theo nhãn sản phẩm đã nhập. Tháng lọc theo ngày đặt. Chỉ đơn Hoàn tất được cộng vào giá trị đơn và hoa hồng. Sửa trạng thái sang Hoàn trả hoặc Đã hủy để loại đơn khỏi tổng. Chưa xử lý hoàn một phần hoặc đối soát với sàn. Số liệu hoạt động là tổng toàn thời gian trên thiết bị, bao gồm cả mẫu và mô phỏng.

Dữ liệu nằm trong trình duyệt của bạn trên cùng nguồn web. Kho trong trình duyệt không được mã hóa bởi ứng dụng. Chỉ dùng dữ liệu tối thiểu được phép lưu và tránh thông tin nhạy cảm. Tệp sao lưu chứa cả hồ sơ khách, ghi chú và đơn. Không tải tệp lên kho công khai. Xóa hồ sơ không xóa các bản sao lưu trước đó. Tệp cũ thiếu customers và orders được mở với hai danh sách trống.

## Trợ lý điều hành 0.9

Trong Tổng quan hoặc Văn phòng AI, nhập “Lập chiến dịch Facebook và TikTok cho SP001” rồi chọn Phân tích lệnh. Có thể bấm Thử chiến dịch để dùng sản phẩm đầu tiên. Kiểm tra sản phẩm, các phần việc và số bản nháp trước khi xác nhận. Khi một nhân viên cần thiết đang tạm dừng, lệnh chưa được lưu.

- Dùng một mã hoặc tên đầy đủ. Các cụm “nghiên cứu thị trường”, “kiểm tra kho”, “viết bài Facebook”, “kịch bản TikTok”, “tiếp thị”, “tư vấn” và “phân tích hoa hồng” chọn các phần việc tương ứng. Kiểm tra kỹ phần xem trước vì bộ quy tắc không hiểu mọi cách diễn đạt.
- Kết quả cục bộ chuyển đến Văn phòng AI để xem xét. Bản nháp mới nằm trong Xưởng nội dung, chưa được duyệt và chưa lên lịch. Các vai trò mô phỏng dùng chung thông tin sản phẩm, không gọi mô hình bên ngoài hay truy cập sàn.
- Lệnh “Phân tích hoa hồng cho mẫu này” dùng sản phẩm gần nhất đã xác nhận nếu mã và tên vẫn khớp. Xóa lịch sử lệnh sẽ xóa ngữ cảnh, giữ nhiệm vụ và bản nháp. Tệp sao lưu cũ thiếu commands được đọc với lịch sử trống. Không điền bí mật trong lệnh.
- Trong Bán hàng AI, thử “Tai nghe dưới 500k” hoặc “Công nghệ tối đa 300.000đ”. Có thể hỏi tiếp “Ngân sách 1,5 triệu”. Gợi ý dựa trên mã, nhóm hoặc phần đầu tên sản phẩm, không xác nhận tồn kho hay giá trực tuyến.

## Cài đặt và sử dụng 1.0

- Trên iPhone, mở trang bằng Safari, chọn Chia sẻ, Thêm vào Màn hình chính rồi Thêm. Nếu có tùy chọn Mở dưới dạng ứng dụng web, hãy bật. Android dùng Cài đặt ứng dụng trong Chrome.
- Xuất sao lưu trước khi chuyển môi trường. Mở biểu tượng lần đầu khi có mạng và đợi trang tải xong. Nếu thư viện trống, nhập bản sao lưu trong Cài đặt. Hệ điều hành có thể tách dữ liệu trang web đã cài khỏi dữ liệu trình duyệt hoặc xóa bộ nhớ đệm. Ứng dụng không đồng bộ qua mạng.
- Bản build dùng service worker theo phạm vi thư mục. Có thể mở lại giao diện ngoại tuyến sau khi lưu đệm thành công. Cần mạng để tải danh mục bên ngoài, mở liên kết hoặc nhận cập nhật. Nếu vẫn dùng bản cũ, đóng tất cả cửa sổ ứng dụng và mở lại khi có mạng. Không xóa dữ liệu trang khi chưa sao lưu.
- Biểu đồ 7 ngày tính lượt mô phỏng theo thời điểm chạy hoặc giá trị đơn hoàn tất theo ngày đặt. Tiến độ tính toàn bộ nhiệm vụ, kể cả mẫu.
- Trong Kho, chọn Sửa rồi chọn ảnh JPEG, PNG hoặc WebP tối đa 10 MB. Trình duyệt thu nhỏ cạnh dài tối đa 640 px, chuyển thành JPEG. Trường photo tùy chọn tương thích bản sao lưu cũ. Dùng ảnh bạn có quyền sử dụng. Ảnh lưu trên thiết bị và làm tăng kích thước tệp sao lưu.

### Biên tập bằng Ollama tùy chọn trên máy cá nhân

GitHub Pages chỉ phục vụ ứng dụng tĩnh. Không đặt khóa API trong Vite hay kho mã. Chế độ sau dành cho phát triển trên máy cá nhân với Node 24, Ollama và một mô hình đã có sẵn trong máy. Đặt OLLAMA_NO_CLOUD=1 cho tiến trình Ollama và khởi động lại dịch vụ trước khi sử dụng. Chọn đúng tên mô hình cục bộ từ ollama list.

Trong PowerShell, chạy pnpm install --frozen-lockfile và pnpm run build, sau đó đặt biến và khởi động máy chủ như sau.

```powershell
$env:OLLAMA_MODEL = "ten-mo-hinh-cuc-bo"
pnpm run ai
```

Mở http://127.0.0.1:4317 trên chính máy đó. Tạo bản nháp trong Xưởng nội dung rồi chọn Biên tập với Ollama. Chỉ khi nhấn nút, ứng dụng gửi phần văn bản đang sửa đến máy chủ cục bộ, không đính kèm kho, hồ sơ khách hoặc chân bài tự sinh. Không nhập thông tin nhạy cảm. Kiểm tra đề xuất, chọn Dùng đề xuất rồi lưu và duyệt lại. Mô hình có thể tạo thông tin sai.

Máy chủ thử nghiệm chỉ nghe loopback, nhận POST cùng nguồn với JSON chứa body tối đa 6.000 ký tự và chỉ gọi Ollama tại 127.0.0.1 cổng 11434. Không mở cổng ra Internet. Chưa có xác thực nhiều người dùng. Để dùng iPhone, xem [hướng dẫn kết nối riêng](PHONE.md). GitHub Pages không gọi mô hình này.

Chạy pnpm run test:server để thử máy chủ. Khi Ollama đã tắt, dùng OLLAMA_MODEL=mock với pnpm run ai và chạy python tests/local_ai.py ở terminal khác để thử đầu cuối bằng phản hồi giả lập. Chạy python tests/pwa.py với bản preview ở cổng 4173 để kiểm tra ảnh và tải lại khi mất mạng.

## Dùng hằng ngày trên điện thoại

Ở Tổng quan, chạm một ô trong **Việc hôm nay** để mở danh sách. Hẹn khách gồm cả các hẹn quá hạn. Công việc và bản nháp gồm cả mục còn chờ duyệt từ trước. Chạm từng dòng để xử lý rồi chọn **← Việc hôm nay** để trở lại. Dùng **Thêm khách** hoặc **Ghi đơn** để nhập nhanh.

Chạm biểu tượng điều chỉnh cạnh ngày để chọn bốn lối tắt bên cạnh Tổng quan. Chọn một mục đã có để đổi chỗ rồi nhấn **Lưu lối tắt**. Tùy chọn này chỉ lưu ở trình duyệt hiện tại, không nằm trong bản sao lưu. Danh sách cập nhật khi mở lại ứng dụng, không gửi thông báo nền.

Chạy thêm `python tests/daily.py` với Chromium, Playwright và bản xem trước ở cổng 4173 để kiểm tra thao tác chạm.

### Lọc nhanh khi săn sản phẩm

Vào **Săn hàng → Quét thử 3 mẫu → Xem kết quả**. Nhập giá trần, hoa hồng tối thiểu, chọn cách xếp và nhấn **Lưu bộ lọc**. Một bộ lọc chung áp dụng cho các lần quét tiếp theo trên trình duyệt này, kể cả nguồn tự quét. **Xóa bộ lọc** khôi phục thứ tự mặc định. Hoa hồng ước tính bằng giá nhân tỷ lệ nguồn cung cấp, chưa tính giới hạn, phí hoặc hoàn đơn.

### Dùng Google Sheets trên điện thoại

1. Dùng [mẫu CSV](public/mau.csv) hoặc tạo các cột **Mã sản phẩm**, **Tên sản phẩm**, **Giá bán**, **Ngành hàng**, **Hoa hồng**, **Link sản phẩm**. Mỗi mã một dòng, tối đa 1.000 dòng. Nhập giá nguyên bằng đồng và tỷ lệ dạng 8%. Xóa các dòng mẫu trước khi nhập hàng thật.
2. Với bảng riêng tư, sao chép vùng dữ liệu gồm hàng tiêu đề. Mở **Săn hàng → Dán bảng từ Google Sheets → Quét bảng đã dán**. Nếu ứng dụng chỉ sao chép được một ô, có thể dùng tệp CSV. Dán bảng không tạo mốc so sánh.
3. Với bảng sản phẩm đã cho phép mọi người có liên kết xem, dán đường dẫn chia sẻ vào **Quét danh mục nhà cung cấp**. Chọn **Quét ngay**, kiểm tra kết quả rồi bật **Tự quét khi mở**. Ứng dụng đọc trang theo gid trên liên kết hoặc trang đầu nếu thiếu gid. Nếu Google chặn đọc chéo miền, dùng cách dán bảng.
4. Chỉ chia sẻ tệp dành riêng cho dữ liệu công khai. Quyền xem có thể áp dụng cho cả tệp. Không đưa thông tin khách hàng, khóa hoặc dữ liệu nội bộ vào tệp đó. Ứng dụng chỉ đọc khi mở mục săn hàng hoặc quét thủ công.

### Bắt đầu tiếp thị liên kết

Vào **Marketing → Bắt đầu làm Affiliate**, mở một sàn và xem hướng dẫn. Đăng ký trực tiếp với sàn và tự cập nhật trạng thái sau mỗi bước. Tiến độ lưu riêng trong trình duyệt, ngoài tệp sao lưu. Thay đổi trạng thái không gửi hồ sơ, xác minh tài khoản hay kết nối API. Khi được duyệt, dùng liên kết tiếp thị do sàn cấp cho đúng sản phẩm. Không nhập mật khẩu, OTP hoặc giấy tờ vào ứng dụng.

### Chọn thương hiệu đầu tiên

Vào Marketing, mở danh sách đề xuất ngành hàng, chỉnh tên rồi chọn thử hoặc duyệt. Danh sách tính lại theo kho. Khi có dữ liệu ngoài mẫu, các mục gắn nhãn mẫu bị loại. Đặt ngành cho sản phẩm chưa phân nhóm và chấm điểm ở Săn hàng. Điểm trung bình chỉ tính các sản phẩm đã chấm, không đại diện toàn thị trường. Tên dựa trên mẫu gợi ý, cần tự kiểm tra trước khi đăng ký. Duyệt chỉ lưu một lựa chọn, không tạo kênh. Bản sao lưu cũ thiếu trường brand sẽ khôi phục với lựa chọn trống.

### Kế hoạch 30 ngày

Trong Marketing, chọn thương hiệu rồi nhấn **Bắt đầu kế hoạch 30 ngày**. Ngày đầu là ngày bấm theo giờ thiết bị. Tổng quan → Việc hôm nay → Công việc gom các ngày đến hạn chưa xong thành một dòng. Chạm để mở việc đầu tiên. Mở toàn bộ kế hoạch để thay đổi dấu hoàn thành. Lộ trình dùng mẫu cố định theo tên và ngành, không tự đăng bài. Tiến độ nằm trong bản sao lưu. Bản cũ thiếu brand.plan vẫn dùng được và chưa bắt đầu kế hoạch. Bỏ hoặc thay thương hiệu sẽ xóa tiến độ sau khi xác nhận.

### Báo cáo nghiên cứu trên điện thoại

Trong **Săn hàng → Báo cáo nghiên cứu**, xem tối đa ba sản phẩm ưu tiên theo điểm nghiên cứu rồi đến tiền hoa hồng ước tính. Khi kho trống, chọn **Xem báo cáo mẫu**. Sản phẩm gắn nhãn mẫu hoặc có phiếu chấm mẫu nằm riêng. Nếu chưa có điểm, thứ tự không phản ánh nhu cầu thị trường.

Nhập chi phí bình quân mỗi đơn bằng đồng. Tỷ lệ lần lượt lấy từ liên kết Affiliate, phiếu chấm hoặc danh mục. Số còn lại bằng giá nhân tỷ lệ, làm tròn đến đồng rồi trừ chi phí nhập trong lần xem. Phép tính chưa xét trần, hoàn đơn hay khả năng chuyển đổi.

Chọn **Duyệt ý tưởng và tạo nháp** để lưu kịch bản TikTok vào Xưởng nội dung và ghi lịch sử nhân viên nghiên cứu. Kịch bản vẫn cần duyệt riêng. Phân tích dùng quy tắc cục bộ, không đăng bài hoặc truy vấn sàn.

### Dùng riêng trên iPhone

Mở Tổng quan → Bắt đầu trên điện thoại. Dùng cùng một trình duyệt để giữ dữ liệu. Có thể săn hàng, chọn thương hiệu và soạn bản nháp theo mẫu mà chưa cần kết nối laptop. Trong Cài đặt, chọn Xuất sao lưu hoặc mở bảng chia sẻ nếu có hỗ trợ rồi chọn Lưu vào Tệp. Kiểm tra tệp JSON trong ứng dụng Tệp. Tệp chưa mã hóa, cần bảo quản riêng tư.

Khi chuyển máy sau này, sao lưu cả hai kho trước. Xem số liệu trong hộp xác nhận và hủy nếu cần giữ dữ liệu đích. Nhập tệp thay toàn bộ kho, chưa hỗ trợ gộp hoặc đồng bộ tự động. Tùy chọn trình duyệt, nguồn tự quét, mốc so sánh và trạng thái đăng ký Affiliate không đi kèm.

### Soạn và tiếp tục trên điện thoại

Trong Kho, nhấn **Soạn nội dung** dưới sản phẩm để chọn sẵn mã. Trong Săn hàng → Báo cáo nghiên cứu, chọn **Mở bản nháp TikTok** nếu đã có kịch bản chưa duyệt khớp với thông tin hiện tại.

Sau khi tạo bản nháp, Xưởng nội dung nhớ bản mở gần nhất và giữ tạm văn bản đang sửa trong cùng thẻ trình duyệt nếu được phép. Nhấn **Lưu chỉnh sửa** trước khi đóng thẻ hoặc sao lưu. Bản tạm không có trong tệp sao lưu. **Bỏ chỉnh sửa** khôi phục văn bản đã lưu. Nhập một bản sao lưu sẽ xóa bản tạm của thẻ hiện tại.

### Dùng ChatGPT trên iPhone

- Trong Săn hàng → Báo cáo nghiên cứu, chọn kho đã nhập hoặc mẫu rồi chọn **Phân tích cùng ChatGPT**. Yêu cầu chứa tối đa ba sản phẩm cùng các chỉ số liên quan.
- Trong Xưởng nội dung, mở bản nháp còn khớp với kho rồi chọn **Biên tập cùng ChatGPT**. Chọn cách viết, đọc kỹ nội dung và bỏ thông tin nhạy cảm ở bản gốc trước khi sao chép.
- Chọn **Sao chép yêu cầu → Mở ChatGPT ở thẻ mới**, tự dán và gửi. Nếu trình duyệt chặn sao chép, chọn văn bản thủ công. ChatGPT cần mạng và có thể yêu cầu đăng nhập hoặc áp dụng giới hạn sử dụng.
- Để biên tập, quay về thẻ cũ, dán câu trả lời, kiểm tra thông số rồi chọn **Dùng bản sửa → Lưu chỉnh sửa**. Duyệt riêng sau khi kiểm tra. Không có kết nối API, tự gửi hoặc tự đăng. Phần nhận xét nghiên cứu nằm trong cuộc trò chuyện ChatGPT.

### Duyệt sản phẩm trên Tổng quan

Cuộn đến **Sản phẩm chờ duyệt**. Khi chưa bật quét, chọn **Thử duyệt 3 mẫu** để luyện tập với danh mục mẫu bỏ qua giới hạn lọc. Sản phẩm đã có trong kho không hiện lại. Duyệt mẫu sẽ lưu vào kho với nhãn mẫu.

Để dùng danh mục công khai, vào Săn hàng, quét URL rồi chọn **Tự quét khi mở** và lưu bộ lọc. Quay lại Tổng quan → **Bật quét trên Tổng quan**. Trình duyệt liên hệ nguồn khi mở Tổng quan và dùng lại kết quả trong cùng ngày ở phiên hiện tại. Tải lại trang hoặc chọn **Quét lại ngay** để lấy dữ liệu mới. Không chạy khi đóng ứng dụng. Quét trên Tổng quan không cập nhật mốc so sánh của Săn hàng.

Xem tối đa ba mục cùng lúc. Duyệt để thêm từng mục vào kho, hoặc tạm ẩn đến khi rời màn hình hay quét lại. Tắt quét trên Tổng quan vẫn giữ thiết lập ở Săn hàng. Tắt tự quét trong Săn hàng sẽ tắt cả hai. Thử bằng `python tests/inbox.py` với bản xem trước ở cổng 4173.

### Chiến dịch đa kênh

Vào Marketing → Chiến dịch đa kênh → Tạo chiến dịch. Chọn mã, giờ bắt đầu trong tương lai và nhập thông tin đã kiểm chứng. Nhấn **Tạo 4 bản nháp** để tạo bài Facebook, kịch bản TikTok, YouTube Shorts và tư vấn. Ba kênh công khai có giờ dự kiến cách nhau một ngày theo giờ thiết bị. Chưa tạo tệp video.

Chạm từng dòng để sửa và duyệt trong Xưởng nội dung, rồi dùng **← Marketing** để quay lại. Chọn **Thêm vào lịch mô phỏng**, sau đó duyệt riêng trong Lịch đăng bài. Nếu giờ dự kiến đã qua hoặc trùng lịch, chọn giờ khác trong Lịch đăng bài. Kịch bản tư vấn không thể lên lịch đăng. Không có thao tác gửi hay đăng thật.

Chiến dịch nhóm các bản nháp theo trường campaign tùy chọn. Bản sao cũ vẫn mở được, các bản nháp cũ nằm riêng. Xóa hết bản nháp trong một nhóm sẽ loại nhóm đó khỏi Marketing. Dùng bản 2.3 trở lên để nhập dữ liệu có định dạng mới.

### Từ báo cáo đến chiến dịch trên điện thoại

Trong **Săn hàng → Báo cáo nghiên cứu**, nhập chi phí dự kiến mỗi đơn bằng chữ số (ví dụ `10000`, không có dấu phân cách). Để trống khi chưa biết, nhập 0 nếu không có chi phí. Báo cáo dùng số liệu trong kho và tách dữ liệu gắn nhãn mẫu. Mở **Xem báo cáo mẫu** để tập thử. Nếu chưa có mẫu đã chấm, chọn **Quét thử 3 mẫu** ở phần Nhập nguồn rồi lưu một mục vào kho.

- **Đáng thử** khi điểm và uy tín cùng đạt ít nhất 70/100, cạnh tranh dưới 60/100, lượt tìm tháng này tăng từ mốc dương, tỷ lệ dùng tính hoa hồng khớp phiếu chấm và hoa hồng ước tính vượt chi phí đã nhập.
- **Tạm hoãn** khi hoa hồng ước tính bằng 0 hoặc không vượt chi phí.
- **Cần kiểm tra** cho các trường hợp còn lại. Chạm **Bổ sung số liệu** hoặc **Xem lại phiếu chấm** để cập nhật. Nếu phiếu là dữ liệu thực, kiểm tra lựa chọn Số liệu mô phỏng trước khi lưu.

Đây là ngưỡng tham khảo do ứng dụng đặt, không phải dự báo doanh số. Báo cáo ưu tiên nhóm đáng thử rồi xét điểm và hoa hồng. Chạm từng nhóm để lọc toàn kho đang xem. Xem thêm theo từng nhóm ba mục. Yêu cầu chuyển sang ChatGPT chỉ gồm tối đa ba mục đầu của kết quả lọc.

Chạm **Mở chiến dịch cho** mã cần thử để điền sẵn sản phẩm trong Marketing. Kiểm tra sản phẩm, đối tượng và thời gian trước khi nhấn **Tạo 4 bản nháp**. Việc mở biểu mẫu không tạo lịch hay đăng bài.
