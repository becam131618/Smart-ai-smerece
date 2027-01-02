# Tín hiệu hiện tại từ 03C

Chỉ xem ứng viên trong tối đa 90 ngày, mặc định 90. Báo cáo mới ghi revision 2 trong từng chuỗi, có thể lưu ghi chú sản phẩm với một từ khóa, tham chiếu gốc và các loại views (lượt xem), quote (giá báo VND), idea (khai báo định tính không có số). Không dùng hạng năm khi tìm cơ hội. Tối đa 90 giá trị mới mỗi dòng. Giá tham chiếu Open Prices là tùy chọn. Không yêu cầu nhập từng từ khóa để rà soát dữ liệu đã có.

Xem [quy trình hiện hành](03C_PRODUCT_DISCOVERY.md). Phần v1 dưới đây chỉ để đối chiếu lịch sử.

# Tín hiệu thị trường Việt Nam · v1

Trong Giám đốc AI, lập kế hoạch kinh doanh có hình thức Affiliate hoặc Bán hàng, duyệt kế hoạch thủ công bắt đầu từ Thị trường → Nguồn hàng. Tại Thị trường chọn mục tiêu và nhóm sản phẩm, chọn kỳ, khai ngày công bố chung nếu biết rồi dán từng chuỗi được phép sử dụng. Không nhập thông tin cá nhân, token hay thông tin đăng nhập.

```text
từ khóa;loại;nguồn;tham chiếu bản xuất;ngày đầu;giá trị,giá trị,?,giá trị
```

Ngày UTC dạng YYYY-MM-DD. Một dòng cho một phạm vi và thang đo ổn định trong một bản xuất. Mỗi số nguyên không âm là một ngày liên tiếp, ? là ngày trống. Không dán CSV gốc nhiều cột, không ghép nhiều lần xuất Google Trends. Với rank dùng năm YYYY và một hạng nguyên dương duy nhất. Ví dụ dẫn theo [Google Trends Việt Nam](https://trends.withgoogle.com/year-in-search/2025/vn/) trong nhóm Cách làm.

```text
Trà vải;rank;Google Trends;Year in Search VN Cách làm;2025;1
```

- rank là hạng trong bảng năm, index là chỉ số tương đối 0–100. search là lượt tìm tuyệt đối khi nguồn cung cấp. content đếm bài, engagement đếm tương tác, sold đếm sản phẩm bán, reviews đếm đánh giá, sellers đếm nhà bán quan sát. Chỉ dùng số liệu theo ngày cùng định nghĩa, không nhập tổng lũy kế làm số phát sinh ngày.
- Quốc gia cố định VN, địa phương và phạm vi mẫu cần ghi trong tham chiếu nếu có. Từ khóa là chủ đề, category là nhóm do người nghiên cứu chọn. Phương pháp nhập tay, nguồn chưa xác minh độc lập, chỉ dùng nội bộ. Ghi ngày công bố riêng, nếu trống lưu null. Ngày đầu năm trong lưu trữ rank là khóa kỳ, không phải quan sát ngày 1/1. Thời điểm nhập là started của lượt. Khóa tín hiệu trong phiên bản là ID lượt + chỉ số dòng gốc + vị trí ngày. Không cộng dồn qua các lượt.
- Tối đa 12 dòng, 730 ngày mỗi dòng, mỗi giá trị ≤ 10⁹, văn bản nhập tối đa 6.000 ký tự, JSON chuẩn tối đa 6.000 byte và payload PostgreSQL tối đa 8 KiB. Giới hạn nào đến trước được áp dụng trước. Không mở URL, chạy công thức hay gọi mô hình. Không kéo nguồn theo lịch.
- Nếu có, chọn giá từ hồ sơ Open Prices trong danh sách đã lọc. Chỉ VN, VND, đơn vị rõ, phiên bản mới nhất và cùng văn phòng. Người duyệt kiểm tra sự phù hợp giữa sản phẩm với nhóm. Không gộp kho dữ liệu khác giấy phép.
- Đối chiếu [cách tính](TREND_ANALYSIS.md) và [quy tắc đề xuất](OPPORTUNITY_SCORING.md). Người dùng xem báo cáo trước khi duyệt ở Giám đốc AI. Nguồn hàng chỉ hiện bản được duyệt, tối đa 10 bản gần nhất. Hệ thống giữ lịch sử thực thi. Đừng duyệt để sử dụng khi mâu thuẫn chưa được làm rõ.
