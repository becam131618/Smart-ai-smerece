# Lịch sử cập nhật

## 8.50.0 — Tra liên kết và săn hàng

- Thêm kiểm tra hai sàn trên thiết bị, báo kết quả đọc trang tìm kiếm, ảnh nguồn, mã và giá chi tiết riêng cho từng sàn.
- Giữ kết quả khi tìm Shopee và Lazada gặp lỗi một nguồn. Phân biệt dữ liệu công khai, tệp và URL trong bảng đối chiếu.
- Tách Săn tự động và Tìm hàng theo yêu cầu. Thu gọn bộ lọc tăng lượt bán và tùy chọn riêng Shopee.
- Cho phép chọn riêng TikTok Shop hoặc Droppii để tìm trong danh mục đã nối. Hiển thị yêu cầu kết nối nếu chưa có dữ liệu.

- Sửa tìm kiếm Tổng hợp khi chưa cấu hình nguồn. Với từ khóa ghi rõ Shopee hoặc Lazada, chỉ gửi tên hàng tới sàn tương ứng và lọc giá tại chỗ. Kết nối công khai phụ thuộc quyền đọc của trình duyệt.
- Tự đối chiếu link Shopee đầy đủ hoặc rút gọn trên điện thoại khi đã lưu URL danh mục.
- Dùng đúng dòng đã xem khi phân tích, chặn liên kết mơ hồ và yêu cầu đọc lại sau 5 phút.
- Thêm kiểm thử với hai shop trùng mã sản phẩm, giá thay đổi và nguồn mất kết nối.

## 8.49.0 — Đối chiếu liên kết rút gọn

Săn hàng tự đối chiếu liên kết với tệp danh mục Shopee đã lưu. Xem trước ảnh, giá và mã sản phẩm từ tệp Shopee hoặc trang chi tiết Shopee, Lazada lưu bằng Safari. Yêu cầu xác nhận trước khi phân tích.

## 8.48.0 — Báo cáo đầu ngày

Tổng hợp các quyết định theo mức ưu tiên. Mở trực tiếp đơn, lịch, nhiệm vụ và bài sắp đến giờ. Gộp cảnh báo cùng mục và nêu lý do chưa thể bàn giao.

## 8.47.0 — Theo dõi chiến dịch trên Tổng quan

Bổ sung bộ lọc và lối mở đúng nhiệm vụ, bản nháp, lịch mô phỏng và chiến dịch. Cảnh báo khi thay đổi thông tin kho, thiếu bản nháp hoặc ưu đãi hết hạn trước giờ dự kiến.

## 8.46.0 — Chiến dịch từ bài đã duyệt

Giữ nguyên bài nguồn, tạo ba bản nháp bổ sung và giao ba nhiệm vụ. Mở nhiệm vụ ngay trong chiến dịch và chuyển từ nhiệm vụ bán hàng đến kịch bản tư vấn.

## 8.45.0 — Giao viết nội dung sau khi duyệt sản phẩm

Giao soạn bài từ Săn hàng và Kho, xem lại bản nháp từ nhiệm vụ, tránh tạo trùng bản chưa duyệt. Sắp xếp nút sửa và xóa theo chiều dọc trên điện thoại.

## 8.44.0 — Gợi ý tiếp thị theo lượt bán

Thêm danh sách tối đa ba sản phẩm tăng lượt bán, nêu dữ liệu còn thiếu, hỗ trợ so sánh nhanh hai mục đầu và chuyển đến thẻ sản phẩm.

## 8.43.0 — Gợi ý giá giảm

Tự chọn tối đa ba sản phẩm từ lịch sử giá trong kết quả đang lọc. Mở thẳng bảng giá từng ngày bằng nút Đối chiếu giá.

## 8.42.0 — Lịch sử giá trực tuyến

- Tự lưu mốc giá và số đã bán nếu có khi tìm hàng, phân biệt nguồn và mã sản phẩm. Xem từng ngày trên thẻ sản phẩm.
- Giữ dấu hiệu bộ đếm Shopee giảm khi quét lại trong ngày. Sửa nhãn nguồn Shopee công khai khi dò nhiều chủ đề.
- Dùng khóa IndexedDB riêng cho lịch sử mới, giữ dữ liệu cũ và cấu trúc sao lưu hiện có.

## 8.41.0 — Đối chiếu giá Shopee qua ba mốc

- Lưu thêm giá thấp nhất theo ngày và mã Shopee trong lịch sử cục bộ. Tương thích các mốc cũ thiếu giá.
- Xếp sản phẩm tăng lượt bán theo mức tăng tuyệt đối. Lọc theo biến động giá, xem ảnh và mở trang gốc.

## 8.40.0 — Tìm nhiều chủ đề công khai

- Thử tối đa ba chủ đề trên mỗi sàn Shopee và Lazada, tách thông tin lượt đọc khỏi tín hiệu bán hàng.
- Giữ kết quả khi một nguồn lỗi, loại sản phẩm trùng mã và các mã được báo hết hàng. Lọc theo chủ đề ngay trên điện thoại.

## 8.39.0 — Tra cứu chính xác Shopee

- Tra theo mã cửa hàng và sản phẩm qua máy chủ riêng hoặc tệp và danh mục trên điện thoại.
- Loại kết quả khác mã và không trộn nguồn khi API lỗi. Liên kết rút gọn cần mở rộng trước khi tra.

## 8.38.0 — Điều hành và duyệt lịch trên điện thoại

- Gom việc hôm nay và các bước chờ bàn giao của bảy vai trò trên trang Tổng quan.
- Thêm trung tâm duyệt lịch mô phỏng theo ngày, kênh và trạng thái. Kiểm tra lại điều kiện khi bấm duyệt.
- Giữ cấu trúc dữ liệu và lịch sử hiện có. Thử trên Chromium với màn hình 320, 360 và 430 px.

## 8.37.0 — Đổi giờ ngay dưới bài đã duyệt

- Gợi ý giờ mới cho lịch đến hạn sau khi sửa nguồn. Cho phép chọn giờ khác cho từng kênh.
- Kiểm tra trùng phút, thời điểm hiện tại, giá và hạn ưu đãi khi lưu. Giữ mã lịch và yêu cầu duyệt lại.

## 8.36.0 — Nối bản nháp với lịch sau khi đổi nguồn

- Mở bản nháp từ cảnh báo dựa trên mã bài và sản phẩm. Gộp các lịch cùng bài vào một yêu cầu duyệt nội dung.
- Cập nhật từng lịch tương lai tại chỗ, giữ mã lịch, kênh và giờ. Yêu cầu duyệt lịch riêng, giữ lịch sử đã chạy.

## 8.35.0 — Sửa liên kết nguồn ngay từ cảnh báo

- Đối chiếu sàn và mã sản phẩm, xem trước thông tin từ trang công khai hoặc bản lưu Safari.
- Giữ giá kho và liên kết tiếp thị, yêu cầu duyệt lại bản nháp đổi đường dẫn. Giữ lịch sử đã chạy.

## 8.34.0 — Giải thích lỗi nguồn hàng

- Phân biệt lỗi kết nối, thời gian chờ, kích thước, phản hồi HTTP và dữ liệu trang. Hiển thị hướng xử lý trên điện thoại.
- Thêm trường tùy chọn `reason` trong `scheduleFailures`. Bản sao lưu cũ vẫn đọc được và hiện “Chưa rõ nguyên nhân”.
- Giữ cùng lý do lỗi khi nhiều mã kho dùng chung một trang. Không lưu nội dung phản hồi lỗi của sàn.

## 8.33.0 — Thử lại nguồn lỗi từ Cảnh báo kinh doanh

- Lưu mã sản phẩm, URL và thời điểm đọc lỗi trong `scheduleFailures`. Bản sao lưu cũ mặc định dùng danh sách trống.
- Hỗ trợ thử lại một hoặc tất cả nguồn lỗi, giữ kết quả hợp lệ của các sản phẩm khác và bỏ qua liên kết đã đổi hoặc lịch đã chạy.
- Xóa lỗi khi đối chiếu thành công qua trang công khai hoặc bản lưu Safari. Giữ quy tắc hủy duyệt khi sản phẩm có vấn đề.

## 8.32.0 — Kiểm tra nhiều sản phẩm Shopee và Lazada

- Kiểm tra các sản phẩm có lịch chưa chạy bằng một lần chạm, có tiến độ và tùy chọn dừng. Lỗi ở một nguồn không làm mất kết quả của nguồn khác.
- Đọc tối đa năm trang Safari, xử lý hạn giá và tồn kho thận trọng khi trùng sản phẩm. Lưu kết quả cùng thay đổi trạng thái duyệt trong một lần ghi.

## 8.31.0 — Cảnh báo kinh doanh trên Tổng quan

- Thêm bộ lọc nguồn hàng, lịch đăng, công việc và đối soát, truy cập từ chuông hoặc `#canh-bao`.
- Gom nhiều lịch theo mã sản phẩm, phân biệt nguồn cần đọc lại với lịch đã bị chặn. Sửa nhãn yêu cầu duyệt nhầm cho lịch bị chặn.
- Mở thẳng sản phẩm cần rà soát hoặc bài cần xử lý.

## 8.30.0 — Rà soát nguồn trong lịch đăng

- Kiểm tra nhiều lịch theo sản phẩm và lưu kết quả gần nhất trên thiết bị. Bản sao lưu cũ dùng danh sách `scheduleChecks` rỗng.
- Chặn chạy thử thủ công và tự động khi có cảnh báo. Giữ nguyên lịch đã chạy và dữ liệu kho.
- Thêm đường dẫn trực tiếp `#lich-dang`.

## 8.29.0 — Kiểm tra nguồn trước khi duyệt bài

- Dùng chung bước đối chiếu nguồn ở Xưởng nội dung và bảng điều phối.
- Đọc tình trạng hàng và hạn giá từ dữ liệu JSON-LD công khai khi nguồn cung cấp. So sánh giá với kho và kiểm tra hạn theo giờ dự kiến của từng kênh.
- Cho phép xác nhận thủ công khi sàn chặn đọc trực tiếp. Không coi thiếu thông tin là còn hàng.

## 8.28.0 — Bàn giao từ kho trong Văn phòng AI

- Tiếp tục từ báo cáo đã nhập kho sau khi tải lại, giữ nguyên thứ tự kho và giá hiện tại.
- Lưu tùy chọn `approvedStock` trên nhiệm vụ mới. Bản sao lưu cũ vẫn đọc được, dùng dòng duyệt kho trong kết quả cũ nếu còn nguyên.
- Kiểm tra nguồn, phân loại, chiến dịch đã có và tình trạng nhân viên trước khi giao.

## 8.27.0 — Đề xuất và giao nghiên cứu theo nhóm

- Hiện tối đa 3 sản phẩm có căn cứ từ kết quả công khai và cho phép bỏ chọn trước khi giao.
- Tạo từng báo cáo chờ duyệt trong cùng lần lưu, giữ lịch sử nhân viên và tránh giao lại nhiệm vụ đang mở. Không thay đổi định dạng sao lưu.

## 8.26.0 — Theo dõi giá trước khi nhập kho

- Lưu tối đa 5 mốc giá công khai trên thiết bị. Kiểm tra cả danh sách hoặc đọc bản lưu Safari để đối chiếu theo mã sản phẩm.
- Giữ kết quả từng trang khi sàn khác lỗi. Bổ sung chênh lệch giá vào báo cáo nghiên cứu. Dùng vùng lưu riêng, không đổi cấu trúc kho và bản sao lưu hiện có.

## 8.25.0 — Dịch vụ đọc Shopee qua HTTPS

- Ghép nối từ giao diện HTTPS theo phiên, hỗ trợ kiểm tra quyền và tìm ưu đãi.
- Tách dịch vụ đọc Shopee khỏi đồng bộ và AI cục bộ. Giới hạn nguồn truy cập, kích thước yêu cầu và số lượt gọi.

## 8.24.0 — Dùng kết nối Shopee trong Tìm hàng

- Khi chọn riêng Shopee và đã bật API trong phiên, nút Tìm hàng dùng luồng Săn riêng Shopee. Giữ chế độ thử công khai khi chưa bật.
- Giới hạn tìm theo lượt bán tăng theo sàn đã chọn. Kiểm thử ghép nối sai, tìm trống, lọc giá, hoa hồng và tách biệt Lazada.

## 8.23.0 — Đọc nhiều trang Safari ngay trong Săn hàng

- Nhận diện Shopee và Lazada, đọc lần lượt tối đa 5 trang hoặc nhận vùng sản phẩm đã sao chép có định dạng HTML.
- Giữ trang hợp lệ nếu một tệp lỗi. Đối chiếu giá và tình trạng hết hàng giữa các trang trước khi lọc, xếp hạng và giao nghiên cứu.

## 8.22.0 — Tìm từ danh mục của sàn đã chọn

- Nút Tìm hàng tự quét danh mục khi để trống, yêu cầu lọc lượt bán hoặc hoa hồng, hoặc khi tất cả trang tìm kiếm công khai đều lỗi.
- Giữ bộ lọc ngân sách, nêu nguồn dữ liệu và cảnh báo sàn còn thiếu danh mục.

## 8.21.0 — Đọc liên kết ngay trong Săn hàng

- Nhận diện sàn từ nội dung chia sẻ, bỏ tham số theo dõi và hỗ trợ đối chiếu bản lưu Safari ngay dưới ô tìm kiếm.
- Bổ sung ảnh và tên còn thiếu từ thông tin chia sẻ của trang chi tiết. Không lấy giá thay thế nếu dữ liệu chào bán có nhiều mức giá hoặc sai tiền tệ.

## 8.20.0 — Đối chiếu số bán với sản phẩm công khai

- Dùng tệp đã lưu và ba mốc Shopee để xếp hạng, lọc và lưu căn cứ vào báo cáo nghiên cứu.
- Cảnh báo khi các nguồn cùng kỳ mâu thuẫn. Giữ giá, ảnh và liên kết gốc.

## 8.19.0 — Chọn sàn ngay trong Săn hàng

- Ghi nhớ nguồn cho nút Tìm hàng. Thử tìm công khai trên một hoặc hai sàn, giữ kết quả đọc được nếu một sàn lỗi.
- Khi bỏ trống từ khóa, chọn chủ đề theo tăng trưởng lượt đọc Wikipedia và giải thích căn cứ. Không tự gán hoa hồng hoặc xu hướng bán.
- Mở trang tìm kiếm của sàn và chuyển trực tiếp sang đọc bản lưu khi cần.

## 8.18.0 — Đọc và đối chiếu một sản phẩm theo liên kết

- Nhận biết link ngắn để mở thủ công và chỉ thử đọc trực tiếp địa chỉ sản phẩm đầy đủ đúng sàn. Bỏ tham số truy vấn khi đọc.
- Đối chiếu mã trên trang chi tiết, bỏ sản phẩm gợi ý khác mã và hỗ trợ thông tin Open Graph có giá VND, tên và ảnh gốc.
- Thử mã sai, liên kết rút gọn, ảnh và giá từ trang mô phỏng, giao diện điện thoại.

## 8.17.0 — Dán danh sách từ trang công khai

- Đọc thẻ sản phẩm từ nội dung sao chép có định dạng, yêu cầu địa chỉ đầy đủ đúng sàn. Bỏ mã trùng, ảnh ngoài nguồn và mục không rõ giá.
- Hiển thị số sản phẩm đọc được, gợi ý trường còn thiếu và hỗ trợ tên ảnh từ thuộc tính title. Bổ sung nhãn nguồn “Nội dung đã dán”, giữ các nhãn cũ khi nhập sao lưu.

## 8.16.0 — Đối chiếu sản phẩm trong kho khi đọc lại nguồn công khai

- So giá, trạng thái bán được công bố, liên kết tiếp thị và bản nháp với kho trong luồng thử Shopee và Lazada.
- Ưu tiên sản phẩm đã có nội dung được duyệt. Cho phép xác nhận giá mới hoặc giữ giá và thu hồi duyệt nội dung, bảo toàn lịch sử đã hoàn thành.
- Kiểm thử đọc lại trang thiếu giá do hết hàng, hủy xác nhận, cập nhật giá và kiểm tra sau tải lại.

## 8.15.0 — Nhập kho từ báo cáo nghiên cứu công khai

- Cho phép người dùng xác nhận thông tin tại sàn, lưu giá vừa kiểm tra, hoàn thành báo cáo và ghi lịch sử cho Giám đốc, Nghiên cứu, Quản lý sản phẩm.
- Dùng chung chức năng soạn bản nháp và giao việc với luồng duyệt danh mục đối tác. Kiểm tra nhiệm vụ trùng, trạng thái nhân viên, giá và thời gian trước khi lưu.
- Thử quy trình từ bản lưu Lazada đến chiến dịch và kiểm tra kho sau khi tải lại trang.

## 8.14.0 — Báo cáo nghiên cứu từ kết quả công khai

- Đọc điểm và số đánh giá nếu trang cung cấp đúng mã sản phẩm. Phân loại bằng quy tắc trên thiết bị, hiển thị lý do và dữ liệu cần bổ sung.
- Giao nhiệm vụ có ảnh, giá, liên kết gốc và báo cáo cho nhân viên nghiên cứu. Chặn giao trùng nhiệm vụ đang mở và tôn trọng trạng thái tạm dừng.
- Thêm trường tùy chọn `publicListing` cho nhiệm vụ. Bản sao lưu cũ không có trường này vẫn đọc được, không cần chuyển đổi.

## 8.13.0 — So sánh Shopee và Lazada

- Thử tìm từ khóa trên hai sàn cùng lúc, lọc theo ngân sách và báo riêng nguồn thất bại.
- Đọc hai bản lưu Safari trong một lượt, chọn giá thấp theo từng sàn và chuyển tới bảng so sánh để duyệt sản phẩm.
- Kiểm thử tình huống một nguồn bị chặn, lọc giá và so sánh hai tệp trên màn hình nhỏ.

## 8.12.0 — Thử sản phẩm trước khi đăng nhập Affiliate

- Chọn sàn và mở trang chính thức khi cần. Thử đọc kết quả công khai hoặc bản lưu Safari của Shopee và Lazada, lọc và duyệt vào kho mà không thay nguồn đã lưu.
- Bổ sung nhãn nguồn Shopee “Trang công khai”. Các giá trị trong bản sao lưu cũ vẫn được chấp nhận.

## 8.11.0 — Bàn giao sau khi duyệt sản phẩm

- Thêm tùy chọn lưu kho và giao hai nhiệm vụ cùng lúc. Tạo bốn bản nháp chưa duyệt và kế hoạch ba ngày, kiểm tra nhân viên tạm dừng, giờ bắt đầu và hạn ưu đãi.
- Mở đúng chiến dịch sau khi duyệt và từ nhiệm vụ. Nhân viên nội dung có liên kết đến từng bản nháp.
- Trường nhiệm vụ `campaignId` là tùy chọn trong bản sao lưu phiên bản 1. Dữ liệu cũ tiếp tục dùng được. Đã kiểm thử khôi phục liên kết giữa nhiệm vụ và bản nháp.

## 8.10.0 — Duyệt sản phẩm từ kết quả nghiên cứu

- Tự lập báo cáo theo quy tắc khi giao đánh giá một sản phẩm từ Điều hành hôm nay.
- Đối chiếu dữ liệu với danh mục trước khi duyệt vào kho. Kiểm tra định danh, mức tăng, hoa hồng, thời hạn và phân loại. Lưu lịch sử và kết quả mà không tự gắn liên kết tiếp thị.
- Bổ sung trường tùy chọn `proposal` trên nhiệm vụ trong schema phiên bản 1. Bản sao lưu cũ không cần chuyển đổi. Đã kiểm thử đọc bản cũ và khôi phục báo cáo mới.

## 8.9.0 — Nguồn hàng trong Điều hành hôm nay

- Giám đốc AI tổng hợp lỗi, dữ liệu cũ và mặt hàng cần nghiên cứu theo từng sàn. Kết quả quét lỗi thay thế gợi ý từ mốc cũ.
- Giao nhiệm vụ có xác nhận bằng nút bấm, kiểm tra trạng thái nhân viên, lưu lịch sử và mở lại đúng sàn từ chi tiết nhiệm vụ.
- Cập nhật đồng hồ khi đổi trang bằng liên kết nội bộ để nhận đúng kết quả vừa kiểm tra.

## 8.8.0 — Trung tâm nguồn hàng

- Hiển thị trạng thái bốn sàn, phân biệt danh mục đã lưu, đọc được, hết hiệu lực, tệp cũ và lỗi đọc.
- Kiểm tra đồng thời các nguồn, giữ kết quả thành công khi nguồn khác lỗi. Thêm hướng dẫn theo từng nguồn và lối tắt lọc tăng trưởng trong một danh mục.
- Kiểm thử lỗi HTTP 403, thử lại, gỡ nguồn, lọc đúng sàn và giao diện điện thoại.

## 8.7.0 — Theo dõi tổng bán tích lũy của đối tác

- Tự so sánh hai tuần từ URL danh mục Lazada và TikTok Shop có tổng bán tích lũy và thời điểm nguồn cập nhật.
- Bổ sung mẫu CSV, hướng dẫn trên điện thoại và số mốc được ghi hoặc bị bỏ qua. Tách lịch sử đối tác khỏi Shopee. Dữ liệu cũ không cần chuyển đổi.
- Kiểm tra quét lặp, đổi nguồn, mốc cũ, bộ đếm giảm, cùng mã hàng trên hai sàn và xóa lịch sử.

## 8.6.0 — Tìm hàng tăng lượt bán

- Thêm thao tác quét nguồn đã nối theo mức tăng lượt bán với yêu cầu tùy chọn.
- Tìm chung và quét danh mục URL cũng lưu mốc Shopee. Khi lọc tăng trưởng, có thể dùng API Shopee đã kết nối. Ưu tiên giá từ API khi trùng sản phẩm Shopee trước khi lọc ngân sách.
- Thử trên trình duyệt với bộ đếm giả lập trong 16 ngày và kiểm tra xóa mốc.

## 8.5.0 — Lưu mẫu cột CSV quảng cáo

- Thêm lựa chọn lưu, cập nhật và xóa mẫu theo tên nguồn. Khi đổi mẫu, ứng dụng bỏ lựa chọn khoản chi và xác nhận VND cũ.
- Bản sao lưu phiên bản 1 có thêm `adProfiles`. Khi đọc dữ liệu cũ thiếu trường này, ứng dụng dùng danh sách rỗng. Mẫu không chứa dòng giao dịch hay xác nhận tiền tệ.

## 8.4.0 — Đối chiếu cột và tiền tệ trong CSV quảng cáo

- Nhận diện tên cột tiếng Việt và tiếng Anh, cho chọn cột thủ công và xem dòng dữ liệu đầu tiên trên điện thoại.
- Kiểm tra tiền tệ từng dòng, chặn cột ngoại tệ đã nhận diện và yêu cầu xác nhận VND khi thiếu thông tin ngoài mẫu.
- Kiểm tra lại cách ghép cột khi ghi. Giữ tương thích với mẫu năm cột và định dạng sao lưu hiện tại.

## 8.3.0 — Đối chiếu chi phí quảng cáo

- Thêm mẫu CSV, xem trước trên điện thoại, chọn từng khoản hoặc chọn các khoản mới và xác nhận tổng tiền trước khi ghi.
- Phát hiện mã giao dịch trùng, mã xung đột, giao dịch có cùng ngày và số tiền. Dùng mã định danh khoản chi hiện có để lưu mã giao dịch, giữ định dạng sao lưu phiên bản 1.
- Cảnh báo chiến dịch có chi quảng cáo chưa bù được chi phí. Phân biệt lỗ trong kỳ và khoản tạm thiếu.

## 8.2.0 — Ngân sách và tỷ suất hoàn vốn

- Lưu mã và ngân sách quảng cáo khi tạo chiến dịch đa kênh hoặc bắt đầu giao việc. Chặn mã đã được sử dụng. Kế hoạch vẫn còn trong báo cáo sau khi đóng quy trình.
- Gắn mã cho khoản quảng cáo trong sổ chi phí chung. Theo dõi mức đã chi, phần còn lại, mức vượt ngân sách và ROI theo kỳ.
- Sao lưu phiên bản 1 cũ được đọc với danh sách `campaignPlans` rỗng. Trường `campaignCode` trong yêu cầu giao việc và khoản chi là tùy chọn. Khoản chi cũ chưa gắn mã vẫn được tính vào tổng chi phí chung.

## 8.1.0 — So sánh chiến dịch Affiliate

- Thêm mã chiến dịch khi ghi đơn và nhập CSV Shopee. Trường `campaignCode` là tùy chọn. Sao lưu phiên bản 1 cũ đọc trực tiếp được, đơn cũ nằm trong nhóm chưa có mã đến khi người dùng bổ sung.
- So sánh hai chiến dịch theo tiền đã nhận, khoản chờ, chi phí và bình quân mỗi đơn. Có thể sửa từng đơn và xem gợi ý theo mặt hàng ngay trong báo cáo.
- Kiểm tra mã xung đột khi nhập lại, điều kiện gợi ý hàng thay thế và bố cục điện thoại.

## 8.0.0 — Xem trước chiến dịch từ kết quả săn hàng

- Xem thông tin nguồn, phân công, bài Facebook và kịch bản TikTok trước khi lưu. Hỗ trợ danh mục theo sàn, săn hàng và theo dõi hằng ngày.
- Lưu sản phẩm và nhiệm vụ đầu tiên trong cùng lần cập nhật. Chặn mã hoặc liên kết trùng, ưu đãi hết hạn và nhân viên đầu tiên đang tạm dừng.
- Giữ nguyên quy trình duyệt từng bước và định dạng sao lưu hiện có.

## 7.9.0 — Kiểm tra nguồn Shopee trên điện thoại

- Kiểm tra riêng danh mục đã lưu và quyền đọc API trước khi săn. Hiển thị số mục hợp lệ và thông tin hoa hồng.
- Bản riêng hỗ trợ truy vấn kiểm tra tối đa một sản phẩm. Giữ khóa trên máy chủ và dùng mã ghép nối cho phiên điện thoại.

## 7.8.0 — Mốc cập nhật giá và hoa hồng

- Nhận giờ cập nhật theo từng mặt hàng từ danh mục CSV, JSON và tệp Shopee. Trường tùy chọn `sourceUpdatedAt` giữ nguyên khi sao lưu. Dữ liệu cũ thiếu trường này được đọc trực tiếp.
- Cảnh báo mốc quá 24 giờ hoặc mâu thuẫn với lần đọc và kỳ bán. Hiển thị mức hoa hồng tự nhập khi thiếu tỷ lệ từ nguồn.

## 7.7.0 — Kiểm tra nguồn trước khi ưu tiên bán

- Phân biệt thời điểm quét và kỳ bán, báo riêng từng nguồn thiếu số liệu, quá cũ, chưa kết thúc kỳ hoặc hết hạn ưu đãi.
- Đối chiếu sản phẩm trong kho với nguồn cập nhật trong ngày. Giữ mốc so sánh khi bắt đầu theo dõi từ một URL và bỏ mốc khi đổi URL.
- Lưu thời điểm quét lỗi trong trường tùy chọn `failedAt` của bộ nhớ theo dõi riêng. Bản ghi cũ đọc được trực tiếp. Định dạng sao lưu không đổi.

## 7.6.0 — Kế hoạch điều hành hằng ngày

- Tổng hợp hẹn khách, lịch, bản nháp, kết quả nhân viên, liên kết và các khoản cần đối soát. Mở trực tiếp bộ lọc liên quan và cập nhật khi quay lại Tổng quan.
- Tách gợi ý bán trong kho khỏi tín hiệu tăng trưởng sớm. Kiểm tra hoa hồng đã nhập, mã sản phẩm và cảnh báo tạm dừng. Giữ nguyên dữ liệu sao lưu.

## 7.5.0 — Đối soát hoa hồng Affiliate

- Tách hoa hồng chờ duyệt, chờ thanh toán, đã nhận đủ, hủy hoặc hoàn và đơn hoàn tất không có hoa hồng. Mở chi tiết theo tháng đặt hàng và sản phẩm.
- Nhập bảng thực nhận CSV riêng, kiểm tra mã và số tiền trước khi xác nhận. Giữ định dạng sao lưu và trạng thái nhận đủ hiện có.

## 7.4.0 — Đối chiếu liên kết tiếp thị

- Phân loại liên kết trong Marketing, so mã và phân loại khi có dữ liệu, kiểm tra hạn Shopee. Áp dụng khi nhập và khi chọn liên kết cho nội dung, tư vấn.
- Mở bài cần làm mới và báo cáo theo mã hàng. Không thay đổi cấu trúc bản sao lưu.

## 7.3.0 — Tiếp tục công việc theo sản phẩm

- Chọn đội từ Tổng quan và mở đúng bước duyệt nội dung, lịch hoặc chăm sóc. Xem lại khi thông tin kho đã thay đổi.
- Mở chiến dịch, tư vấn mô phỏng từ bài đã duyệt và báo cáo riêng theo sản phẩm. Gợi ý sẵn mã hàng khi ghi đơn. Giữ định dạng sao lưu hiện có.

## 7.2.0 — Săn hàng hằng ngày theo từng sàn

- Cập nhật riêng các sàn đọc được, giữ mốc và lịch sử lượt bán của sàn lỗi để so sánh khi kết nối lại. Tự đọc mốc V7.1 theo URL. Không đổi tệp sao lưu.
- Lọc hàng ngoài kho có tăng trưởng tuần đủ điều kiện, hoa hồng dương và đạt tiêu chí của bảng xu hướng.

## 7.1.0 — Đối chiếu nguồn hàng trên điện thoại

- Hướng dẫn và ghi tiến độ hồ sơ đối tác cho Shopee, Lazada, TikTok Shop và Droppii trên cùng trình duyệt.
- Quét một hoặc nhiều danh mục đã lưu, xem từng nguồn lỗi và lọc sản phẩm ngoài kho có lượt bán tăng và tỷ lệ hoa hồng dương.
- Giữ nguyên định dạng sao lưu và dữ liệu cũ.

## 7.0.0 — Săn riêng Shopee

- Thêm tìm kiếm giới hạn nguồn Shopee, hiển thị trạng thái API và phân biệt URL với tệp trong thông tin kho. Bản sao lưu cũ vẫn đọc được.
- Ưu tiên giá API khi trùng mã, ghi nhận mốc bộ đếm cho nguồn trực tuyến và kiểm tra xu hướng theo tuần. Có thể xóa mốc tự động trên thiết bị.

## 6.0.0 — Trung tâm điều hành trên điện thoại

- Đề xuất việc tiếp theo, quản lý cả bảy nhân viên, xem và duyệt từng kết quả ngay từ Tổng quan.
- Điều hướng cảnh báo đến đúng đơn hoặc nhóm sản phẩm trong Báo cáo. Giữ nguyên định dạng dữ liệu hiện có.

## 5.8.0 — Đối chiếu đơn hàng và dữ liệu gần đây

- Khóa mã đơn Shopee CSV, ghi định danh sàn và phân loại nếu có. Tách đơn thiếu mã, giữ khả năng đọc bản sao lưu cũ.
- Thống nhất hoa hồng Affiliate giữa Báo cáo và Sổ tài chính. Thêm đường dẫn phân loại đơn cũ.
- Kiểm tra hiệu quả 7 và 30 ngày trước khi đề xuất tiếp tục. Bổ sung kiểm thử và nâng ESLint lên 10.

## 5.7.0 — Hiệu quả Affiliate theo sản phẩm

- Lọc đề xuất theo tháng, xem hoa hồng đã nhận và chưa nhận, đối chiếu từng đơn và mở quy trình đúng sản phẩm từ Báo cáo.
- Bổ sung số liệu khi bàn giao cho nhân viên phân tích. Giữ nguyên cấu trúc sao lưu và kết quả cũ.

## 5.6.0 — Đối chiếu báo cáo Shopee Affiliate

- Đọc CSV cục bộ, hỗ trợ khớp cột trên điện thoại, ghép sản phẩm bằng mã shop và mặt hàng, xem trước thay đổi hoa hồng và xác nhận từng đợt.
- Chặn mã lặp trong tệp, bảo vệ đơn nhập tay và đơn đã nhận tiền. Giữ chi phí và liên kết khách khi đối soát lại. Không đánh dấu đã nhận tiền khi nhập.
- Thêm nguồn Shopee CSV tùy chọn vào đơn, giữ tương thích bản sao lưu cũ.

## 5.5.0 — Điều hành hôm nay

- Gom việc ưu tiên, nhân viên cần xử lý và sản phẩm có tín hiệu tăng vào ba mục trên Tổng quan. Mở đúng nhiệm vụ, phân công hoặc kết quả nguồn.
- Hiển thị tình trạng quét, lối tắt đối chiếu kho và lý do xếp hạng. Bỏ kết quả đã duyệt khỏi hàng đợi kể cả khi trạng thái công việc chưa cập nhật.
- Bổ sung kiểm thử thứ tự, bộ lọc, chuyển người phụ trách và bố cục trên điện thoại. Không thay đổi cấu trúc sao lưu.

## 5.4.0 — Điều phối 7 vai trò theo sản phẩm

- Dùng chung nhóm khách, đặc điểm đã kiểm chứng và chi phí dự kiến trong quy trình. Bổ sung ước tính số đơn hòa vốn, không thay đổi sổ tài chính.
- Xem kết quả và bước dự kiến từng nhân viên, thử ba tình huống tư vấn, xem và duyệt riêng bản nháp Facebook và TikTok trên màn hình phân công.
- Giữ tương thích bản sao lưu cũ. Kiểm thử tải lại, khôi phục bản nháp, duyệt riêng và thao tác chạm ở 360 px.

## 5.3.0 — Bài Shopee đầu tiên

- Nối tiến độ đăng ký tự ghi nhận với sản phẩm đã duyệt trong kho. Thêm lối tắt từ Tổng quan và kết quả săn hàng.
- Kiểm tra liên kết và ước tính hoa hồng, lưu cùng bản nháp Facebook hoặc TikTok. Hỗ trợ mở lại bài phù hợp và soạn bài với liên kết gốc khi chưa gắn tiếp thị.
- Bổ sung kiểm thử nghiệp vụ và thao tác chạm trên điện thoại. Giữ nguyên định dạng sao lưu.

## 5.2.0 — Trung tâm nguồn hàng trên điện thoại

- Mở trung tâm trực tiếp từ Cài đặt. Liên kết quy trình đăng ký Shopee, mẫu CSV theo sàn, kiểm tra lại URL và tệp.
- Hiển thị ảnh từ nguồn, số sản phẩm ngoài kho, tỷ lệ và số liên kết Shopee cần xác minh. Chọn theo dõi từ kết quả vừa kiểm tra.
- Giữ ngày nhập của tệp cũ, loại ưu đãi hết hạn và tách mốc so sánh khi đổi nguồn. Không thay cấu trúc sao lưu.

## 5.1.0 — Cập nhật sản phẩm đang kinh doanh

- Tách đề xuất cập nhật kho khỏi danh sách hàng mới. So sánh theo đường dẫn sản phẩm, kiểm tra khoảng giá và duyệt từng mã trên điện thoại.
- Báo hạn Shopee và tín hiệu lượt bán tăng nhanh. Kiểm tra lại liên kết tiếp thị khi điều kiện thay đổi và bỏ duyệt nội dung chịu ảnh hưởng.
- Mở phân công đúng sản phẩm sau khi cập nhật. Giữ định dạng sao lưu hiện có.

## 5.0.1 — Bảo vệ dữ liệu và kiểm tra hạn Shopee

- Chặn thẻ cũ ghi đè dữ liệu mới trong IndexedDB. Giữ khả năng xuất sao lưu khi gặp lỗi lưu.
- Bỏ liên kết tiếp thị đã hết hạn theo mốc Shopee khi soạn bài và tư vấn. Ẩn liên kết khỏi bản xem trước không còn khớp kho.
- Thêm kiểm thử hai thẻ, kiểm thử ưu đãi hết hạn và [báo cáo 12 phân hệ](AUDIT.md).

## 5.0.0 — Đồng bộ thủ công

- Thêm sao lưu mã hóa trên điện thoại và trao đổi bản chung qua máy chủ riêng. Giữ đường nhập và xuất JSON cũ.
- Kiểm tra phiên bản trước khi ghi, giữ một phiên bản cũ trên laptop. Thử hai trình duyệt với chuyển tiếp Tailscale mô phỏng.

## 4.6.0 — Chi phí và lãi lỗ

- Phân loại đơn Affiliate và bán trực tiếp. Theo dõi hoa hồng đã nhận đủ và chưa nhận đủ.
- Thêm sổ chi phí chung, chi phí từng đơn và báo cáo theo tháng. Giữ chi phí của đơn hủy, hoàn trả.
- Đọc đơn cũ với các trường kind, paid, cost tùy chọn. Trường expenses mặc định là danh sách trống.

## 4.5.0 — Từ bài viết đến chăm sóc khách

- Gắn phiên bản bài đã duyệt vào ghi chú tư vấn bằng trường article tùy chọn. Giữ tương thích với ghi chú cũ.
- Xem hồ sơ theo bài, số khách đến hẹn và tiếp tục tư vấn theo nhu cầu hiện tại.
- Gợi ý hỗ trợ sau mua hoặc tìm lựa chọn phù hợp ngân sách. Không gửi tin ra ngoài.

## 4.4.0 — Bộ nội dung theo sản phẩm

- Tạo bảy bản nháp theo mẫu trong một lần, chuyển giữa các mục và theo dõi tiến độ duyệt.
- Tải văn bản khi đủ bảy mục còn khớp kho và đã duyệt. Chặn xuất khi còn chỉnh sửa tạm trong thẻ.
- Thêm trường packId tùy chọn, kiểm thử nhập dữ liệu cũ và mới cùng nhau.

## 4.3.0 — Trợ lý theo vai trò

- Tạo yêu cầu theo vai trò, thông tin sản phẩm và bàn giao đã duyệt. Chuyển thủ công trên web hoặc gọi Ollama trên máy chủ riêng.
- Lưu đề xuất dưới dạng kết quả chờ duyệt và ghi lịch sử. Giữ nguyên định dạng sao lưu, bản nháp và lịch đăng.
- Bổ sung kiểm thử mã ghép nối, bảy lượt bàn giao và giao diện 360 px với Ollama mô phỏng.

## 4.2.0 — Danh mục theo sàn

- Lưu một tệp hoặc URL cho từng sàn Shopee, Lazada, TikTok Shop và Droppii. Kiểm tra tên miền, liên kết trùng và URL ảnh trước khi thay nguồn.
- Tìm chung hoặc lọc theo sàn. Giữ kết quả nguồn khác khi một URL lỗi trong lần tìm thủ công.
- Thêm chế độ quét hằng ngày từ các URL đã lưu. Dùng khóa IndexedDB riêng và trường mốc tùy chọn, giữ tương thích danh sách cũ và sao lưu kinh doanh.

## 4.1.0 — Xu hướng hôm nay

- Theo dõi tốc độ tăng bộ đếm bán qua ba ngày cùng nguồn. Tách tín hiệu sớm khỏi tăng trưởng tuần.
- Hiển thị độ mới của dữ liệu, số mặt hàng bị loại và tối đa ba gợi ý dẫn tới đúng sản phẩm.
- Bổ sung lịch sử tùy chọn trong IndexedDB cho danh sách theo dõi. Giữ nguyên sao lưu dữ liệu kinh doanh và hỗ trợ danh sách phiên bản cũ.

## 4.0.0 — Từ kết quả săn hàng đến bản nháp

- Lưu sản phẩm và tạo bài Facebook hoặc kịch bản TikTok trong một lần từ Tìm hàng và Săn hàng mỗi ngày.
- Giữ bước đối chiếu Shopee. Bản nháp dùng đúng phiên bản, giá và liên kết đã chọn. Chặn trùng mã, trùng liên kết và URL chèn trong tên.
- Giữ nguyên định dạng dữ liệu. Kiểm thử giao diện 360 px, khôi phục sau tải lại và trạng thái chưa duyệt.

## 3.9.0 — Điều hành hôm nay

- Hiển thị ba ưu tiên đầu tiên trên Tổng quan, mở rộng danh sách và đi thẳng đến hồ sơ, lịch hoặc việc cần duyệt.
- Gợi ý một sản phẩm từ kết quả theo dõi trong ngày, nêu lý do và mở đúng mục để kiểm tra trước khi lưu kho.
- Giữ nguyên định dạng sao lưu. Bổ sung kiểm thử thứ tự ưu tiên và thao tác trên điện thoại.

## 3.8.0 — Săn hàng mỗi ngày

- Lưu một nguồn và điều kiện lọc ở Tổng quan. Tự quét Tiki hoặc danh mục URL khi mở Tổng quan sang ngày mới theo giờ Việt Nam. Hỗ trợ cập nhật tệp thủ công.
- Tách hàng mới và biến động giá, hoa hồng, số đã bán giữa hai lần quét. Giữ kết quả trước nếu nguồn lỗi. Duyệt thủ công và mở phân công theo mã.
- Thêm kiểm thử trên màn hình 360 px với nguồn mô phỏng. Lưu theo dõi riêng trên thiết bị, giữ định dạng sao lưu kho.

## 3.7.0 — Săn hàng Shopee trên điện thoại

- Thử đọc nhiều sản phẩm từ một bản lưu Safari hoặc HTML. Lọc lại kết quả Shopee ngay trên thiết bị, hiển thị ảnh nguồn và lý do xếp hạng.
- Nhận số bán từng tuần trong một tệp Shopee. Chỉ gợi ý ưu tiên khi có đủ bằng chứng tăng, điểm sản phẩm và tỷ lệ hoa hồng.
- Kiểm tra giá biến thể theo ngân sách, tính ước lượng hoa hồng, mở phân công 7 nhân viên sau khi lưu kho. Giữ thông tin nguồn trong trường tùy chọn của sao lưu phiên bản 1.
- Kiểm thử với dữ liệu mô phỏng, chưa xác minh quyền truy vấn hoặc cấu trúc trang thật của Shopee.

## 3.6.0 — Điều phối công việc theo sản phẩm

- Từ Trợ lý điều hành, mở quy trình duyệt lần lượt của 7 nhân viên. Xem bài, lịch và khách đến hẹn tại Văn phòng AI. Ưu tiên hẹn cũ nhất và mở đúng hồ sơ.
- Ghi số liệu lúc Marketing và phân tích nhận việc. Dùng lời tư vấn đã duyệt của đội trong phòng thử mở từ bài liên quan.
- Tạo lại bản nháp bị thiếu và yêu cầu duyệt lại. Cho chạy mô phỏng riêng một lịch đến hạn. Giữ định dạng sao lưu 1.
- Kiểm thử luồng từ điều phối đến chăm sóc, gồm sửa lời tư vấn, duyệt riêng lịch, tải lại và ngừng chăm sóc trên màn hình 360 px.

## 3.5.0 — Tư vấn và hẹn chăm sóc

- Nhận diện nhu cầu, ghi nhớ sản phẩm và giới hạn giá trong phòng thử. Có thể chọn mã hàng, thay đổi hoặc bỏ ngân sách.
- Lưu tóm tắt sau khi kiểm tra vào hồ sơ mới hoặc hồ sơ hiện có. Xem lịch sử và hẹn ngày chăm sóc. Mở lại từ Khách hàng hoặc Việc hôm nay. Không tự lưu toàn bộ hội thoại hay gửi tin.
- Thêm đường dẫn `#tu-van`, `#khach-hang` và ngân sách tùy chọn trong bản sao lưu phiên bản 1. Kiểm thử hồ sơ cũ, giới hạn giá, trạng thái ngừng chăm sóc và thao tác cảm ứng 360 px.

## 3.4.0 — Lịch đăng và tư vấn theo bài

- Đặt lịch mô phỏng ngay từ bản đã duyệt trong Xưởng nội dung hoặc Văn phòng AI. Hiển thị giờ, kênh và trạng thái từng lịch. Mở đúng bài và lịch khi quay lại.
- Thử tư vấn với sản phẩm trong bài, ưu tiên liên kết tiếp thị đã gắn, tách hàng mẫu và xử lý yêu cầu so sánh.
- Kiểm tra phiên bản nội dung và thông tin kho trước khi dùng lại lịch cho tư vấn, kể cả khi đã chạy mô phỏng. Giữ nguyên định dạng sao lưu.

## 3.3.0 — Bàn giao công việc theo sản phẩm

- Mở quy trình 7 vai trò từ Săn hàng, Kho hoặc Văn phòng AI. Xem kết quả, yêu cầu sửa, trình lại và duyệt từng bước. Lưu lịch sử theo nhân viên và tiếp tục đúng nhiệm vụ khi mở lại.
- Dùng số bán hai tuần từ nguồn nếu có. Tạo bản nháp Facebook và TikTok tại bước nội dung, quản lý duyệt bài riêng. Vẫn dùng quy tắc cục bộ.
- Dừng khi thông tin trong kho thay đổi. Khôi phục bản sao lưu cũ với danh sách quy trình rỗng.

## 3.2.1 — Dò chủ đề và theo dõi lượt bán Shopee trên iPhone

- Dò 40 chủ đề qua Wikipedia tiếng Việt rồi mở tìm kiếm trên Shopee. Có lối xem nhóm hàng khi thiếu tín hiệu.
- Lưu ba mốc bán hàng cách nhau 7 ngày theo lựa chọn của người dùng. Tự tính tăng trưởng khi tìm hàng, đối chiếu mã shop và mã sản phẩm, loại mốc cũ và ưu đãi hết hạn. Hỗ trợ xóa lịch sử riêng.
- Kiểm thử trên màn hình 360 px với phản hồi mô phỏng, gồm trường hợp mất kết nối và tải lại trang. Giữ nguyên cấu trúc sao lưu.

## 3.2.0 — Duyệt sản phẩm Shopee từ điện thoại

- Mở hồ sơ Shopee từ Săn hàng, dùng chung tiến độ với Marketing. Đọc tệp ưu đãi CSV hoặc JSON tại chỗ, kiểm tra mã shop, mã hàng, URL, ảnh nguồn và thời hạn.
- Yêu cầu xác nhận giá biến thể và duyệt riêng liên kết tiếp thị trước khi chuyển sang chiến dịch. Giữ tương thích bản sao lưu cũ.
- Thêm truy vấn productOfferV2 tùy chọn trên máy chủ cá nhân. Kiểm thử phản hồi mô phỏng, chưa xác minh với tài khoản thật. Không lưu khóa trong ứng dụng điện thoại.

## 3.1.0 — Đối chiếu nhà bán và lượt bán theo tuần

- Tìm hàng quét một nguồn chính và tối đa bốn danh mục bổ sung hoặc phân tích riêng tối đa năm tệp trên điện thoại.
- Đối chiếu lượt bán của hai tuần liền nhau, báo dữ liệu cũ, thiếu, chưa kết thúc hoặc có mốc trước quá nhỏ. Ghi thay đổi giá, hoa hồng và số bán tích lũy giữa các lần quét trực tuyến.
- So sánh hai lựa chọn trước khi duyệt, giữ riêng mã nhà cung cấp khi mã kho bị trùng. Giữ định dạng sao lưu 1 với các trường tùy chọn.
- Chưa có API tài khoản sàn hoặc xác minh độc lập số bán từ đối tác.

## 3.0.0 — Tìm hàng ngoài kho (thử nghiệm)

- Thêm lối vào `#tim-hang`, tìm theo nút bấm hoặc yêu cầu có giá, sàn và hoa hồng.
- Dò mức quan tâm qua lượt đọc Wikipedia tiếng Việt, thử truy vấn Tiki và danh mục đã bật. Báo riêng khi thiếu nguồn, giữ kết quả từ nguồn đọc được.
- Mở cổng đối tác, xem nguồn, duyệt sản phẩm và chuyển đúng mã sang chiến dịch và tiếp thị. Không đổi định dạng dữ liệu.
- Cập nhật lộ trình theo lựa chọn 1D, 2B, 3B, 4B và 4C.

## 2.5.0

- Nhập trang sản phẩm đã lưu từ Safari (.webarchive) hoặc HTML ngay trên thiết bị, có xem trước ảnh và xác nhận trước khi lưu.
- Tự điền tên và giá VND từ dữ liệu công khai nếu trang cho phép đọc. Giữ thông tin người dùng đã nhập, bỏ trống giá khi nguồn có nhiều mức.

## 2.4.3

- Mở riêng liên kết Shopee trên điện thoại, giữ liên kết khi tải lại và tách kết quả khỏi danh sách mẫu. Hiện đúng sản phẩm khi liên kết đã có trong kho.

## 2.4.2

- Mở sẵn liên kết rút gọn Shopee trong Săn hàng. Hỗ trợ đường dẫn ảnh Shopee không có đuôi tệp và ảnh đi kèm khi dán nội dung từ trang sản phẩm.
- Hiện liên kết mở Shopee khi không đọc được ảnh từ địa chỉ rút gọn.

## 2.4.1

- Hiện ảnh từ danh mục CSV, Google Sheets, JSON và trang sản phẩm cho phép đọc. Chạm xem lớn từ Săn hàng, Kho, báo cáo và tư vấn.
- Hỗ trợ lấy lại ảnh, xem trước khi cập nhật từ nguồn, giữ dữ liệu cũ và phân biệt ảnh minh họa của sản phẩm mẫu.

## 2.4.0

- Báo cáo chia ba nhóm theo nhu cầu, chi phí và dữ liệu nghiên cứu. Bổ sung số liệu hoặc mở chiến dịch theo đúng mã từ báo cáo.

## 2.3.0

- Chiến dịch đa kênh trong Marketing, bốn bản nháp theo sản phẩm, ba giờ dự kiến và duyệt lịch mô phỏng từng kênh.

## 2.2.0

- Quét danh mục theo lựa chọn trên Tổng quan, áp dụng bộ lọc và duyệt từng sản phẩm vào kho.

## 2.1.0

- Chuẩn bị yêu cầu phân tích và biên tập để người dùng chuyển sang ChatGPT trên điện thoại. Kiểm tra và áp dụng bản sửa thủ công.

## 2.0.0

- Mở trình soạn theo mã trong kho, mở kịch bản từ báo cáo và tiếp tục chỉnh sửa trong cùng thẻ.

## 1.9.0

- Hướng dẫn bắt đầu trên điện thoại, lưu tệp JSON có thời gian, hỗ trợ bảng chia sẻ và so sánh trước khi nhập.

## 1.8.0

- Chế độ biên tập trên iPhone qua Tailscale Serve, mã ghép nối theo phiên và hướng dẫn Windows 11.
## 1.7.0

- Báo cáo ba sản phẩm ưu tiên trong Săn hàng, ước tính hoa hồng sau chi phí và tạo nháp TikTok từ ý tưởng được chọn.

## 1.6.0

- Thêm kế hoạch 30 ngày theo thương hiệu, theo dõi tiến độ và nhắc việc đến hạn trên Tổng quan.

## 1.5.0

- Đề xuất ngành hàng, tên thương hiệu và chủ đề video trong Marketing. Tách chọn thử từ dữ liệu mẫu và duyệt từ kho người dùng.

## 1.4.0

- Hướng dẫn đăng ký tiếp thị liên kết trên điện thoại và lưu tiến độ thủ công cho Shopee, TikTok Shop, Lazada.

## 1.3.0

- Đọc liên kết Google Sheets công khai theo trang tính, hỗ trợ dán vùng ô từ bảng riêng tư và giữ cột trống cuối dòng.

## 1.2.0

- Lưu bộ lọc săn hàng trên thiết bị, xem nhanh kết quả và xếp theo điểm, giá hoặc hoa hồng ước tính.

## 1.1.0

- Thêm Việc hôm nay, mở trực tiếp hồ sơ, lịch, bản nháp và nhiệm vụ.
- Tùy chỉnh thanh điều hướng dưới và cải thiện biểu mẫu cảm ứng.

## 1.0.0

- Thêm chế độ cài đặt PWA, bộ nhớ đệm ngoại tuyến, điều hướng di động, biểu đồ, ảnh sản phẩm và chân dung nhân viên.
- Thêm máy chủ biên tập cục bộ tùy chọn cho Ollama và kiểm thử giả lập.

## 0.9.0

- Thêm trợ lý lập chiến dịch theo quy tắc, phân việc theo vai trò, lưu ngữ cảnh, tạo bản nháp và lọc theo ngân sách.

## 0.8.0

- Quản lý khách hàng, ghi chú, ngày hẹn và nhắc việc trong ứng dụng.
- Thêm sổ đơn thủ công, tổng hợp theo tháng, sản phẩm, hoa hồng xác nhận và thống kê hoạt động riêng.

## 0.7.0

- Lịch đăng đa kênh, duyệt từng lịch, chạy thử thủ công hoặc theo giờ khi mở trang và nhật ký mô phỏng.

## 0.6.0

- Thêm Xưởng nội dung với năm mẫu văn bản, thư viện cục bộ, duyệt và kiểm tra liên kết trước khi sao chép.

## 0.5.0

- Thêm duyệt liên kết tiếp thị theo mã, nhập CSV và khôi phục liên kết gốc khi gỡ.

## 0.4.0

- Quét CSV và JSON từ tệp hoặc URL, lọc theo hoa hồng và đối chiếu giá qua các lần quét. Bổ sung mẫu CSV và kiểm thử trên màn hình hẹp.

## 0.3.0

- Nhận diện nội dung chia sẻ Shopee, Lazada, TikTok Shop. Quét nguồn JSON công khai khi mở, lọc trùng, xếp hạng và duyệt từng mục trước khi lưu.

## 0.2.0

- Thêm chấm điểm cơ hội, so sánh hai nhà cung cấp, nhập sản phẩm từ JSON và liên kết kèm thông tin thủ công.
- Thêm báo cáo duyệt kết quả và tư vấn tiếp nối theo giá.

## 0.1.0

- Khởi tạo React, TypeScript, Tailwind, Vite và 12 mục điều hướng.
- Thêm văn phòng mô phỏng, quản lý nhiệm vụ và kho, tư vấn theo mã, sao lưu JSON, cấu hình dịch vụ và giao diện sáng/tối.
- Bổ sung kiểm thử Vitest và Chromium.
