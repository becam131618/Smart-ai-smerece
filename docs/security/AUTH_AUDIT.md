# Xác thực và bề mặt ứng dụng 01D.1

## Vòng đời

[actions.ts](../../studio/lib/actions.ts) dùng Zod kiểm tra email ≤254, mật khẩu 10–128 ký tự, tên 1–90 khi đăng ký. authenticate chuẩn hóa email bằng lower/trim, tạo office và manager trong giao dịch. Mật khẩu được xử lý SHA-256 trên UTF-8, chuyển sang hex trước bcrypt pgcrypto hệ số 12. CLI [owner.mjs](../../studio/db/owner.mjs) yêu cầu ít nhất 16 ký tự.

Mỗi lần thành công cấp token ngẫu nhiên 32 byte mới, lưu digest SHA-256 và hạn cố định 12 giờ. Không gia hạn tự động. Cookie studio_session HttpOnly, SameSite=Lax, Path=/, host-only, Max-Age 43200, Secure ngoại trừ Host localhost/127.0.0.1. Không suy ra TLS thật từ Host. Phải kiểm tra proxy, chuẩn hóa Host và HTTPS trước phát hành. Không truyền cookie trong URL. Không có session secret ký tĩnh riêng.

me() đọc lại phiên, role và trạng thái văn phòng trong giao dịch. logout xóa digest hiện tại và cookie. configure(false) xóa phiên thành viên. Hết hạn bị từ chối, authenticate dọn phiên cũ của chính tài khoản khi đăng nhập. Không có màn hình thu hồi tất cả phiên cá nhân, khóa riêng tài khoản, đổi/khôi phục mật khẩu hoặc xác minh email. Hạ role có hiệu lực khi đọc lại, không mặc nhiên xóa cookie.

**Đã sửa tại Server Action sign.** Đăng nhập đúng thông tin nhưng văn phòng khóa để lại một dòng sessions dù me() trả 0 dòng và web không cấp cookie. Đã gọi logout trong cùng giao dịch trước trả lỗi. Không quan sát truy cập trái quyền. Giới hạn còn lại nằm ở hàm authenticate khi được gọi trực tiếp ngoài web. Sửa hàm cần duyệt SQL. Khi cần rollback, hoàn nguyên riêng thay đổi sign qua commit mới và đánh giá lại phiên trước khi mở dịch vụ.

**Rủi ro còn lại.** Token mới giảm fixation. Token bị sao chép vẫn có thể dùng đến khi hết hạn/thu hồi. Không có ràng buộc thiết bị. SameSite và kiểm tra Origin của Next cho Server Actions cần xác minh trên proxy thật. Lỗi thông tin đăng nhập dùng phản hồi chung, chưa loại trừ phân biệt qua thời gian xử lý hoặc đăng ký trùng. Chưa thấy giới hạn tần suất đăng nhập ở mã Studio. Ưu tiên kiểm soát tần suất, xác minh email và vòng đời thu hồi ở bước được duyệt. Không thực hiện dò mật khẩu hay thử xâm nhập.

## Danh mục 25 Server Actions

Không có app/api hoặc route.ts trong Studio. Trang / chuyển hướng, /storefront công khai, /office và /owner qua readSpace(false/true). transaction trong lib/db.ts đọc cookie phía máy chủ. components/ledger.tsx và office-finance.tsx truy vấn ledger qua transaction và RLS. Dưới đây là kiểm tra tĩnh các nhóm cùng ranh giới quyền. Mọi thao tác nghiệp vụ còn phụ thuộc me(), RLS hoặc kiểm tra tenant trong hàm. Không coi mỗi dòng là một kiểm thử HTTP độc lập.

|Tệp studio/lib|Action|Quyền, đầu vào và đích|
|---|---|---|
|actions.ts|sign, logout|Công khai theo phiên, authenticate, me, logout, redirect không kèm token|
|actions.ts|configure|owner, ID văn phòng đích, trạng thái, hạn mức → configure|
|actions.ts|task, saveSheet, rejectProduct|manager, ID, bước, phiên bản, ghi chú hoặc phiếu → task_action, save_sheet, reject_product|
|actions.ts|editContent, planPost, saveMetrics|manager, phiên bản nhiệm vụ và thư viện, nội dung/lịch/chỉ số → edit_content, plan_post, save_metrics|
|actions.ts|switchLead, recordContact, reviewQuote|manager, chỉ số hồ sơ, liên hệ, quyết định → switch_lead, log_contact, review_quote|
|actions.ts|postLedger|manager, xác nhận, ngày, tiền, bản ghi liên kết → post_ledger|
|director-actions.ts|assignRoom, approveDayPlan, suggestAssignment|manager, nhiệm vụ, phiên bản, phòng và kế hoạch → assign_room hoặc gợi ý cục bộ|
|hunt.ts|scan, nominate, importSource|manager, từ khóa hoặc nguồn, kiểm tra lại khi ghi → record_scan, save_sheet, task_action|
|hunt.ts|draft, analyzeProduct|manager, đọc hồ sơ theo ID/phiên bản trước khi gọi mô hình|
|hunt.ts|checkTiki, savePlan|manager, SKU, phiên bản, trạng thái và kịch bản → record_tiki_check, save_plan|
|tool-actions.ts|probeLocalAI, probeMarkets|manager, kiểm tra tích hợp cấu hình sẵn|

Kiểm tra chung từng nhóm gồm tham số SQL tách giá trị, trường được chọn từ form hoặc schema, vai trò lấy từ me(), kết quả trả dưới dạng trạng thái, redirect hoặc dữ liệu có cấu trúc. RLS bảo vệ ID khi đọc. Quyền ghi phụ thuộc điều kiện trong SECURITY DEFINER. Không có schema kiểm tra đầu ra thống nhất cho mọi hàm. Một số parse ngoài catch có thể rơi vào trang lỗi. Không thấy cấu hình riêng về bodySizeLimit hay rate limit từng action. Phiếu giới hạn 24.000 byte, discovery 75.000 byte trong SQL. React kết xuất văn bản, đoạn HTML nội tuyến layout là script theme cố định. Chưa chứng nhận toàn bộ đường lỗi, log, cache proxy, CSRF, XSS, SSRF, SQL injection, mass assignment hoặc IDOR trên production.

## Tích hợp và API legacy

Studio gọi tìm kiếm công khai Shopee /search, Lazada /catalog/, Tiki /api/v2/products và kiểm tra chi tiết sản phẩm, gateway 127.0.0.1:4318/api/shopee/offers theo STUDIO_SHOPEE_OFFICE, Ollama loopback 11434 /api/show và /api/generate. Xem [giới hạn URL và phản hồi](../reports/01C.1.md). Không xác minh mạng thật.

server/api.mjs của Vite nhận POST JSON /api/rewrite, /api/team, /api/shopee/offers (32.000 byte), /api/sync (16.100.000 byte, cần chế độ phone). Kiểm tra Origin/Host cục bộ hoặc mã ghép nối Bearer ở chế độ phone, kiểm tra đầu vào theo thao tác. server/gateway.mjs có OPTIONS và POST /api/shopee/offers, kiểm tra Origin và Bearer riêng. Không thừa hưởng RBAC Studio. Không coi đồng bộ legacy là cơ chế đồng bộ Studio. Chưa kiểm chứng hạn mức proxy và quyền vận hành bên ngoài.

## Biến và bí mật

|Nhóm|Tên và mục đích|
|---|---|
|Công khai|Lựa chọn studioTheme. Không tìm thấy khóa đặc quyền cần NEXT_PUBLIC_*|
|Cấu hình server|APP_ORIGIN, STUDIO_SHOPEE_OFFICE, OLLAMA_MODEL, SHOPEE_APP_ID|
|Bí mật nghiệp vụ|DATABASE_URL cho studio_app, PAIR_TOKEN, SHOPEE_APP_SECRET, cookie phiên|
|Quản trị|ADMIN_DATABASE_URL, STUDIO_OWNER_PASSWORD, địa chỉ quản trị STUDIO_OWNER_EMAIL cần bảo vệ|

Không có cấu hình Supabase hoạt động. CI tạo thông tin đăng nhập tạm cho cụm thử, loại ADMIN_DATABASE_URL khi chạy web. Không đọc giá trị secret trên GitHub hoặc production. Không đưa bí mật vào tài liệu, log, frontend hay kho Git.
