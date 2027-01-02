# Chi phí dự kiến

Giả định giữ PostgreSQL nghiệp vụ, cùng lưu lượng và cùng yêu cầu khôi phục. Chưa có số người dùng hoạt động, số email, SLA hoặc thử tải để định giá. Không áp dụng số tiền thuê bao chưa xác minh.

|Phương án|CPU, RAM và lưu trữ|Vận hành, bảo mật và mở rộng|
|---|---|---|
|Hiện tại|bcrypt dùng CPU PostgreSQL, pool và session chia sẻ RAM và ổ đĩa|Một bản sao lưu nghiệp vụ. Tự duy trì giới hạn, email, MFA, khôi phục và vá lỗi. Tải xác thực cạnh tranh với giao dịch.|
|GoTrue tự quản|Tiến trình Go, pool bổ sung, DB auth, nhật ký và sao lưu riêng|Cần SMTP, TLS, quản lý khóa, cập nhật, giám sát, giới hạn và diễn tập hai DB. Có thể tăng số instance sau khi kiểm tra nhất quán.|
|Supabase Cloud|DB nghiệp vụ vẫn cần tài nguyên. Phần auth phụ thuộc gói, số người dùng, lưu trữ và mạng|Giảm vận hành máy chủ auth, vẫn cần SMTP phù hợp, backup, kiểm soát vị trí dữ liệu, khóa và kế hoạch rời dịch vụ.|

Chi phí dịch vụ mua thêm của lần thử là 0 đồng. Chưa tính nhân sự và máy có sẵn. Duy trì mặc định cũ, tiếp tục lab trước mọi quyết định thuê dịch vụ.

## Kịch bản 01D.4, giả định lập ngân sách

Mỗi văn phòng 5 người, 2 phiên đồng thời, 10 lần đăng nhập/ngày, 5 thư/tháng. Cả hai DB cộng 50 MB/văn phòng. Bảy bản đầy đủ không nén, chưa tính WAL, index tăng trưởng và dự phòng.

|Văn phòng|Người|Phiên|Login/ngày|Thư/tháng|DB GB|Backup GB|
|---:|---:|---:|---:|---:|---:|---:|
|10|50|20|100|50|0,5|3,5|
|100|500|200|1.000|500|5|35|
|1.000|5.000|2.000|10.000|5.000|50|350|

Ước tính ban đầu để đặt bài thử cho N văn phòng, chưa benchmark. Giả sử đỉnh bằng 20 lần trung bình, 0,4 CPU-giây/login và mục tiêu tải 50%, cần cộng 20 × 10N × 0,4 / 86400 / 0,5 lõi vào tải nền. Giả sử RAM nền 2 GiB và 1 MiB/phiên, cộng 2N MiB ngoài cache DB. Dự toán tháng bằng giá máy + GB lưu trữ và backup × đơn giá tương ứng + thư × đơn giá + (4 + N/100) giờ bảo trì × đơn giá nhân sự. Với Cloud thay phần máy auth bằng giá gói và vượt hạn mức. Không có báo giá xác minh.
