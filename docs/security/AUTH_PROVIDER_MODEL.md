# Nhà cung cấp xác thực · 01D.3

Mặc định hoặc STUDIO_AUTH=local tiếp tục gọi studio.authenticate. Chỉ máy chủ cấu hình supabase-lab, STUDIO_TEST_DB=isolated, hai kết nối PG cùng database loopback. Nếu cấu hình sai, dừng. Không có lựa chọn provider từ request, không thử mật khẩu cũ khi GoTrue từ chối.

Next Server Action → GoTrue REST cục bộ → GET /user xác nhận UUID và email đã xác minh → role studio_bridge qua hàm studio.exchange_identity → phiên Studio → studio_app → studio.me(), can(), RLS. Dùng fetch không cache, từ chối redirect, giới hạn 4 giây. Không thêm SDK, CLI, khóa service_role hoặc thư viện SSR. Next đọc cookie ở máy chủ. Việc refresh tự động của SDK SSR chưa được thử.

Mỗi cụm lab chỉ tin một instance GoTrue tại 127.0.0.1:59999. Script tạo DB authlab riêng trong cụm tạm, Mailpit nghe loopback. Không tái sử dụng mapping giữa hai issuer. studio_bridge có thể phát hành phiên theo UUID đã liên kết nên cần bảo vệ như secret quản trị giới hạn. Không cấp hàm này cho studio_app. Chưa phù hợp đa issuer hoặc production.
