# Chi phí dự kiến

Giả định giữ PostgreSQL nghiệp vụ, cùng lưu lượng và cùng yêu cầu khôi phục. Chưa có số người dùng hoạt động, số email, SLA hoặc thử tải để định giá. Không áp dụng số tiền thuê bao chưa xác minh.

|Phương án|CPU, RAM và lưu trữ|Vận hành, bảo mật và mở rộng|
|---|---|---|
|Hiện tại|bcrypt dùng CPU PostgreSQL, pool và session chia sẻ RAM và ổ đĩa|Một bản sao lưu nghiệp vụ. Tự duy trì giới hạn, email, MFA, khôi phục và vá lỗi. Tải xác thực cạnh tranh với giao dịch.|
|GoTrue tự quản|Tiến trình Go, pool bổ sung, DB auth, nhật ký và sao lưu riêng|Cần SMTP, TLS, quản lý khóa, cập nhật, giám sát, giới hạn và diễn tập hai DB. Có thể tăng số instance sau khi kiểm tra nhất quán.|
|Supabase Cloud|DB nghiệp vụ vẫn cần tài nguyên. Phần auth phụ thuộc gói, số người dùng, lưu trữ và mạng|Giảm vận hành máy chủ auth, vẫn cần SMTP phù hợp, backup, kiểm soát vị trí dữ liệu, khóa và kế hoạch rời dịch vụ.|

Chi phí dịch vụ mua thêm của lần thử là 0 đồng. Chưa tính nhân sự và máy có sẵn. Duy trì mặc định cũ, tiếp tục lab trước mọi quyết định thuê dịch vụ.
