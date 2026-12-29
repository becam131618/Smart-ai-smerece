# Đánh giá Supabase Auth 01D.1

## 01D.4 · Cập nhật thử nghiệm

Giữ local mặc định. Không nhập hash. Chưa có cutover thật. Trước chuyển phải khóa đường đăng nhập local của tài khoản đã chuyển, đối chiếu issuer, xác minh độc lập, xóa phiên và đặt lại mật khẩu có kiểm soát. Không tự mở lại mật khẩu cũ khi GoTrue lỗi.

## Ràng buộc sau 015

Định danh Supabase đề xuất phải ánh xạ vào accounts.id ổn định, không ánh xạ riêng từng văn phòng. Kiểm tra lại accounts.enabled, office_memberships.status, quyền theo tenant và trạng thái offices từ máy chủ. Không dùng claims phía client để ghi đè membership. Giữ lựa chọn văn phòng theo phiên độc lập, khả năng khóa từng tenant và thu hồi toàn tài khoản. Chưa chuyển provider, chưa tạo dự án Supabase, chưa thực hiện 01D.3.

Chỉ đánh giá. Không tạo project, bảng, tài khoản Supabase hoặc chuyển dữ liệu. Nguồn chính thức đã đối chiếu gồm [Next.js SSR](https://supabase.com/docs/guides/auth/server-side/nextjs), [phiên](https://supabase.com/docs/guides/auth/sessions), [bảo vệ mật khẩu](https://supabase.com/docs/guides/auth/password-security), [đăng nhập và khôi phục](https://supabase.com/docs/guides/auth/passwords), [mã Auth](https://github.com/supabase/auth/blob/master/internal/models/user.go) và [tự vận hành](https://supabase.com/docs/guides/self-hosting/docker).

## Kết luận tương thích

Hiện tại bcrypt nhận chuỗi hex sau bước SHA-256. Thử trong PG19 với giá trị ngẫu nhiên xác nhận so sánh trực tiếp đầu vào gốc không khớp, đường xử lý hiện tại khớp. Supabase Auth dùng bcrypt và mã xác minh so sánh mật khẩu gửi vào. Không kết luận có thể nhập trực tiếp để giữ mật khẩu. Chưa chạy Supabase thực. Chọn luồng thiết lập lại qua email đã xác minh, không yêu cầu người dùng gửi mật khẩu, không xuất hash. JWT và refresh token không tương đương studio_session. Yêu cầu đăng nhập mới.

|Phương án|Kỹ thuật và bảo mật|Bảo toàn và rollback|Chi phí và phụ thuộc|
|---|---|---|---|
|A giữ hiện trạng|Thấp, tương thích PG và RLS hiện tại. Cần thu hồi phiên, giới hạn đăng nhập và rà soát vai trò|Giữ ID, mật khẩu, dữ liệu. Không chuyển phiên. Hoàn nguyên mã từng thay đổi|Không phát sinh dịch vụ mới, tự quản hiện tại. Còn chi phí bảo trì|
|B thử Auth riêng|Vừa đến cao, Next SSR, ánh xạ UID và bridge xác thực tin cậy vào PostgreSQL. Kiểm tra lại toàn bộ hàm phụ thuộc me()|Giữ PK và FK nghiệp vụ, tài khoản thử đặt lại mật khẩu. Tắt adapter và quay về xác thực cũ trên bản sao|Có thể thử cục bộ, thêm tài nguyên Docker, email thử và công vận hành. Nếu dùng cloud sẽ phụ thuộc Auth ngoài|
|C chuyển cả Auth và PG|Cao, kiểm tra pgcrypto, role, schema, grant, RLS, pool, network, backup và giới hạn quyền quản trị ở đích|Cần đối soát toàn bộ, đăng nhập mới, dự phòng DB cũ và ghi phát sinh. Rollback khó nhất|Tự host cần hạ tầng, cập nhật và giám sát. Cloud phụ thuộc nhà cung cấp, compute, lưu trữ, email, mạng và sao lưu|

Chi phí dịch vụ phát sinh 01D.1 là 0. A không mua thêm dịch vụ. B có thể thử không mất phí dịch vụ trên máy đủ tài nguyên. C chưa thể định giá khi thiếu MAU, dung lượng, lưu lượng, mức dự phòng và phương án vận hành. Không chốt chi phí production hoặc mua gói.

## Trình tự đề xuất

1. Duy trì A đến khi chốt quyền. Ưu tiên B trên dữ liệu giả lập khi được duyệt. Chưa chọn C. Chụp snapshot, kiểm role, checksum, mỗi ID và số dòng theo tenant trước thử.
2. Giữ accounts.id làm ID nghiệp vụ. Đề xuất ánh xạ duy nhất theo nhà cung cấp và UID tới ID này. Không dùng email đơn lẻ làm bằng chứng. Giữ nguyên email gốc, office_id, quyền, tác nhân, tác vụ, lịch sử, nhật ký và sổ. Không có cột tên hiển thị cá nhân riêng trong accounts. Bảo toàn tên văn phòng và kiểm kê nguồn tên khác trước khi di chuyển.
3. Tách hàng đợi xử lý email trùng sau chuẩn hóa hoặc chưa xác minh, không tự ghép. Không mở tài khoản/văn phòng khóa. Duyệt admin riêng, không suy quyền từ metadata do người dùng sửa. Nhiều văn phòng cần quan hệ thành viên rõ ràng, từ chối tenant chưa được cấp. Không nhân bản tài khoản hoặc đổi FK.
4. Dùng client SSR theo request và cơ chế làm mới cookie của Next. Xác minh claims phía máy chủ, kiểm thêm trạng thái thu hồi khi cần. Không chỉ tin getSession hoặc cookie. Không cache phản hồi có Set-Cookie dùng chung. Tách khóa công khai với secret quản trị, cấm service role ở frontend và giao dịch web thông thường.
5. Kết nối pg trực tiếp không tự có auth.uid(). Thiết kế chuyển ngữ cảnh đã xác minh vào giao dịch và thay me() có kiểm soát sau phê duyệt. Kiểm lại mọi Server Action, API, tác nhân audit, logout, hạ quyền, hết phiên và tenant A/B/C. Không tin role hoặc office_id client.
6. Nếu sai liên kết, sai tổng sổ hoặc quyền, dừng ghi, chặn phiên mới, đối soát thay đổi sau snapshot, phục hồi vào cụm độc lập, quay lại phiên bản ứng dụng và xác thực cũ, yêu cầu đăng nhập lại. Không khôi phục mù dữ liệu đã thay đổi hoặc kích hoạt lại phiên thu hồi. Chỉ chuyển thật khi diễn tập và được nghiệm thu riêng.

## Thử B tại 01D.3

015 dùng bcrypt trên hex SHA-256 của mật khẩu UTF-8. GoTrue nhận mật khẩu trực tiếp. Không giả định nhập được hash. Không chuyển hash thật. A yêu cầu xác thực lại cả hai đầu và duyệt chống ghép nhầm. B đặt mật khẩu mới bằng email đã xác minh, đã thử recovery trên danh tính lab. C chuyển tại lần đăng nhập kế tiếp đòi hỏi xử lý mật khẩu đồng thời tại hai hệ thống và rollback phức tạp, chưa chọn. Ưu tiên B sau xác minh độc lập. Chưa duyệt chuyển hàng loạt hoặc giữ nguyên phiên cũ.

Xem [ánh xạ](AUTH_IDENTITY_MAPPING.md), [thử nghiệm](AUTH_MIGRATION_TEST.md) và [rollback](AUTH_ROLLBACK.md).
