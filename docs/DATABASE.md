# Dữ liệu AI Business Studio

## 021 · Suy luận và kế hoạch rút gọn

Thêm studio.planning_runs, RLS, khóa ngoại tới mục tiêu, phiếu và membership. Chỉ người tạo đủ quyền trong văn phòng hiện tại đọc lượt của mình. Ghi qua studio.planning. Ràng buộc độ dài 1–8 và vị trí hợp lệ thay ràng buộc đúng tám bước. advance_objective kiểm tra bước cuối động và quyền duyệt bản AI. Giữ ID bước được chọn, lưu danh sách gốc trong journal. Xem [khôi phục không mất dữ liệu](reports/02B.md).

## 020 · Mục tiêu và điều phối

tasks.directed mặc định false. objectives dùng khóa ghép tham chiếu cùng văn phòng với tasks và office_memberships. Chỉ đọc theo RLS. Ghi qua create_objective và advance_objective. Trigger protect_objective ngăn đường cập nhật phiếu cũ. Không sửa các migration 001–019. Xem [dữ liệu, phiên bản, hạn mức và phục hồi](reports/02A.md).

## 01D.4 · Cập nhật thử nghiệm

017 thêm sessions.public_id, signed_in, seen, index, link_events có RLS và trigger log_link. my_sessions và end_sessions lấy tài khoản từ me(). auth_gate giới hạn truy cập. Không thay 001–016. Phiên tạo từ trước có thể chưa biết giờ đăng nhập.

## 016 · Thử nghiệm riêng

Thêm auth_links, auth_limits có RLS và sessions.subject nullable. Không cấp quyền trực tiếp cho studio_app trên hai bảng mới. exchange_identity bị thu hồi EXECUTE của PUBLIC và studio_app. Script riêng mới cấp quyền cho studio_bridge. [Mô hình](security/AUTH_IDENTITY_MAPPING.md).

## Hiện trạng 01D.2 · 015 trên PostgreSQL thử nghiệm

Các mục 001–014 dưới đây là mốc trước chuyển đổi. [015](../studio/db/015.sql) thêm office_memberships và các cột accounts.enabled, offices.revision, sessions.active_office, tasks.assignee. Thêm UNIQUE và FK ghép cho phiên, giao việc, ledger và quan hệ parent. Sổ, nhiệm vụ, audit và quan hệ gốc giữ ID. Trigger validate_actor kiểm tra tác nhân audit, preserve_budget giữ ngân sách khi người sửa không có quyền ghi tài chính. JSONB kiểm tra kiểu ngoài, cấu trúc discovery.items và đối chiếu actor trong lịch sử cũ. Chưa có ràng buộc tổng quát cho mọi ID lồng nhau.

Xem [sơ đồ và vòng đời](security/MEMBERSHIP_MODEL.md), [quyền thực tế](security/PERMISSION_MODEL.md), [kế hoạch chuyển đổi](security/DATA_MIGRATION_PLAN.md) và [khôi phục](security/MIGRATION_ROLLBACK.md). Không chạy trên production.

## Phạm vi kiểm chứng

Đọc tĩnh toàn bộ [studio/db](../studio/db) tại `2f34b47`, gồm 001–014, `migrate.mjs`, `owner.mjs` và đối chiếu [lớp truy cập](../studio/lib/db.ts). Mô hình dưới đây là kết quả theo mã sau 014. Chưa kiểm tra cấu hình, quyền thực cấp hoặc phiên bản trên máy chủ chạy thật. 00C không kết nối hay thay đổi CSDL.

## Bảng và quan hệ hiện tại

PostgreSQL dùng schema `studio` và pgcrypto. Các cột id UUID của bảng nghiệp vụ được tạo bằng `gen_random_uuid()`, mốc thời gian tạo dùng `timestamptz`. Các quan hệ sau thuộc cùng schema trừ khi ghi khác.

| Bảng | Khóa, trường và ràng buộc |
|---|---|
| `offices` | PK `id`, `name` dài 1–90 sau trim, `enabled` mặc định true, `task_limit` nguyên 0–100000 hoặc NULL nếu chưa đặt, `created_at` |
| `accounts` | PK `id`, `email` duy nhất, `password_hash`, FK `office_id → offices.id`, `role` mặc định manager. Chỉ owner có office_id NULL và ngược lại |
| `sessions` | PK `digest` kiểu bytea, FK `account_id → accounts.id` xóa theo tài khoản, `expires` mặc định sau 12 giờ |
| `tasks` | PK `id`, FK `office_id → offices.id`, `title` 1–500 ký tự sau trim, `stage` nguyên 0–4, `paused`, `version`, `created_at`, các trường hồ sơ bên dưới |
| `audit` | PK `id` bigint identity, FK `actor → accounts.id` và `office_id → offices.id`, `event`, `created_at`. Sự kiện cấp văn phòng, không có FK task_id |
| `ledger` | PK `id`, FK `task_id → tasks.id`, `office_id → offices.id`, `actor → accounts.id`, `created_at`, `kind`, `amount` bigint 1–999999999999 đồng, `day`, `due` tùy loại, FK `parent → ledger.id`, `note`, `void_reason`, FK `void_actor → accounts.id` và `void_at` khi hủy |
| `public.studio_migrations` | Bảng kỹ thuật ngoài schema studio, PK `version` nguyên và `checksum` text. Trình chạy dùng giao dịch và khóa tư vấn, đối chiếu SHA-256 của từng SQL trước khi áp dụng bản còn thiếu |

Một văn phòng có nhiều tài khoản thành viên, nhiệm vụ, sự kiện và bút toán. Hiện không có bảng thành viên nhiều-nhiều. Một tài khoản có nhiều phiên. Một nhiệm vụ có nhiều bút toán. `post_ledger` kiểm tra cùng văn phòng và nhiệm vụ khi tham chiếu bản ghi khác. FK riêng lẻ không tự bảo đảm điều kiện ghép này. Chỉ mục sổ gồm `(task_id, day)` và `(parent)`.

## Hồ sơ và vòng đời nhiệm vụ

`stage` bắt đầu ở 0, `paused` mặc định false. `version` và `library_version` khởi điểm 0. Các cột JSONB sau thuộc `tasks`. Ngoại trừ `discovery` có thể NULL, các cột JSONB không NULL.

| Trường | Nội dung và liên kết |
|---|---|
| `history`, mảng | Sự kiện tạo, duyệt, tạm dừng, tiếp tục, lưu phiếu, tìm kiếm, kiểm tra Tiki, phương án, từ chối sản phẩm đề xuất và giao việc. Không thay thế audit |
| `dossier`, đối tượng | Phiếu theo phòng. Bước 0 `market/source`, 1 `analysis`, 2 `strategy/campaign/content/calendar/finance/website`, 3 `customers/sales`. Bước 4 hoàn thành |
| `discovery` | Báo cáo tìm kiếm mới nhất, `items` tối đa 10 ứng viên. Sản phẩm được chọn nằm ở `dossier.source`, phân tích ở `dossier.analysis` |
| `plans`, đối tượng | Kịch bản lợi nhuận theo khóa `sàn:SKU`, gồm bán trực tiếp hoặc Affiliate, giá, vốn, tỷ lệ, chi phí, quảng cáo và số đơn |
| `library`, mảng | Bản chụp chiến dịch, ngày sản xuất, số phiên bản, bản thảo, tác giả, trạng thái duyệt, người duyệt, lịch `publication` và số liệu `metrics` nếu có |
| `other_leads`, mảng | Hồ sơ khách chưa mở. Cặp `customers/sales` đang mở nằm trong dossier. Đổi khách mang theo cả liên hệ và đơn dự kiến |
| `contacts`, mảng | Lịch sử tư vấn của khách đang mở, gồm người ghi, thời điểm, kết quả, chi tiết và ngày hẹn |
| `quotes`, mảng | Đơn dự kiến của khách đang mở, lưu bí danh, sản phẩm, đầu vào tính toán, tác giả và quyết định duyệt |

Không có bảng riêng cho sản phẩm, chiến dịch, khách hàng hoặc đơn bán thật trong 001–014. `dossier.finance` và `plans` phục vụ dự báo. Duyệt `quotes` hoặc lưu số liệu marketing không tự ghi thu vào `ledger`.

## Diễn tiến theo migration

| SQL | Hành vi theo mã |
|---|---|
| 001 | Tạo năm bảng đầu, đăng nhập, quyền, hạn mức, `task_action`. Tạo nhiệm vụ đếm mọi dòng cùng văn phòng có stage < 4, kể cả tạm dừng. Duyệt tăng một bước khi có ghi chú và đang chạy. Không có hành động hủy toàn nhiệm vụ ở đây |
| 002 | `save_sheet` thay phiếu đúng phòng và bước, giá trị chuỗi, tối đa 24.000 byte, ghi lịch sử |
| 003 | `record_scan` ghi discovery ở bước 0, giới hạn 75.000 byte |
| 004 | `record_tiki_check` ghi available/sold/unknown. Trigger `guard_tiki_stock` chặn 0 → 1 nếu kết quả xác định gần nhất là sold. Unknown không gỡ chặn |
| 005 | `save_plan` gắn phương án với mã có trong báo cáo nguồn ở bước 0 |
| 006 | `reject_product` đưa 1 → 0, lưu lý do và bản chụp source/analysis rồi gỡ hai phiếu khỏi dossier. `guard_replacement` ngăn trình lại mã hoặc liên kết đã loại và kiểm tra liên kết thay thế |
| 007 | `edit_content` lưu pending theo chiến dịch và ngày sản xuất từ ngày bắt đầu đến trước ngày kết thúc. Bản chờ có thể approved hoặc revise. Lưu tiêu đề, nội dung, kịch bản, lời kêu gọi |
| 008 | `plan_post` chỉ lên lịch bản approved. Lịch trong khoảng chiến dịch, không trước sản xuất. Từ scheduled chuyển done hoặc cancelled. Có thể xếp lại lịch đã hủy. Done là trạng thái ghi nhận |
| 009 | `save_metrics` cho bản approved và done, lưu views, clicks, orders, ads, other, revenue, adRevenue dạng chuỗi số. Doanh thu quảng cáo không vượt tổng doanh thu |
| 010 | `switch_lead` hoán đổi hồ sơ theo chỉ số trong other_leads, dùng -1 để chuyển sang hồ sơ trống khi có hồ sơ hiện tại |
| 011 | Mở rộng chuyển hồ sơ kèm contacts. `log_contact` kiểm tra trạng thái và hẹn theo giờ Việt Nam, xóa hẹn và chặn ghi tiếp khi ngừng liên hệ |
| 012 | Phiên bản cuối `switch_lead` mang theo cả quotes. `review_quote` trình pending từ khách đang mở, duyệt approved hoặc trả returned có lý do. Không duyệt nếu thay bí danh hoặc ngừng liên hệ. `guard_pending_quotes` chặn 3 → 4 khi còn đơn mới nhất đang chờ ở bất kỳ hồ sơ nào |
| 013 | Thêm ledger và `post_ledger` cho bước 2–4 không tạm dừng. Thu income, chi expense, phải thu receivable, phải trả payable, thanh toán payment. Công nợ cần hạn, thanh toán không vượt dư nợ. Void đánh dấu hủy có lý do, người và thời điểm, chặn hủy gốc khi còn thanh toán hiệu lực |
| 014 | `assign_room` ghi sự kiện assign theo phòng và bước trong history, kèm người giao, nội dung, hạn từ hôm nay theo giờ Việt Nam và cờ ưu tiên. Không tạo bảng giao việc |

Các thao tác ghi nghiệp vụ kiểm tra văn phòng, vai trò và phiên bản theo từng hàm. Ghi nhiệm vụ thông thường tăng `version`. Các thao tác 007–009 khóa dòng, kiểm tra cả hai phiên bản và chỉ tăng `library_version`. Khi kết chuyển phải bảo toàn cả hai. Dấu vết nộp phiếu được suy ra từ lần save đầu sau giao trong vòng duyệt.

## Phiên, vai trò và RLS

`authenticate` chuẩn hóa email, băm SHA-256 mật khẩu trước khi dùng pgcrypto bcrypt hệ số 12. Đăng ký tạo văn phòng và manager. Chủ sở hữu được cấp bằng công cụ quản trị `owner.mjs`. Phiên dùng token ngẫu nhiên 32 byte, DB lưu digest SHA-256. Server lấy cookie `studio_session`, đặt `studio.token` cục bộ trong giao dịch. `me()` kiểm tra digest, hạn và văn phòng đang mở hoặc vai trò owner. `logout` thu hồi phiên đó. `configure` dành cho owner, thay hạn mức và trạng thái, khóa văn phòng sẽ xóa phiên của thành viên.

`studio_app` được tạo với NOSUPERUSER và NOBYPASSRLS. Sáu bảng studio đều bật RLS. Quyền đọc trực tiếp của role ứng dụng theo policy:

| Policy | Phạm vi SELECT |
|---|---|
| `read_office` | Văn phòng của mình hoặc mọi văn phòng với owner |
| `read_accounts` | Chính mình hoặc mọi tài khoản với owner, chỉ cột id, email, office_id, role |
| `read_tasks`, `read_ledger` | Cùng office_id với me(). Owner không có office_id, không được mặc nhiên đọc dữ liệu nghiệp vụ |
| `read_audit` | Chỉ owner |
| sessions | Không cấp SELECT trực tiếp, không có policy đọc cho studio_app |

Không có quyền ghi bảng trực tiếp cho studio_app theo các migration này. Các hàm ghi dùng SECURITY DEFINER với search_path cố định, tự kiểm tra danh tính, quyền và phạm vi. Manager ghi nghiệp vụ, viewer chỉ đọc trong phạm vi được cấp. Không suy rộng RLS của role ứng dụng sang tài khoản quản trị hoặc chủ bảng. Kiểm thử cả hàm và API phía máy chủ.

## Mục tiêu và chuyển đổi cần phê duyệt riêng

- Giữ PostgreSQL, RLS, RBAC và liên kết tài khoản–văn phòng. Chuyển danh tính sang Supabase Auth cần ánh xạ UID với accounts.id, xử lý phiên và kiểm tra lại từng policy. Không giả định có thể nhập trực tiếp hash hiện tại.
- Đáp ứng hai quy trình độc lập, trạng thái hủy, truy vết giao việc, quyền gửi liên kết, đơn thật, hoa hồng, chi phí công cụ và gói thuê. Dữ liệu hiện tại chưa thể hiện đầy đủ các quan hệ này. Chưa chốt DDL hay tên bảng mới.
- Trước chuyển đổi, kiểm kê phiên bản, checksum, vai trò, quyền, số dòng từng văn phòng, quan hệ JSONB và tổng tiền theo loại. Sao lưu PostgreSQL nhất quán bằng pg_dump định dạng tùy chỉnh, lưu riêng vai trò, quyền và cấu hình cần phục hồi trong kho bảo mật. Không đưa bản sao hoặc bí mật vào Git.
- Phục hồi bằng pg_restore vào cụm cô lập tương thích có pgcrypto. Kiểm tra bản cũ, ánh xạ định danh, khóa ngoại, lịch sử, hai bộ đếm phiên bản và tổng sổ. Dùng migration mới sau phê duyệt, không sửa SQL đã áp dụng. Thử đăng nhập, thu hồi phiên, truy cập chéo, lỗi giữa chừng và chạy lại trên bản sao.
- Trước chuyển thật, chốt thời điểm sao lưu, kiểm soát ghi đồng thời và kế hoạch đối soát thay đổi phát sinh. Nếu mất liên kết, sai số tiền hoặc sai quyền, dừng ghi, phục hồi bản tương thích vào cụm riêng, đối soát phần phát sinh, chuyển lại ứng dụng và xác thực cũ sau kiểm tra. Giữ bản gốc cho tới nghiệm thu. Chưa thực hiện các bước này trong 00C.

## Bổ sung 01D.1 trên nền 255f199

Đã kiểm tra PostgreSQL 19.0 cô lập với 001–014. [Catalog, khóa, index và sơ đồ](security/DATABASE_AUDIT.md), [quyền và RLS](security/TENANT_ISOLATION.md), [khôi phục thử](security/BACKUP_RESTORE.md). Server Action sign thu hồi phiên vừa tạo nếu me() không cấp quyền. Không thay đổi hàm, bảng hay grant. [Ánh xạ Supabase](security/AUTH_MIGRATION_PLAN.md) là đề xuất chưa triển khai. Chưa kiểm chứng production.

### 018 · Đọc tài chính theo quyền

Migration 018 giữ dữ liệu gốc. Hàm visible_tasks lọc các khóa tài chính đã định danh trong đối tượng và mảng qua public_fields khi thiếu finance.read, trả null từ độ sâu 24. Quyền finance.summary riêng lẻ không mở chi tiết. read_audit giới hạn Platform Owner vào mẫu sự kiện cấu hình hạn mức, trạng thái tài khoản và xác nhận chủ văn phòng. workspace_log vẫn giới hạn chủ văn phòng theo tenant. Nội dung tự do không có nhãn tài chính cần chính sách nhập liệu riêng.

### 019 · Hồ sơ giao cho tài khoản thiếu finance.read

Trên 018, bộ lọc theo tên chưa nhận biết trường mới internalMargin trong nguồn hàng. 019 chỉ thay hàm đọc, không ghi lại bản ghi. shared_sheets chọn trường chuỗi theo từng phiếu định nghĩa trong rooms.ts và hunt.ts. public_fields duyệt khóa đã phân loại trong mảng và đối tượng của lịch sử, khách, thư viện, liên hệ và nguồn. visible_tasks sử dụng cả hai. Trường lạ bị loại khỏi kết quả hạn chế, người có quyền đọc vẫn xem bản gốc. Giá niêm yết sản phẩm vẫn là dữ liệu nghiệp vụ dùng chung. Khi thêm trường phải xét quyền trước khi đưa vào danh sách. Không phân tích bí mật người dùng gõ trong trường văn bản được phép.

## 022 · Làm rõ và bàn giao

Thay thân hàm planning và advance_objective trong transaction có checksum. Không tạo bảng hoặc đổi FK, RLS, grant. Nhánh clarify chỉ đối với người tạo còn quyền, đúng tenant, phiên bản hiện hành, state plan, plan_version 1. Cập nhật request và version của mục tiêu, tăng version task, giữ yêu cầu trước trong journal, vô hiệu lượt đang chạy và đề xuất cũ, ghi audit. Không hoàn lượt khi chỉnh sửa. Lỗi suy luận lưu bộ đếm có sẵn từ provider. Gói [v1](ai/TASK_HANDOFF.md) gắn vào kết quả mới, giữ nguyên bản cũ. Rollback chức năng bằng cách tắt OLLAMA_MODEL, thu hồi EXECUTE planning trong bảo trì và giữ DB nâng cấp. Khi cần khôi phục phải dùng cụm riêng, đối chiếu dữ liệu và vô hiệu phiên theo release gate.

### 023 · Lịch sử thực thi

studio.execution_runs tách hồ sơ và kết quả khỏi planning_runs và JSONB nhiệm vụ. FK liên kết mục tiêu, văn phòng, membership và lượt trước. Chỉ mục duy nhất giữ chỗ khi đang chạy và chống trùng phiên bản. RLS theo mục tiêu, tools.use và finance.read nếu kinh doanh. studio_app chỉ SELECT theo policy, ghi qua execute_step. Trigger execution_transition theo dõi phiên bản mục tiêu và thay đổi membership. Các hàm đặc quyền có search_path cố định, không cấp PUBLIC. Lịch sử duyệt vẫn ở journal của mục tiêu. Xem kịch bản rollback trong [báo cáo](reports/02C.2.md).

## Migration 024 · Điều phối

auto_queue gắn một dòng với mục tiêu, FK theo văn phòng và thành viên, chỉ mục theo hạn và lần nhận. worker_pulse giữ hai vị trí. Hai bảng bật RLS. execution_runs.worker_id có thể null cho lượt thủ công. studio_app xem cột trạng thái theo quyền, gọi set_auto và worker_health. studio_worker chỉ nhận RPC work cho hàng đợi, không có quyền SELECT trực tiếp. auto_move nội bộ dùng chuyển trạng thái của 020–022, giới hạn thao tác. Trigger chặn chạy chồng, vô hiệu ủy quyền và kiểm soát dung lượng. Migration cần quyền tạo role và đọc pg_control_system trong hàm đặc quyền. Xem [phục hồi](ai/WORKER_RUNTIME.md).

## 025 · Xác nhận môi trường sau phục hồi

Migration mới không sửa 001–024. dispatch_gate chứa duy nhất mốc xác nhận hệ thống, không chứa dữ liệu văn phòng, bật RLS và không cho app hoặc worker quyền ghi. runtime_epoch kết hợp cụm, OID, thời điểm khởi động PostgreSQL và định danh tệp bảng. sessions.issued_epoch mặc định theo máy chủ, không điền ngược phiên cũ. me và session_matches kiểm tra mốc. Việc nâng cấp hoặc khởi động lại database yêu cầu đăng nhập lại. Quyền xác nhận thuộc quản trị database có thẩm quyền. Không giao tài khoản này cho worker.

Trước khi xác nhận, work không cấp lượt hoặc ghi kết quả và set_auto không cho bật. Khi xác nhận, dừng ủy quyền trước đó, vô hiệu lease, hủy lượt nền dang dở, giữ lịch sử và audit. Mục tiêu cần được bật lại riêng. Không thay đổi quyền tài chính. [Quy trình mở khóa và rollback](ai/WORKER_RUNTIME.md).

## 026 · Lịch sử giá có phạm vi văn phòng

market_batches giữ lượt, market_profiles giữ định danh theo văn phòng, market_observations giữ phiên bản. execution_runs.observation là FK ghép nullable cho hồ sơ đã chọn. Không sửa dữ liệu lịch sử. RLS yêu cầu quản lý đúng văn phòng, tools.use và finance.read. Chỉ được ghi qua begin_market, finish_market, submit_market. Khóa văn phòng khi ghi, ràng buộc người và thời gian ticket, không khóa qua mạng. Hai trigger chặn dùng tham chiếu đơn lẻ như hồ sơ đủ để chạy draft. Xem [schema](market/PRODUCT_SCHEMA.md).

Rollback chức năng bằng ngừng tiếp nhận, thu hồi EXECUTE ba hàm ghi nói trên từ studio_app và tắt đường UI mới sau khi xử lý lượt chờ duyệt. Giữ bảng, phiên bản, khóa ngoại, trigger và audit. Không phục hồi bản cũ đè dữ liệu mới. Kiểm tra [quy trình sau restore](ai/WORKER_RUNTIME.md). verify-worker.sh thử nâng cấp từ đúng SHA 025, xung đột DDL, chạy lại và rollback vận hành, verify-backup.sh đối chiếu hồ sơ và quan sát sau phục hồi.

### Migration 027

studio.submit_research(uuid,uuid,int,jsonb,text,uuid) dùng market_actor và khóa sẵn có, kiểm tra scope, loại kế hoạch, phiên bản, lịch UTC, dạng gói và liên kết giá tùy chọn. Server Action kiểm tra từng giá trị bằng Zod. execution_runs chứa bản nhập research không chỉnh sửa và tóm tắt, actor, thời điểm, phiên bản và trạng thái. Dùng FK observation + office_id có sẵn, không nhân bản dữ liệu giá. guard_market_parent giữ chặn cũ, thêm giới hạn cho báo cáo. RLS execution_read giữ nguyên. Không thêm bảng, quyền worker hay quyền tài chính.

Rollback chức năng bằng dừng ghi báo cáo, thu hồi EXECUTE trên hàm mới từ studio_app, giữ migration, trigger, dữ liệu và phiên bản. Kiểm tra trên restored bằng scripts/verify-backup.sh. Không thay dữ liệu mới bằng snapshot. Khi khôi phục vận hành phải tuân thủ rào chắn phiên và worker đã khóa.

### 028 · Tự tìm và quyết định về ứng viên

market_watch giữ lựa chọn bật/tắt theo văn phòng, người ủy quyền, epoch máy chủ, thời điểm cập nhật và tối đa 90 mã bằng chứng. market_picks giữ trạng thái lưu, bỏ qua hoặc đã chọn theo cặp văn phòng và khóa bằng chứng. Khóa là mã quan sát hoặc mã lượt kèm chỉ số dòng, không gộp sản phẩm theo tên. Khóa ngoại người dùng trỏ membership, mục tiêu đã chọn trỏ cả objectives và cặp nhiệm vụ/văn phòng. Không sửa giá, chứng cứ, lịch sử hay bút toán cũ.

Hai bảng có RLS theo market_access. Chỉ ghi qua market_choice với market_actor và kiểm tra cùng văn phòng. Hàm refresh_market chỉ trả boolean cho worker có heartbeat, kiểm tra dispatch_ready, epoch và quyền người bật. Đổi quyền, khóa văn phòng hoặc tài khoản ngắt ủy quyền. Sau đổi epoch phải xác nhận môi trường và tắt/bật lại thủ công. Khôi phục không tự chạy lại. Rollback chức năng bằng tắt STUDIO_LOCAL_SCOUT, dừng worker, tắt công tắc và quay về mã cũ sau khi kiểm tra tương thích. Không hạ schema, xóa lịch sử hoặc ghi đè dữ liệu mới. Sao lưu, phục hồi trong cụm riêng bằng scripts/verify-backup.sh.
