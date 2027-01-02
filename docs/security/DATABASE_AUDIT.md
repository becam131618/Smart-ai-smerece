# Kiểm kê PostgreSQL 01D.1

Đã đối chiếu [001–014](../../studio/db), catalog PostgreSQL 19.0 thử nghiệm và [chi tiết từng trường, migration](../DATABASE.md). Không suy ra quyền production. Không thấy view hoặc bộ seed riêng trong schema studio. owner.mjs cấp tài khoản quản trị mới. migrate.mjs dùng giao dịch, advisory lock và checksum. Không dùng lại quyền quản trị trong web.

## Quan hệ đang triển khai

```text
offices 1 ─── n accounts (owner không thuộc văn phòng) 1 ─── n sessions
   │               ├── actor → audit ← office_id
   │               └── actor, void_actor → ledger ← office_id
   └── 1:n tasks ── 1:n ledger ── parent → ledger
             └── JSONB nghiệp vụ, lịch sử, phê duyệt
public.studio_migrations độc lập
```

## Mục tiêu cần phê duyệt

```text
Supabase Auth → ánh xạ đã xác minh → accounts.id ổn định
                                      ├─ quyền nền tảng riêng
                                      └─ thành viên + quyền theo văn phòng → offices
offices → nhiệm vụ → hồ sơ từng phòng → kiểm duyệt → kết quả
        → sổ tài chính, hạn mức, nhật ký theo tác nhân
```

Mọi bảng dưới đây đều cần giữ. Khóa chính và UNIQUE có chỉ mục B-tree cùng tên tương ứng. FK không tự tạo chỉ mục. R là SELECT trực tiếp của studio_app. Trên **từng bảng** app không có INSERT, UPDATE hoặc DELETE trực tiếp. Không có policy ghi hoặc WITH CHECK. Cột ghi liệt kê thao tác gián tiếp theo hàm. RLS bật, không FORCE trên cả sáu bảng studio do postgres sở hữu. Các policy đều FOR SELECT, mặc định TO PUBLIC, vẫn cần GRANT.

|Bảng, mục đích|PK, FK và chủ thể|R và USING|Ghi gián tiếp, chỉ mục ngoài PK, rủi ro|
|---|---|---|---|
|offices, trạng thái và hạn mức|id, không FK, id là tenant, chưa có chủ văn phòng riêng|read_office, id = me.office_id hoặc owner|authenticate tạo, configure sửa, không xóa. Không có index khác. Hai cập nhật hợp lệ có thể ghi đè|
|accounts, thành viên và role|id, office_id → offices, tự sở hữu qua id|read_accounts, id = me.id hoặc owner, chỉ id/email/office_id/role|authenticate tạo manager, owner qua CLI quản trị. Không CRUD quyền trên web. UNIQUE email. Chỉ một văn phòng mỗi người|
|sessions, phiên|digest, account_id → accounts ON DELETE CASCADE, tenant qua account|Không GRANT đọc, không policy|authenticate tạo và dọn hết hạn theo tài khoản, logout/configure xóa. Không index account_id, cần theo dõi tích lũy|
|tasks, luồng và hồ sơ|id, office_id → offices, không FK người tạo|read_tasks, office_id = me.office_id|task_action tạo/sửa, hàm nghiệp vụ sửa, không xóa. Không index khác. JSONB và tác nhân cần đối soát riêng|
|audit, sự kiện văn phòng|id identity, actor → accounts, office_id → offices|read_audit, me.role = owner|Hàm nghiệp vụ thêm, không sửa/xóa từ app. Không index khác. Thiếu FK nhiệm vụ và bảo đảm cùng tenant ở cấp khóa|
|ledger, sổ thu chi|id, office_id → offices, task_id → tasks, actor/void_actor → accounts, parent → ledger|read_ledger, office_id = me.office_id|post_ledger tạo hoặc đánh dấu hủy. ledger_task(task_id,day), ledger_parent(parent). FK đơn không bảo đảm cùng tenant|
|public.studio_migrations, kiểm soát phiên bản|version, không FK, không tenant|Không cấp app, không RLS|Chỉ trình migration thêm checksum. Không index khác. Kiểm soát quyền admin|

Các trường cho phép NULL gồm offices.task_limit, accounts.office_id, tasks.discovery và ledger.due, parent, void_reason, void_actor, void_at. Các cột khác trong studio bắt buộc. CHECK kiểm soát tên, hạn mức, role đi với office_id, tiêu đề, bước, loại và số tiền. Không coi JSONB là FK. Không có constraint duy nhất cho tên văn phòng hoặc tiêu đề nhiệm vụ.

## Nhóm nghiệp vụ

- Quyền dựa trên accounts.role và hàm SQL. Thành viên hiện là accounts.office_id. Nhân viên AI là cấu hình phòng và giao việc trong tasks.history. Các bước dùng stage, paused, version, library_version. Phê duyệt nằm ở history, library và quotes.
- Thị trường, nguồn, sản phẩm dùng discovery, plans và dossier.market/source/analysis. Marketing, chiến dịch, nội dung, lịch và số liệu dùng dossier.strategy/campaign/content/calendar cùng library. Khách và bán hàng dùng dossier.customers/sales, contacts, quotes, other_leads. Website vẫn là dossier.website ở bước 2. Chưa tách quy trình.
- Dự toán ở dossier.finance và plans, số đã ghi ở ledger. Công cụ dùng cấu hình server. Chưa có bảng thuê bao, gói, quyền chi tiết, đơn bán thật hoặc công cụ riêng. Hạn mức nhiệm vụ ở offices.task_limit. Không tạo bảng theo tên chức năng.

## Toàn vẹn

Khôi phục xác nhận 10 FK hợp lệ, 14 migration. Mẫu có ba nhiệm vụ thuộc ba tenant, không phát hiện dòng ledger sai văn phòng nhiệm vụ/tác nhân hoặc số tiền không dương. Khóa chính và email duy nhất chặn trùng theo khóa. Không thể xác nhận người tạo từng nhiệm vụ từ FK hiện tại. Chưa kiểm kê trùng nội dung JSONB hoặc dữ liệu thật. Nếu phát hiện sai, cô lập bản sao, đối soát theo tenant, ID, lịch sử và tổng tiền rồi xin duyệt kế hoạch chỉnh sửa. Không tự xóa.
