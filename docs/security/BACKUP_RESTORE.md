# Diễn tập PostgreSQL 01D.1

## 01D.4 · Cập nhật thử nghiệm

verify-auth.sh dừng web và GoTrue, kiểm tra không còn client khác trong cụm tạm. Sao lưu lần lượt hai DB khi không có writer. Khôi phục vào hai DB khác cùng cụm, so sánh snapshot, UUID, subject và policy. Xóa phiên và refresh token trước mở dịch vụ. Chưa kiểm tra trên máy riêng. Không đưa dump lên Git.

## Diễn tập 01D.2

Chạy lại script với 015. Đối chiếu 15 phiên bản, 4 tài khoản, 3 quan hệ thành viên, 3 phiên, 3 văn phòng, 3 nhiệm vụ, 13 sự kiện, 1 bút toán 100 đồng, 19 FK và 7 bảng RLS. So sánh các ACL, policy và thuộc tính hàm, xóa phiên thử ở database phục hồi trước khi sử dụng. Dump 0,499 giây, restore 0,214 giây trên bộ dữ liệu nhỏ. Bộ 20 ca RLS và kiểm tra đăng nhập, tạo việc, đổi biến ngữ cảnh tùy chỉnh và đọc lại dưới studio_app đạt. Xem [nâng cấp](DATA_MIGRATION_PLAN.md) và [rollback](MIGRATION_ROLLBACK.md). Các số liệu phía dưới thuộc 014.

Chạy từ gốc bằng `bash scripts/verify-backup.sh` với Node 24, pnpm 11.25.0, openssl, PostgreSQL server và client cùng major (initdb, pg_ctl, pg_dump, pg_dumpall, pg_restore, createdb, psql) cùng pgcrypto. Dùng người dùng thường và cổng 54614 còn trống. Cài khóa đóng băng trước. Script khởi tạo cụm riêng ở loopback, tạo mật khẩu ngẫu nhiên, dùng thư mục tạm giới hạn quyền. Không dùng URL production.

1. Áp dụng migration chuẩn, tạo ba văn phòng, bốn tài khoản, vai trò, phiên, nhiệm vụ, phê duyệt, hồ sơ sản phẩm và khách trong JSONB, bút toán cùng audit.
2. pg_dump -Fc sao lưu schema, dữ liệu, chủ và grant. pg_dumpall --roles-only --no-role-passwords ghi vai trò riêng, xác nhận có studio_app. Không có mật khẩu role trong bản roles. Bản dữ liệu vẫn chứa dữ liệu xác thực thử nên không đưa vào Git.
3. Tạo database restored từ template0 trên cùng cụm, khôi phục nguyên tử với pg_restore. Tái sử dụng role cấp cụm. Không ghi đè nguồn, không chạy lại file roles trên cụm đang dùng.
4. So sánh thống kê, tổng tiền, FK đã xác thực, policy, RLS, ACL bảng, hàm và cấu hình search_path. Chạy lại migrate để đối chiếu checksum và bộ kiểm thử RLS trên restored. Dừng cụm và xóa thư mục thử khi thoát.

## Kết quả

PostgreSQL 19.0, dump 0,268 giây, restore 0,196 giây, không tính tạo cụm, xuất roles và kiểm thử. Hai bên khớp 14 migration, 4 tài khoản, 3 phiên, 3 văn phòng, 3 nhiệm vụ, 1 hồ sơ nguồn, 1 hồ sơ khách, 14 sự kiện, 1 bút toán thử 100 đồng, 10 FK hợp lệ. Không phát hiện bút toán sai theo điều kiện script. 20/20 ca trên restored đạt, gồm tạo phiên, nhiệm vụ, duyệt và ghi sổ qua hàm ứng dụng. Bước bổ sung kết nối trực tiếp dưới studio_app đến restored, đăng ký, tạo nhiệm vụ, đăng xuất, đăng nhập lại và xác nhận chỉ đọc được nhiệm vụ vừa tạo. Số liệu so sánh lấy trước bước ghi bổ sung này.

Đây là diễn tập logic trên dữ liệu tổng hợp. Không kiểm chứng phục hồi role trên máy mới, toàn bộ giao diện trên restored, phục hồi theo thời điểm, thời gian ngừng dịch vụ hoặc sao lưu production. Khi phục hồi thật cần kho mã hóa riêng, kiểm soát truy cập, cấp lại thông tin xác thực, đối soát từng ID, JSONB và tổng tiền theo tenant, thu hồi phiên cũ và chạy lại kiểm thử web trước chuyển lưu lượng.

## 01D.4 · Hai cơ sở dữ liệu trong lab

Chạy từ gốc với PostgreSQL có pg_dump, pg_restore, Chromium, pyotp, AUTH_BIN trỏ GoTrue 2.200.0 (có thư mục cấu hình ../etc/auth), MAIL_BIN trỏ Mailpit 1.35.1. Sau cài frozen và build Studio, chạy `bash scripts/verify-auth.sh`. Chỉ dùng cụm tạm trên loopback, không nhận URL dữ liệu thật.

Dừng cả hai tiến trình ghi trước mỗi cặp dump. Tách bản phục hồi A và B bằng database mới trên cùng cụm. Giữ bản đối chiếu B độc lập với dump thử, trong thư mục riêng quyền 0700. Đối chiếu nội dung users, sessions, refresh_tokens, tài khoản nghiệp vụ, liên kết, membership, vai trò, nhiệm vụ, audit, sổ, tổng tiền, FK và tên policy. Chặn khởi động khi B không khớp, kể cả cặp A/A. Kiểm tra UUID liên kết đang hoạt động thuộc tập người dùng đã phục hồi. Hủy phiên, refresh token, thay khóa ký trước khi mở lại. Không đưa tệp đối chiếu, mật khẩu, token hay dump vào Git.

Cổng kiểm tra nằm trong quy trình khởi động của script. Khi vận hành thật phải giữ bảo trì nếu thiếu mốc tin cậy, nếu có thu hồi sau mốc hoặc nếu chưa đối soát xong. Cần xác thực tính toàn vẹn kho backup ngoài máy, đồng bộ nhật ký thay đổi và kiểm tra toàn bộ cấu hình quyền. Việc chạy dịch vụ thủ công ngoài script không tự áp dụng cổng này.
