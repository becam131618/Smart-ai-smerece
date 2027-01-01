# Danh mục nguồn 03A

Khảo sát theo đồng hồ lab 2027-01-01 UTC. Mã HTTP chỉ cho biết tình trạng truy cập trang ở lần kiểm tra. Chưa ký điều khoản, tạo khóa, cấp quyền đối tác hoặc gọi API thương mại. Trừ Open Prices, chưa xác minh được hạn mức, chi phí hoặc quyền thương mại theo tài khoản. Phải kiểm tra điều khoản tại thị trường áp dụng, quyền lưu, tái sử dụng và giá trước khi mở từng nguồn. Không ngầm coi miễn phí hoặc được phép thu thập vì trang công khai.

| Nguồn, đơn vị và tài liệu | Dữ liệu, quyền và điều kiện | Khả năng truy cập và rủi ro |
|---|---|---|
| [Shopee Open Platform](https://open.shopee.com/) | A dự kiến, dữ liệu shop và hàng của đối tác được ủy quyền, cần tài khoản và quyền ứng dụng. Chưa có quyền tìm toàn sàn | Lab bị chặn. Dữ liệu theo shop và biến thể. Không thay bằng endpoint nội bộ |
| [TikTok Shop Partner Center](https://partner.tiktokshop.com/docv2) | A dự kiến, danh mục và dữ liệu người bán theo thị trường và scope ứng dụng, cần đối tác và shop cho phép | HTTP 200 tài liệu, chưa xác minh ứng dụng. Điều kiện theo khu vực và phiên bản |
| [Lazada Open Platform](https://open.lazada.com/) | A dự kiến, thao tác sản phẩm theo ủy quyền người bán. Chưa có quyền tải danh mục công khai | HTTP 200 cổng, HTML dễ đổi và giá phụ thuộc voucher |
| [Tiki Open Platform](https://open.tiki.vn/) | A dự kiến, kiểm tra điều kiện nhà bán, tài khoản và quyền sử dụng dữ liệu. Điểm đọc trong discovery cũ thuộc D đến khi xác minh | HTTP 302, chưa kiểm chứng quyền sử dụng ngoài lab |
| [Google Trends](https://developers.google.com/search/apis/trends) | API giới hạn tiếp cận, cần kiểm tra điều kiện tham gia. Chỉ tín hiệu quan tâm, không phải giá, đơn hoặc doanh thu | HTTP 200, phạm vi địa lý và phương pháp chuẩn hóa ảnh hưởng so sánh |
| [Shopee Affiliate](https://affiliate.shopee.vn/), [ACCESSTRADE Việt Nam](https://pub.accesstrade.vn/) | A dự kiến sau duyệt publisher, chiến dịch và quyền API riêng. Cần xác minh tỷ lệ, điều kiện ghi nhận và đối soát từng tài khoản | Shopee chặn ở lab, ACCESSTRADE 301. Chưa kiểm tra chuyển đổi, thời hạn và hoàn đơn |
| [Open Prices của Open Food Facts](https://prices.openfoodfacts.org/api/docs) | A và B. Đọc công khai theo [API.md](https://github.com/openfoodfacts/open-prices/blob/main/API.md) và [giấy phép dữ liệu](https://huggingface.co/datasets/openfoodfacts/open-prices). Quan sát sản phẩm, điểm bán, ngày, giá, quy cách | HTTP 200, không yêu cầu khóa ở GET đã thử. Dữ liệu cộng đồng có thể sai, cũ, thiếu, thay đổi. Không có cam kết SLA |
| Báo giá người dùng | C. Cần quyền cung cấp và sử dụng. 1 dòng/lần, không tải tệp, không tự mở liên kết | Không cần tài khoản ngoài. Chưa kiểm chứng khai báo hoặc tư cách Affiliate |
| [1688](https://open.1688.com/) và [Alibaba](https://open.alibaba.com/) | Chỉ khảo sát tương lai. Cần xác nhận đối tác, quyền dữ liệu, vùng, thuế và điều kiện bán buôn | Hai cổng HTTP 200. Giá bậc số lượng, vận tải, tỷ giá chưa biết |
| Trang khác, dữ liệu mẫu | D khi thiếu căn cứ. E khi bị cấm hoặc cần vượt đăng nhập, CAPTCHA hay chống bot. F chỉ dùng thử | Không mở các đường này trong adapter mới |

## Điều kiện nguồn đang dùng

Open Prices do Open Food Facts và cộng đồng đóng góp. [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) cho phép tái sử dụng kể cả thương mại theo điều kiện giấy phép. Ghi công, giữ thông báo giấy phép, xét nghĩa vụ chia sẻ cơ sở dữ liệu phái sinh khi sử dụng công khai. Không công bố dữ liệu nội bộ, không trộn thành tập tái phân phối khi chưa kiểm tra tính tương thích. Không sao chép ảnh, hóa đơn hay danh tính người đóng góp. Không gửi sản phẩm lên dịch vụ.

Tài liệu nêu trung bình 2 yêu cầu/giây/IP, 120/phút, tôn trọng Retry-After và dùng bản xuất cho khối lượng lớn. API đọc đã thử không phát sinh phí hoặc đăng ký. Studio dùng User-Agent có liên hệ dự án, một trang/lần, không quét phân trang, không tự thử lại. Khi gặp 429 dừng, chờ tối thiểu theo nguồn trước lượt tiếp theo. Xem [giới hạn lab](SOURCE_ADAPTERS.md). Chưa xác minh mức phí thương mại của dịch vụ khác nên không lập dự toán bằng giá giả.
