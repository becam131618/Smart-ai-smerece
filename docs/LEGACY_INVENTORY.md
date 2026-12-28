# Kiểm kê chức năng tại 2f34b47

Kiểm kê theo nhóm chức năng và điểm vào, đường dẫn tính từ gốc repository. Mỗi hàng nêu hướng xử lý để đánh giá ở giai đoạn PRD tương ứng. Đây là đối chiếu tĩnh, không cấp quyền xóa, nhập dữ liệu hay thay thế mã.

## Smart AI Commerce · Vite

| Đường dẫn và chức năng | Phụ thuộc và dữ liệu | Giai đoạn | Phân loại | Hướng dùng lại, phần cần sửa hoặc chưa xác minh |
|---|---|---|---|---|
| `src/main.tsx`, `src/style.css`, `public/manifest.webmanifest`, `public/brand.svg` · ứng dụng và tài nguyên | Vite, React, thiết lập trình duyệt | 01 | Giữ nguyên | Bảo toàn điểm vào và tài nguyên. Chưa chạy lại bản Vite trên thiết bị |
| `src/services.ts`, `src/model.ts`, `src/seed.ts` · lưu và kiểm tra dữ liệu | idb-keyval, IndexedDB `smart-v1`, schema, dữ liệu mẫu | 01 | Tái sử dụng | Dùng quy tắc kiểm tra và phát hiện xung đột. Chưa có căn cứ coi dữ liệu máy là dữ liệu Studio |
| `src/backup.ts`, `src/secureBackup.ts`, `src/DeviceSync.tsx` · sao lưu và trao đổi | Mô hình Data, tệp người dùng | 01 | Chưa đủ thông tin đánh giá | Cần mẫu được phép, kiểm tra phiên bản, giải mã, trùng bản ghi và ánh xạ văn phòng trước khi nhập |
| `server/local.mjs`, `server/api.mjs`, `server/vault.mjs` · dịch vụ cục bộ | Vite preview, Node, tệp riêng, cấu hình AI | 01–02 | Giữ nguyên | Giữ bên legacy. Chưa xác minh an toàn khi dùng nhiều văn phòng, không sao chép bí mật |
| `src/Director.tsx`, `src/TeamBoard.tsx`, `src/handoff.ts`, `src/DayPlan.tsx` · điều phối | Nhiệm vụ, nhóm, bàn giao và kế hoạch ngày | 02 | Tái sử dụng | Đối chiếu quy tắc phân công với phiên bản nhiệm vụ Studio. Chưa kiểm chứng ánh xạ vai trò |
| `src/MarketHub.tsx`, `src/Hunt.tsx`, `src/publicResearch.ts`, `src/PriceTimeline.tsx` · nghiên cứu | Nguồn công khai, quan sát giá, sản phẩm | 03 | Tái sử dụng | Giữ dấu thời gian và bằng chứng. Cần kiểm tra độ mới và mã trùng nguồn |
| `src/ShopeeGateway.tsx`, `server/gateway.mjs`, `server/shopee.mjs` · Affiliate | Gateway, khóa phía máy chủ, truy vấn ưu đãi | 03 | Chưa đủ thông tin đánh giá | Cần kiểm tra quyền API và khả năng cách ly tài khoản trước khi dùng lại |
| `src/Campaign.tsx`, `src/campaignBudget.ts`, `src/AdImport.tsx` · marketing | Chiến dịch, tệp quảng cáo và chi phí | 04, 09 | Tái sử dụng | Đối chiếu đơn vị, khóa chiến dịch và nhập trùng |
| `src/Studio.tsx`, `src/contentPack.ts`, `src/DraftApproval.tsx` · sản xuất và duyệt | Bản nháp, sản phẩm, gói nội dung | 05 | Tái sử dụng | Đối chiếu phiên bản và tác giả trước khi chuyển |
| `src/Planner.tsx`, `src/schedule.ts`, `src/distribution.ts` · lịch | Lịch, trạng thái mô phỏng, nội dung | 06 | Cần nâng cấp | Giữ mô phỏng riêng. Chưa xác minh gửi kênh thực hoặc chống đăng trùng |
| `src/Sales.tsx`, `src/consulting.ts`, `src/OrderImport.tsx` · tư vấn và nhập đơn | Khách hàng, sản phẩm, tệp đơn | 07 | Cần nâng cấp | Kiểm tra đồng ý liên hệ, khóa đơn và đối soát trước khi chuyển |
| `src/FinanceView.tsx`, `src/finance.ts`, `src/settlement.ts` · tài chính | Đơn, hoa hồng và đối soát | 09 | Tái sử dụng | So sánh cách tính với ledger. Chưa chứng minh tương đương số dư |

## AI Business Studio · Next.js

| Đường dẫn và chức năng | Phụ thuộc và dữ liệu | Giai đoạn | Phân loại | Hướng dùng lại, phần cần sửa hoặc chưa xác minh |
|---|---|---|---|---|
| `studio/app/office/page.tsx`, `studio/components/shell.tsx`, `studio/components/office.tsx`, `studio/app/globals.css` · khung và tổng quan | App Router, catalog, dữ liệu văn phòng | 01 | Cần sửa chữa | Giữ đường dẫn, thu gọn và thanh dưới. Đổi mặc định sáng, nhóm menu, màu, sidebar và chín khối theo UI_SPEC khi được duyệt |
| `studio/lib/db.ts`, `studio/db/001.sql`, `studio/db/owner.mjs` · danh tính | Cookie, phiên, tài khoản, RLS, role | 01 | Cần thay thế | Chỉ phần xác thực tự quản theo đích Supabase Auth. Bảo toàn ID và quyền, chưa có thử phục hồi chuyển đổi |
| `studio/lib/coordination.ts`, `studio/lib/day-plan.ts`, `studio/lib/director-ai.ts` · điều phối | Lịch sử, phiếu, phân công, quy tắc và Ollama | 02 | Cần nâng cấp | Tái dùng kiểm tra phiên bản và duyệt. Cần kiểm tra chọn công cụ, hủy, chi phí và mô hình thật |
| `studio/lib/discovery.ts`, `studio/scripts/verify.mjs`, `studio/lib/market-check.ts`, `studio/lib/product-analysis.ts` · nguồn và phân tích | Báo cáo, SKU, giá, ảnh, kế hoạch lợi nhuận | 03 | Cần nâng cấp | Giữ đối chiếu độc lập. Lịch sử có Tiki thành công, Shopee công khai và Lazada gặp lỗi. Chưa thử lại trong 00C |
| `studio/lib/marketing.ts`, `studio/lib/marketing-board.ts` · chiến lược | Sản phẩm, kênh, ngân sách, chiến dịch | 04 | Tái sử dụng | Xác minh đồng bộ khi thay nguồn hoặc đổi chiến dịch |
| `studio/lib/daily-content.ts`, `studio/components/daily-content.tsx` · thư viện | Chiến dịch, library_version, bản thảo, quyết định | 05 | Tái sử dụng | Giữ lịch sử phiên bản. Chưa xác minh toàn bộ đầu ra đa phương tiện |
| `studio/components/publications.tsx`, `studio/lib/schedule.ts`, `studio/components/post-metrics.tsx` · lịch và đo lường | Bản duyệt, publication, metrics | 06, 09 | Cần nâng cấp | Hiện xác nhận thủ công. Cần kiểm tra quyền kênh, biên nhận và chống trùng |
| `studio/lib/sales.ts`, `studio/lib/contacts.ts`, `studio/lib/quotes.ts` · khách và đơn dự kiến | Hồ sơ đang mở, other_leads, lịch hẹn và quotes | 07 | Cần nâng cấp | Giữ trạng thái ngừng liên hệ. Chưa xác minh tư vấn nhiều sản phẩm và gửi liên kết có quyền |
| `studio/lib/rooms.ts`, `studio/components/rooms.tsx`, `studio/db/002.sql`, `studio/db/014.sql` · website | Phiếu website gắn bước 2 của nhiệm vụ bán | 08 | Cần sửa chữa | Tái dùng phiếu và bản xem trước, tách quy trình website. Chưa có bằng chứng bàn giao độc lập |
| `studio/lib/finance.ts`, `studio/lib/ledger.ts`, `studio/db/013.sql` · dự báo, sổ | Dossier, công nợ, bút toán và hủy | 09 | Tái sử dụng | Kiểm tra tính đúng với nguồn thực, không cộng dự báo vào sổ |
| `studio/app/storefront/page.tsx`, `studio/app/owner/page.tsx`, `studio/components/admin.tsx` · gói, quản trị | Tài khoản, trạng thái văn phòng và hạn mức | 01, 10 | Cần nâng cấp | Giữ kiểm tra quyền, phân biệt gói dự kiến. Thuê bao và thanh toán thật chưa xác minh |

Đối chiếu [dữ liệu](DATABASE.md) và [kế hoạch tích hợp](INTEGRATION_PLAN.md) trước khi sửa. Mọi nhãn đánh giá có thể điều chỉnh khi có bằng chứng mới và nhiệm vụ được phê duyệt.
