# Định hướng Smart AI Commerce

## V8.50.0 — Đối chiếu tự động với danh mục Shopee

Đã nối bước dán link với danh mục trực tuyến và phân tích từng sản phẩm. Bước tiếp theo là nghiệm thu bằng danh mục thực được phép đọc, kiểm tra độ mới của giá và ảnh, sau đó đối soát hoa hồng khi có quyền Shopee Affiliate.

## V8.49.0 — Nguồn sản phẩm trên điện thoại

Đã bổ sung đối chiếu liên kết với danh mục và bản lưu trang. Chưa tự xác nhận trang đích qua chuyển hướng. Bước 4 vẫn cần thử bằng tài khoản Shopee Open API được cấp quyền.

## V8.48.0 — Hỗ trợ ra quyết định đầu ngày

Đã tổng hợp báo cáo khi mở kế hoạch ngày bằng quy tắc cục bộ. Chưa chạy nền hay dùng mô hình tạo sinh để quyết định. Bước 4 vẫn cần xác minh Shopee Affiliate với tài khoản được cấp quyền.

## V8.47.0 — Điều hành theo chiến dịch

Đã gom nhiệm vụ, tiến độ duyệt bài, dấu hiệu tăng lượt bán và lịch mô phỏng theo chiến dịch trên điện thoại. Bước 4 vẫn cần đối chiếu Shopee Affiliate với tài khoản được cấp quyền.

## V8.46.0 — Phối hợp ba bộ phận

Đã nối bài được duyệt với nhiệm vụ Nội dung, Marketing và Bán hàng. Tư vấn vẫn chạy mô phỏng. Bước 4 cần xác minh Shopee Affiliate bằng tài khoản được cấp quyền.

## V8.45.0 — Từ sản phẩm đến nhiệm vụ nội dung

Đã nối Săn hàng, Kho, Văn phòng AI và Xưởng nội dung bằng bản nháp theo mẫu cục bộ. Vẫn cần xác minh API Shopee với tài khoản được cấp quyền.

## V8.44.0 — Sàng lọc sản phẩm tiếp thị

Đã kết hợp số bán theo tuần, giá, điểm và tỷ lệ hoa hồng từ dữ liệu có sẵn. Bước 4 vẫn cần xác minh API Shopee với tài khoản được cấp quyền.

## V8.43.0 — Chọn sản phẩm từ lịch sử giá

Đã kết hợp mức giảm giá và tín hiệu bán theo tuần trong Săn hàng. Vẫn cần xác minh nguồn Shopee Affiliate bằng tài khoản được cấp quyền.

## V8.42.0 — Theo dõi theo ngày khi tìm hàng

Đã tự ghi nhận lịch sử giá cho các nguồn trực tuyến hỗ trợ khi người dùng quét. Chưa chạy lịch lấy dữ liệu nền. Bước 4 còn cần xác minh API Shopee bằng tài khoản được cấp quyền.

## V8.41.0 — Đánh giá nguồn hàng qua giá và số bán

Đã bổ sung so sánh ba mốc giá từ tệp Shopee, hỗ trợ phân tích trước khi đăng nhập. Bước 4 vẫn cần đối chiếu với tài khoản Open API được cấp quyền.

## V8.40.0 — Tìm hàng công khai trong khi chờ quyền API

Đã mở rộng tìm kiếm không đăng nhập sang nhiều chủ đề. Bước 4 vẫn cần thử tài khoản Open API được cấp quyền. Kết quả công khai phụ thuộc dữ liệu và quyền đọc của trình duyệt. Chưa xác nhận doanh số hay hoa hồng từ lượt đọc.

## V8.39.0 — Bước 4 đang thực hiện

Đã bổ sung tra mã sản phẩm qua bộ kết nối Shopee và kiểm thử bằng phản hồi mô phỏng. Còn xác minh trên máy chủ được cấu hình tài khoản Open API hợp lệ, đối chiếu một sản phẩm thật và điều kiện hoa hồng. Chưa đánh dấu hoàn thành bước 4.

## V8.38.0 — Giai đoạn 1 của kế hoạch 18 bước

Đã tích hợp bảng việc hằng ngày, duyệt lịch đa kênh và bàn giao giữa bảy vai trò theo quy tắc cục bộ. Tiếp theo là bước 4, rà soát kết nối Shopee Affiliate và kiểm tra với tài khoản được sàn cấp quyền khi có. Phân biệt dữ liệu công khai, mẫu thử và dữ liệu từ API được xác thực.

## V8.37.0 — Đổi giờ sau khi sửa nguồn

Đã hỗ trợ chọn giờ trống ngay dưới nội dung đã duyệt. Bước tiếp theo là tổng hợp các lịch chờ duyệt theo kênh và ngày trên điện thoại.

## V8.36.0 — Tiếp tục lịch sau khi sửa nguồn

Đã nối cảnh báo với bản nháp và lịch mô phỏng. Bước tiếp theo là hỗ trợ chọn giờ mới cho lịch quá hạn ngay khi duyệt lại nội dung.

## V8.35.0 — Sửa nguồn từ cảnh báo

Đã hỗ trợ thay liên kết Shopee và Lazada bị lỗi sau khi đối chiếu mã. Bước tiếp theo là mở đúng bản nháp và lịch cần xử lý ngay sau khi sửa nguồn.

## V8.34.0 — Hướng dẫn xử lý lỗi nguồn

Đã hiển thị nguyên nhân quan sát được và cách xử lý trong cảnh báo và lịch đăng. Bước tiếp theo là hỗ trợ đối chiếu và sửa đường dẫn sản phẩm bị lỗi ngay từ cảnh báo.

## V8.33.0 — Kiểm tra lại nguồn lỗi

Đã nối lỗi truy cập từ Lịch đăng bài với Trung tâm cảnh báo. Bước tiếp theo là phân biệt nguyên nhân không đọc được nguồn và hướng dẫn xử lý theo từng trường hợp trên điện thoại.

## V8.32.0 — Rà soát nguồn hàng loạt

Đã kiểm tra nhiều sản phẩm trong lịch bằng trang công khai hoặc bản lưu Safari. Bước tiếp theo là cho phép thử lại riêng các nguồn đọc lỗi từ màn hình cảnh báo.

## V8.31.0 — Cảnh báo kinh doanh hằng ngày

Đã gom các cảnh báo theo sản phẩm và liên kết đến lịch, việc cần xử lý và đối soát. Tiếp theo ưu tiên kiểm tra nhiều sản phẩm Shopee và Lazada trong một lần thao tác.

## V8.30.0 — Rà soát lịch đã duyệt

Đã nối kiểm tra nguồn với lịch đăng và mô phỏng. Bước tiếp theo là tổng hợp những sản phẩm cần kiểm tra theo ngày, ưu tiên lịch sắp đến hạn.

## V8.29.0 — Kiểm tra trước khi duyệt

Đã đối chiếu nguồn công khai trên từng bản nháp. Bước tiếp theo là kiểm tra lại các bài đã duyệt trong lịch đăng và cảnh báo khi nguồn thay đổi.

## V8.28.0 — Bàn giao sau khi lưu kho

Đã nối báo cáo đã nhập kho với Nội dung và Marketing. Tiếp theo cần đối chiếu lại giá, tồn kho và hiệu lực ưu đãi từ nguồn trước khi duyệt nội dung.

## V8.27.0 — Từ kết quả công khai đến nhân viên nghiên cứu

Đã có lựa chọn theo nhóm và giao báo cáo dựa trên quy tắc. Cần đối chiếu đề xuất với dữ liệu thật của sàn, rồi đánh giá riêng hiệu quả tiếp thị từ hoa hồng được xác nhận.

## V8.26.0 — Theo dõi giá trước khi có Affiliate

Đã có danh sách theo dõi trên điện thoại và đối chiếu theo mã từ các trang công khai. Cần thử nghiệm trực tiếp trên Safari với trang sàn cho phép đọc và xem xét mở rộng nguồn giá từ đối tác được cấp quyền.

## V8.25.0 — Máy chủ Shopee độc lập

Đã có dịch vụ đọc riêng và giao diện ghép nối. Bước nghiệm thu thực tế cần máy chủ HTTPS do người dùng quản lý, quyền Open API và kiểm tra từ Safari trên iPhone.

## V8.24.0 — Tìm hàng qua máy chủ Shopee đã bật

Nút Tìm hàng đã dùng kết nối API khi chọn riêng Shopee trên bản riêng. Cần kiểm chứng với tài khoản được cấp quyền Open API, so sánh mã, ảnh, giá, liên kết và mức hoa hồng với trang sàn trên iPhone. GitHub Pages vẫn phục vụ bản thử công khai.

## V8.23.0 — Phân tích nhiều trang trên điện thoại

Đã hỗ trợ đọc danh sách từ nhiều bản lưu và vùng sao chép. Cần thử trang thực trên Safari iPhone, đối chiếu mã, giá và ảnh. Tự động tìm hàng mới vẫn cần trang cho phép truy cập hoặc nguồn đối tác hợp lệ.

## V8.22.0 — Quét nguồn đã nối từ nút Tìm hàng

Đã hỗ trợ chuyển sang danh mục của đúng sàn khi không đọc được trang tìm kiếm. Cần kiểm chứng với URL đối tác được cấp phép và thử trên Safari thật để xác nhận dữ liệu, khả năng tải ảnh và thời gian phản hồi.

## V8.21.0 — Đọc trang chi tiết từ ô tìm hàng

Đã rút ngắn thao tác với liên kết và bản lưu. Tiếp theo cần xác minh bằng trang thực trên iPhone, kiểm tra tỷ lệ đọc đúng mã, ảnh, giá rồi đánh giá nguồn dữ liệu chính thức cho tìm hàng tự động.

## V8.20.0 — Từ kết quả công khai đến báo cáo

Đã nối dữ liệu tuần trên thiết bị vào kết quả công khai. Tiếp theo cần kiểm chứng sản phẩm và ảnh trên iPhone với nguồn thực, sau đó đối chiếu với dữ liệu Shopee Affiliate khi có quyền truy cập.

## V8.19.0 — Tìm theo chủ đề tăng lượt đọc

Luồng thử tìm từ Săn hàng đã nối tín hiệu Wikipedia với tìm kiếm công khai Shopee và Lazada. Cần kiểm chứng trên thiết bị thật. Để đánh giá mức tăng lượt bán, tiếp tục ưu tiên dữ liệu do đối tác cung cấp theo kỳ.

## V8.18.0 — Kiểm tra theo liên kết sản phẩm

Đã bổ sung đường thử trực tiếp và đối chiếu bản lưu theo mã sàn. Vẫn cần kiểm chứng bằng trang thật khi môi trường có quyền truy cập. Việc đọc trên điện thoại phụ thuộc vào quyền đọc chéo trang và thông tin sàn công bố.

## V8.17.0 — Thử đọc danh sách đã sao chép

Đã kiểm thử với sự kiện dán mô phỏng. Cần kiểm chứng dữ liệu thực tế từ Safari trên iPhone và thử lại truy cập công khai sau khi xuất bản cấu hình mạng. Quyền truy cập của môi trường phát triển độc lập với quyền đọc chéo trang trên điện thoại.

## V8.16.0 — Cảnh báo từ trang công khai

Đối chiếu theo lần đọc, có xác nhận trước khi thay đổi giá hoặc duyệt nội dung. Cần kiểm chứng dữ liệu thật trên iPhone và nguồn được cấp quyền trước khi mở rộng sang giám sát định kỳ.

## V8.15.0 — Từ báo cáo công khai đến chiến dịch

Đã nối báo cáo công khai với nhập kho có xác nhận và bàn giao cho Nội dung, Marketing. Bước tiếp theo là kiểm chứng nguồn thật trên điện thoại, theo dõi thay đổi giá và cảnh báo bản nháp cần cập nhật trước khi dùng.

## V8.14.0 — Nghiên cứu trước khi nhập kho

Đã nối danh sách công khai với báo cáo trong Văn phòng AI. Tiếp theo cần kiểm chứng dữ liệu sàn thật trên iPhone và hỗ trợ kiểm tra lại giá, phân loại, thông tin đối tác trước khi chuyển từ báo cáo sang nhập kho. Chỉ xác nhận xu hướng khi đủ số liệu theo kỳ.

## V8.13.0 — So sánh hai sàn trước khi đăng nhập

Có thể đối chiếu giá trong kết quả đọc được trên hai sàn. Tiếp tục kiểm chứng trang công khai trên iPhone. Cần thêm dữ liệu theo thời gian từ nguồn được phép để đánh giá xu hướng bán và xác minh hoa hồng qua tài khoản đối tác.

## V8.12.0 — Giai đoạn 1, chọn sàn và thử sản phẩm

Ưu tiên kiểm chứng trên iPhone với trang Shopee và Lazada thật. Đối chiếu mã, ảnh và giá ở từng sàn, kiểm tra khi trang yêu cầu đăng nhập. Sau đó xác minh API Shopee Affiliate khi được cấp quyền. TikTok Shop và Droppii hiện dùng danh mục do đối tác cấp.

## V8.11.0 — Bàn giao nội dung và kế hoạch đa kênh

Đã kết nối duyệt kho với hai nhiệm vụ nội bộ và bốn bản nháp. Bước tiếp theo là tổng hợp tiến độ từng kênh và cảnh báo khi giá, liên kết hoặc ưu đãi thay đổi sau khi lập kế hoạch.

## V8.10.0 — Nghiên cứu và duyệt nhập kho

Đã nối đề xuất theo sàn với báo cáo nghiên cứu, đối chiếu và phê duyệt sản phẩm. Tiếp theo là hỗ trợ bàn giao sản phẩm vừa duyệt cho nhóm nội dung, giữ kiểm tra quyền hưởng hoa hồng và phê duyệt của người dùng.

## V8.9.0 — Điều phối công việc theo nguồn

Đã kết nối danh mục, theo dõi hằng ngày và nhiệm vụ nghiên cứu trong Văn phòng AI. Tiếp theo là hỗ trợ đối chiếu sản phẩm từ nhiệm vụ với dữ liệu mới nhất trước khi duyệt vào kho, kể cả khi nguồn thay đổi giá hoặc hoa hồng.

## V8.8.0 — Kiểm tra danh mục bốn sàn

Đã có bảng trạng thái và kiểm tra đồng thời tệp, URL trên điện thoại. Bước tiếp theo là đưa cảnh báo nguồn cần cập nhật vào lịch làm việc hằng ngày và đối chiếu định dạng dữ liệu thực được cấp quyền.

## V8.7.0 — Theo dõi Lazada và TikTok Shop qua URL

Đã hỗ trợ danh mục có tổng bán tích lũy khai báo rõ và giờ cập nhật. Cần xác minh định dạng xuất thực tế, phạm vi bộ đếm và mã biến thể với đối tác trước khi nhận diện tự động các trường riêng của từng sàn.

## V8.6.0 — Săn hàng theo số bán hai tuần

Đã dùng chung mốc Shopee cho tìm kiếm thông thường và lọc tăng trưởng. Tiếp theo cần đối chiếu dữ liệu Lazada và TikTok Shop được cấp quyền để xác định loại bộ đếm, kỳ thống kê và cách nhận diện biến thể trước khi tự tính tăng trưởng từ các sàn này.

## V8.5.0 — Dùng lại cách ghép cột theo nguồn

Đã hỗ trợ lưu mẫu cột, đối chiếu khi đổi thứ tự và chọn nguồn trên điện thoại. Bước tiếp theo là kiểm tra tệp xuất đã ẩn thông tin cá nhân của từng đối tác, đặc biệt là mã giao dịch, tiền tệ và cách ghi số tiền, trước khi tự động hóa thêm.

## V8.4.0 — Nhận diện cột báo cáo quảng cáo

Đã hỗ trợ ghép cột CSV và kiểm tra VND bằng tệp thử. Bước tiếp theo là kiểm chứng bằng mẫu xuất đã ẩn dữ liệu riêng của từng nền tảng và hỗ trợ ghi nhớ cách ghép cột khi cấu trúc tệp không đổi.

## V8.3.0 — Đối chiếu tệp chi quảng cáo

Đã nhập CSV theo mẫu chuẩn và cảnh báo chiến dịch chưa bù chi phí. Bước tiếp theo là hỗ trợ ánh xạ tên cột theo tệp xuất thực tế của đối tác và kiểm tra đơn vị tiền tệ trước khi nhập.

## V8.2.0 — Theo dõi ngân sách chiến dịch

Đã kết nối kế hoạch, ngân sách dự kiến, quảng cáo thực chi và hoa hồng đã nhận qua mã chiến dịch. Tiếp theo cần đối chiếu tệp chi quảng cáo từ đối tác, phát hiện khoản trùng và kiểm tra mã theo dõi trên dữ liệu được cấp quyền.

## V8.1.0 — Hiệu quả theo mã chiến dịch

Đã hỗ trợ so sánh theo mã do người dùng hoặc CSV cung cấp. Tiếp theo cần gắn mã theo dõi với chiến dịch ngay khi lập kế hoạch và đối chiếu chi phí quảng cáo thực tế để tính hiệu quả sau chi phí chung. Cần dữ liệu đối tác được cấp quyền để xác minh nguồn đơn.

## V8.0.0 — Từ săn hàng đến chiến dịch

Đã nối kết quả săn hàng với bản xem thử, phân công và tạo hai bản nháp ở bước 4. Tiếp theo cần hỗ trợ so sánh hiệu quả giữa các chiến dịch bằng số liệu đã đối soát. Kết nối Shopee thực tế vẫn cần tài khoản được cấp quyền.

## V7.9.0 — Kiểm tra quyền đọc Shopee

Đã kiểm thử quy trình bằng phản hồi mô phỏng. Cần thử trên tài khoản có quyền Open API và đối chiếu điều kiện hoa hồng với cổng đối tác trước khi xác nhận kết nối thực tế.

## V7.8.0 — Đối chiếu thông tin từng mặt hàng

Đã tách giờ cập nhật của nguồn khỏi giờ tải danh mục. Tiếp theo cần đối chiếu kết quả với danh mục có quyền truy cập thực tế và kiểm tra điều kiện nhận hoa hồng theo tài khoản đối tác.

## V7.7.0 — Độ mới của nguồn hàng

Đã kiểm tra kỳ bán và đối chiếu kho với lần quét trong ngày. Tiếp theo cần thử dữ liệu đối tác được cấp quyền, phân biệt thời điểm đối tác cập nhật với thời điểm tải danh mục và xác minh hoa hồng theo từng mặt hàng.

## V7.6.0 — Điều hành hôm nay

Đã liên kết công việc hằng ngày với Marketing và Báo cáo. Bước tiếp theo là kiểm chứng nguồn hàng và hoa hồng bằng dữ liệu đối tác được cấp quyền, theo dõi thời điểm cập nhật và cảnh báo nguồn cũ trước khi đề xuất bán.

## V7.5.0 — Đối soát hoa hồng

Đã có đối chiếu tiền thực nhận theo mã đơn và số đồng khớp toàn phần. Tiếp theo cần kiểm chứng mẫu chứng từ đã ẩn thông tin riêng, bổ sung ngày thanh toán, tiền về từng phần, phí và thu hồi.

## V7.4.0 — Đối chiếu liên kết theo sản phẩm

Đã kiểm tra cục bộ mã hàng, một số mã phân loại và hạn ưu đãi có sẵn. Tiếp theo cần đối soát giao dịch với báo cáo được cấp quyền từ đối tác và phân biệt hoa hồng chờ duyệt, đã duyệt, thực nhận.

## V7.3.0 — Tiếp tục công việc theo sản phẩm

Đã kết nối Tổng quan, đội phụ trách, nội dung, lịch, tiếp thị, tư vấn thử và sổ đơn theo mã hàng. Bước tiếp theo là kiểm chứng dữ liệu nguồn được cấp quyền, đối soát liên kết và đơn Affiliate trên cùng sản phẩm.

## V7.2.0 — Theo dõi độc lập từng nguồn

Đã tách mốc so sánh theo URL của từng sàn. Tiếp theo cần kiểm chứng nguồn được đối tác cấp quyền và độ mới của dữ liệu trên điện thoại thật.

## V7.1.0 — Hồ sơ đối tác và danh mục nhiều sàn

Đã có luồng kiểm tra các danh mục được cấp quyền, lọc theo sàn, tín hiệu bán và tỷ lệ hoa hồng. Cần kiểm chứng trên tài khoản đối tác và dữ liệu thật đã loại thông tin cá nhân trước khi xác nhận quyền kết nối trực tiếp từng sàn.

## Mục tiêu nghiệm thu trên Windows 11

- Chuẩn bị gói cài đặt ứng dụng Windows, mã nguồn ZIP theo phiên bản và hướng dẫn tiếng Việt. Người dùng có thể mở ứng dụng không cần Codex.
- Kiểm thử trên Windows 11 với cài mới, khởi động lại, nâng cấp giữ dữ liệu, sao lưu, khôi phục và gỡ cài đặt.
- Kiểm tra máy chủ cá nhân, kết nối iPhone, xử lý xung đột dữ liệu và thông báo khi laptop ngủ hoặc ngoại tuyến. Giữ thông tin đăng nhập ngoài mã nguồn và gói phân phối.

Đây là tiêu chí nghiệm thu dự kiến. V7.1 vẫn là ứng dụng web, chưa có bộ cài Windows.

## V7.0.0 — Săn riêng Shopee

Đã tách nguồn Shopee và bổ sung theo dõi bộ đếm khi người dùng quét. Còn cần xác nhận với tài khoản đã được cấp quyền, kiểm tra độ tin cậy của bộ đếm và mở rộng kết nối từng sàn. Bản công khai tiếp tục dùng danh mục đã cấp quyền. Chưa có đồng bộ tài khoản hay quét nền.

## V6.0.0 — Trung tâm điều hành

Đã kết nối kế hoạch ngày, nhân sự, phê duyệt nội bộ, xu hướng và cảnh báo trên Tổng quan. Giai đoạn V7.0 ưu tiên kiểm tra kết nối Shopee Affiliate bằng nguồn được cấp quyền. Cần phân biệt trạng thái đã đăng nhập trên sàn, đã cấu hình nguồn và đã lấy được dữ liệu mới.

## V5.8.0 — Chuẩn hóa sổ đơn

Đã xử lý các lỗi đối soát và đề xuất dựa trên dữ liệu cũ. Tiếp theo ở V6.0, gom các việc cần duyệt, sản phẩm có tín hiệu mới và cảnh báo từ báo cáo lên trang điều hành. Vẫn cần xác nhận với báo cáo sàn đã ẩn thông tin cá nhân trước khi hỗ trợ đơn nhiều dòng.

## V5.7.0 — Phân tích hiệu quả sản phẩm

Đã nối sổ Affiliate với bước phân tích của Văn phòng AI. Tiếp theo cần kiểm chứng ngưỡng gợi ý trên báo cáo đã ẩn dữ liệu cá nhân, xử lý đơn nhiều mặt hàng và đối chiếu hiệu quả giữa các tháng.

## V5.6.0 — Đối chiếu hoa hồng bằng tệp

Đã có luồng nhập và đối chiếu CSV trên điện thoại. Bước tiếp theo là kiểm tra với báo cáo thật đã loại thông tin cá nhân và xác định quy tắc tổng hợp đơn nhiều sản phẩm theo cấu trúc báo cáo thực tế. Chưa tự đồng bộ dữ liệu tài khoản.

## V5.5.0 — Điều hành hôm nay

Đã gom việc theo nhân viên và hiển thị tín hiệu bán tăng cho cả hàng trong kho và hàng mới. Cần kiểm tra chất lượng gợi ý với số liệu nhiều kỳ từ nguồn được cấp quyền, sau đó đối chiếu bằng hoa hồng thực nhận đã xác minh.

## V5.4.0 — Điều phối tập trung

Đã có yêu cầu chung, xem từng vai trò, duyệt bài riêng và thử tư vấn ngay trong quy trình. Cần đánh giá trên iPhone thật với sản phẩm được phép tiếp thị, đối chiếu mức hoa hồng xác nhận với ước tính và kiểm tra giới hạn của từng chương trình.

## V5.3.0 — Từ đăng ký đến bản nháp Shopee

Đã nối hồ sơ tự ghi nhận, chọn sản phẩm trong kho, đối chiếu ưu đãi và soạn nội dung trên điện thoại. Cần thử với danh mục được phép dùng và tài khoản đã duyệt trên iPhone để đánh giá luồng thực tế. Chưa xác thực tài khoản hoặc quyền nhận hoa hồng qua API.

## V5.2.0 — Kiểm tra nguồn và bật theo dõi

Đã nối Cài đặt, danh mục theo sàn và Săn hàng mỗi ngày. Bước tiếp theo là thử với tệp Shopee được cấp quyền trên iPhone và đối chiếu phân loại. Cần quyền riêng của đối tác để kiểm tra API tài khoản thật.

## V5.1.0 — Theo dõi sản phẩm đã duyệt

Đã đối chiếu kho với nguồn săn hàng trong ngày và chuyển sang phân công theo mã. Bước tiếp theo là kiểm tra với danh mục thật được cấp quyền trên iPhone, sau đó hỗ trợ đối chiếu đến từng phân loại khi nguồn cung cấp mã biến thể. Chưa tự thay đổi giá hoặc liên kết khi chưa duyệt.

## V5.0.0 — Đồng bộ theo yêu cầu

Đã triển khai tệp mã hóa và bản chung có kiểm tra phiên bản qua máy chủ riêng. Cần kiểm tra trên iPhone và Windows thật. Chưa hỗ trợ gộp tự động, đồng bộ nền hoặc vận hành liên tục khi laptop ngủ.

## V4.6.0 — Sổ tài chính nhập tay

Đã có báo cáo theo tháng, phân loại đơn, trạng thái hoa hồng và chi phí. Chưa đồng bộ giao dịch, đối soát thanh toán từng phần hoặc nhập tự động từ sàn.

## V4.5.0 — Chăm sóc khách theo bài viết

Đã kết nối bài đã duyệt với hồ sơ, lịch hẹn và gợi ý tư vấn mô phỏng. Nhận tin, đăng bài và gửi phản hồi thật qua nền tảng vẫn cần tích hợp API được cấp quyền.

## V4.4.0 — Xưởng nội dung

Đã có bộ bảy định dạng văn bản theo sản phẩm và xuất tệp sau duyệt. Tạo tệp ảnh và video thực tế vẫn cần công cụ sản xuất và quyền sử dụng tư liệu phù hợp.

## V4.3.0 — Trợ lý theo vai trò

Đã có luồng hỗ trợ bảy bước qua Ollama trên máy riêng và chuyển thủ công trên web. Cần đánh giá chất lượng với mô hình thật trên laptop và kiểm tra ghép nối điện thoại thực tế. Điều phối động và vận hành tự chủ chưa triển khai.

## V4.2.0 — Đã triển khai kết nối danh mục

Bốn sàn dùng tệp hoặc URL do người dùng có quyền truy cập. Còn cần quyền đối tác, tài liệu chính thức và kiểm thử tài khoản trước khi kết nối API thực cho từng sàn. Shopee đã có bộ kết nối máy chủ riêng để thử khi đủ quyền.

## V4.1.0 đã triển khai

Phát hiện tín hiệu sớm theo ba ngày, xếp hạng cùng dữ liệu tuần và chỉ rõ giới hạn của nguồn. V4.2 ưu tiên khả năng kết nối nguồn Affiliate chính thức tùy quyền tài khoản từng sàn.

## V4.0.0 đã triển khai

Từ kết quả tìm mới hoặc theo dõi định kỳ, người dùng có thể duyệt sản phẩm vào kho và tạo ngay bản nháp tiếp thị trên điện thoại. Tiếp tục ưu tiên chất lượng tín hiệu xu hướng và độ mới của dữ liệu từng nguồn.

## Quyết định của chủ ứng dụng

- **1D** — Hỗ trợ tiếp thị liên kết, dropshipping, bán trực tiếp và mở rộng mô hình khác. Mỗi mặt hàng phải truy về được nguồn gốc và biến thể. Phân biệt liên kết sản phẩm với liên kết tiếp thị.
- **2B** — Làm cho thị trường Việt Nam và điện thoại trước. Tiếp theo là đồng bộ với laptop Windows 11, rồi mở rộng quốc tế. Giữ khả năng chuyển máy chủ.
- **3B** — Vận hành bán tự động. AI được nghiên cứu, sàng lọc, đề xuất và chuẩn bị nội dung. Chủ ứng dụng duyệt trước khi chọn bán và thực hiện hành động ra bên ngoài. Không tự đăng bài, nhắn tin, đặt hàng hay chi tiêu.
- **4B và 4C** — Ưu tiên nguồn miễn phí, sẵn sàng đầu tư khi có lợi ích rõ. Với từng dịch vụ, cần nêu quyền truy cập, dữ liệu gửi đi, chi phí dự kiến, hạn mức, cách dừng và tiêu chí đo hiệu quả. Chỉ kích hoạt sau khi chủ ứng dụng đồng ý riêng.

## Luồng công việc

Tìm ngoài kho → đối chiếu nguồn, ảnh và giá → duyệt vào kho → chọn mô hình bán → kiểm tra quyền tiếp thị và hoa hồng nếu có → chuẩn bị chiến dịch → duyệt nội dung → phân phối → tư vấn → đối soát. Giữ cùng mã sản phẩm ở mỗi bước, kèm lịch sử quyết định. Luôn tách hàng mẫu, tín hiệu quan tâm và số liệu giao dịch.

## Các mốc phát triển

| Mốc | Phạm vi và điều kiện nghiệm thu |
| --- | --- |
| 3.0 thử nghiệm | Một nút tìm hàng ngoài kho, tùy chọn gõ yêu cầu, mở cổng nguồn và xem dấu hiệu quan tâm. Lọc trùng, xem nguồn, duyệt vào kho rồi mở đúng chiến dịch. Kiểm chứng khả năng đọc nguồn công khai trên mạng thật trước khi coi nguồn đã hoạt động ổn định. |
| 3.1 thử nghiệm | Đã hỗ trợ nhiều danh mục, so sánh hai nhà bán, phát hiện tăng theo số bán hai tuần, kiểm tra độ mới và thay đổi giữa các lần tìm. Cần xác minh nguồn thật tại Việt Nam. |
| 3.2 thử nghiệm | Nhập ưu đãi Shopee trên điện thoại, duyệt biến thể và chuyển sang chiến dịch. Đã thử máy chủ riêng với dữ liệu mô phỏng. Cần đối chiếu quyền, định dạng và kết quả thật khi được Shopee cấp quyền. |
| 3.2.1 | Dò chủ đề cho Shopee và so sánh hai tuần từ ba mốc tổng đã bán. Cần xác nhận cách tính Sales và khả năng xuất tệp với nguồn thực tế. |
| Tiếp theo | Khi đủ dữ liệu, thử trọng số xu hướng 25%, nhu cầu 20%, lợi nhuận 15%, cạnh tranh 15%, uy tín 10%, nội dung 10%, rủi ro 5%. Giữ riêng thang điểm cũ để đối chiếu. |
| 3.2 | Kết nối Affiliate theo quyền thực tế của từng đối tác. Đối chiếu mã, biến thể, tình trạng bán và hoa hồng. Giữ bí mật trên máy chủ, hỗ trợ thu hồi quyền. |
| 3.3 thử nghiệm | Đã bàn giao tuần tự qua 7 vai trò, yêu cầu sửa và duyệt trên điện thoại. Đã mở bản nháp theo mã sản phẩm. Kết quả theo quy tắc cục bộ. |
| 3.4 thử nghiệm | Đặt lịch và mở phòng tư vấn từ bài đã duyệt, giữ đúng mã khi chuyển màn hình và chặn sử dụng lịch cũ cho tư vấn. Các kênh vẫn mô phỏng. |
| 3.5 thử nghiệm | Ghi nhớ sản phẩm, nhu cầu và ngân sách. Lưu tóm tắt có xác nhận vào hồ sơ, hẹn chăm sóc và tiếp tục tư vấn từ Việc hôm nay. Hội thoại mô phỏng cục bộ. |
| 3.6 thử nghiệm | Theo dõi bài, lịch và khách đến hẹn trên từng quy trình. Dùng lời tư vấn đã duyệt, tạo lại nháp bị thiếu và mô phỏng riêng một lịch. Cần xác minh quyền và cách dừng trước khi bật kênh thật. |
| 3.7 thử nghiệm | Phân tích danh sách Shopee trên iPhone từ trang lưu hoặc tệp, chọn đúng giá, bàn giao cho 7 vai trò. Cần đối chiếu với bản lưu thực và tài khoản được cấp quyền. |
| 3.8 thử nghiệm | Săn hàng hằng ngày khi mở Tổng quan, lưu một nguồn, phát hiện sản phẩm mới và biến động. Cần kiểm tra nguồn công khai thực tế trên điện thoại. |
| 3.9 thử nghiệm | Điều hành hôm nay tập hợp việc cần xử lý và một sản phẩm đáng xem theo dữ liệu trong ngày. |
| Tiếp theo | Đối soát đơn và hoa hồng theo nguồn. Đồng bộ điện thoại với laptop có kiểm soát xung đột, sao lưu và khôi phục. |
| 4.0 | Nghiên cứu theo lịch trên máy chủ hoặc laptop. Nhật ký, giới hạn chi phí, phân quyền và cơ chế dừng. Giữ phê duyệt của chủ ứng dụng. |
