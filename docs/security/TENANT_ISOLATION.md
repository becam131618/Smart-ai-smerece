# Cách ly văn phòng 01D.1

## Cập nhật 015 · kiểm thử 01D.2

- Bảy bảng studio bật RLS. Không cấp ghi trực tiếp cho studio_app, không có policy ghi hay WITH CHECK. sessions không được đọc trực tiếp. read_office, read_accounts, read_audit giữ logic, phụ thuộc me() mới. Bổ sung quyền đọc cột accounts.enabled. read_members cho phép đọc trong văn phòng hoạt động với chính mình hoặc chủ. workspace_log chỉ cho chủ văn phòng tương ứng. read_ledger yêu cầu finance.read cùng tenant. read_tasks yêu cầu finance.read, đúng tenant và đúng assignee với Member. Không có quyền chi tiết thì dùng hàm chiếu dữ liệu visible_tasks.
- me() kiểm tra digest, hạn, accounts.enabled, văn phòng và membership. Chỉ token đã khớp mới xác định phiên. pin_session khóa dòng phiên trong giao dịch web. Không tin biến role, office_id hay membership tùy chỉnh. Chuyển văn phòng làm mới trang. Không có cache chia sẻ danh tính do ứng dụng tạo.
- Các hàm definer dùng pg_catalog,studio,pg_temp theo thứ tự. EXECUTE cho app theo chức năng. Đã thu hồi PUBLIC của guard_pending_quotes. confirm_first_owner chỉ dành cho quản trị DB, không cấp app. Vẫn phải bảo vệ quyền chủ bảng và thông tin kết nối.
- [Kiểm thử](../../studio/tests/memberships.check.mjs) dùng kết nối thực studio_app, tạo dữ liệu qua API SQL và dùng admin riêng cho cấp tài khoản nền tảng và ca FK. Đã kiểm tra scope giả trong bản phục hồi bằng biến tùy chỉnh không ảnh hưởng me(). Không chứng minh mọi lịch xen kẽ, cache proxy hoặc mọi payload production.

Các phần dưới là kết quả lịch sử ở 014.

## Biên quyền đã xác minh trên cụm thử

- postgres sở hữu bảng, có SUPERUSER và BYPASSRLS. studio_app có LOGIN, không SUPERUSER, BYPASSRLS, CREATEROLE hoặc CREATEDB. Có USAGE studio, không CREATE trong studio hay public. Schema studio thu hồi quyền PUBLIC. Web kiểm tên tài khoản DATABASE_URL, không dùng ADMIN_DATABASE_URL trong tiến trình Next thử nghiệm. Kiểm tra tên không thay cho rà soát quyền thực tế khi triển khai.
- [Bảng và policy](DATABASE_AUDIT.md) liệt kê từng USING. Không view trong studio. Không có chính sách INSERT, UPDATE, DELETE. Không quyền ghi trực tiếp. read_accounts còn giới hạn bốn cột. sessions không đọc trực tiếp.
- 18 hàm SECURITY DEFINER chỉ cấp EXECUTE cho chủ và studio_app. Nhóm phiên authenticate, me, logout. Quản trị configure. Nghiệp vụ task_action, save_sheet, record_scan, record_tiki_check, save_plan, reject_product, edit_content, plan_post, save_metrics, switch_lead, log_contact, review_quote, post_ledger, assign_room. search_path cố định pg_catalog, studio. Hàm chạy quyền chủ nên kiểm tra me(), role, office_id và phiên bản bên trong là bắt buộc. Không dựa riêng vào RLS.
- Ba trigger BEFORE UPDATE OF stage dùng hàm invoker. guard_tiki_stock và guard_replacement thu hồi PUBLIC. guard_pending_quotes ở 012 giữ EXECUTE mặc định PUBLIC, schema không mở PUBLIC, hàm trả trigger, không phải API ghi thông thường. Đề xuất rà soát và thu hẹp trong migration được duyệt. Không sửa ACL ở đây.
- transaction dùng BEGIN, set_config cục bộ theo cookie, me(), COMMIT hoặc ROLLBACK rồi release. Không đặt tenant theo form. Không thấy cache chia sẻ kết quả readSpace. Không có chứng cứ về CDN hoặc pool production.

## Thử nghiệm với quyền thật trên dữ liệu giả lập

[isolation.check.mjs](../../studio/tests/isolation.check.mjs) tạo A, B, C và quản trị bằng CLI. Pool studio_app hai kết nối. Đọc từng tenant chỉ nhận một nhiệm vụ thuộc chính mình. Từ A ghi trực tiếp vào tasks của B bị từ chối cả ba phép, hàm thao tác với ID B/C bị từ chối. B không thấy sổ A. Cả hai kết nối không có me() hoặc nhiệm vụ khi tái sử dụng ngoài giao dịch sau commit và rollback. Viewer bị chặn ghi, đăng xuất không dùng lại được phiên.

[rls.check.mjs](../../studio/tests/rls.check.mjs) kiểm tra phiên, sửa chéo hồ sơ, phiên bản, duyệt, giao việc, khách và tài chính liên kết. [browser.mjs](../../studio/tests/browser.mjs) kiểm tra URL thiếu, trùng, lạ và ID khác văn phòng, hạ quyền, hết phiên, giới hạn 0, khóa văn phòng, logout. Không có REST API tenant của Studio. Không kiểm thử xâm nhập mạng, chưa kiểm tra từng tổ hợp payload ở cả 25 action, cache ngoài ứng dụng hoặc mọi liên kết JSONB.

## Đồng thời

Hai yêu cầu đồng thời cùng hạn mức 1 chỉ tạo được một nhiệm vụ. Hai lần tạm dừng, hai lần duyệt và hai lần ghi sổ cùng phiên bản đều chỉ chấp nhận một lần trong từng cặp. Khóa dòng văn phòng khi kiểm tra hạn mức và khóa nhiệm vụ cùng version giới hạn xung đột. Hai lần cấu hình quota cùng thành công và sinh hai sự kiện. Không có phiên bản cấu hình. Lần ghi cuối có thể thay giá trị trước. Đề xuất kiểm tra xung đột sau khi duyệt. Chưa kiểm thử tải hoặc mọi lịch xen kẽ.
