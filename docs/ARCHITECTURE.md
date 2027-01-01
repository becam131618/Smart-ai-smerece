# Kiến trúc AI Business Studio

## 02B · Lập kế hoạch có hỗ trợ suy luận

Từ mục tiêu 02A ở trạng thái plan, planningAction đặt chỗ qua studio.planning. Adapter trong studio/lib/planner.ts chỉ gửi các cụm từ được phép và gợi ý phân loại tới Ollama loopback. Không mở transaction trong lúc chờ suy luận. Sau khi Zod kiểm tra phản hồi, transaction mới kiểm tra lại quyền và phiên bản. Bản đề xuất không tự thay đổi công việc. Chọn bản nháp tạo kế hoạch v2. Duyệt riêng mới cho phép bắt đầu.

Dùng chung catalog, hạn mức, quản lý bước, chuyển giao, lịch sử, RBAC và RLS. Chỉ hỗ trợ tập con có thứ tự của một phòng. Xem [bằng chứng và giới hạn](reports/02B.md).

## 02A · Giám đốc AI

Giám đốc nhận mục tiêu qua Server Action coordinate. PostgreSQL tạo một phiếu có tám bước phụ thuộc thuộc Kinh doanh hoặc Thiết kế website. Cùng dịch vụ phiên, membership, quyền công cụ, hạn mức và nhật ký. Mỗi lần nộp tạo bản kết quả riêng. Chỉ chuyển tiếp bản đã được duyệt. [Thiết kế và máy trạng thái](reports/02A.md) phân biệt quy tắc, mẫu thử và adapter đề xuất chưa nối thực thi tự động.

## 01D.4 · Cập nhật thử nghiệm

Local mặc định. Chỉ supabase-lab dùng Next proxy, @supabase/ssr và GoTrue loopback. Đọc [mô hình](security/AUTH_PROVIDER_MODEL.md).

## 01D.3 · Phương án B trong lab

Mặc định tiếp tục PostgreSQL. Chỉ thử GoTrue trên loopback và ánh xạ UUID có kiểm soát. Sau trao đổi danh tính, truy vấn vẫn qua studio_app và quyền 015. [Luồng máy chủ](security/AUTH_PROVIDER_MODEL.md) và [giới hạn](security/SESSION_SECURITY.md).

## Cập nhật 01D.2

Giữ Next.js, pnpm workspace và PostgreSQL. Trình duyệt chỉ gửi cookie phiên, đích và phạm vi biểu mẫu. Server Action xác minh phiên và quyền trong giao dịch bằng studio_app. PostgreSQL xác định tài khoản, văn phòng hoạt động và membership từ digest, kiểm tra lại RLS và quyền trong hàm đặc quyền. Quyền nền tảng tách khỏi vai trò văn phòng. Đọc nhiệm vụ qua visible_tasks, chỉ lấy tổng tháng qua month_totals. Xem [mô hình](security/MEMBERSHIP_MODEL.md) và [hạn chế](reports/01D.2.md). Chưa chuyển Supabase Auth. Những mô tả có mốc 00B là lịch sử.

PRD 1.0 Baseline giữ nguyên mục tiêu xây dựng Văn phòng kinh doanh AI trên web cho điện thoại và PC, phục vụ bán hàng, Affiliate, marketing, thiết kế website và cho thuê văn phòng AI. Nhiệm vụ 00B chỉ ghi nhận kiến trúc và quy định phát triển.

## Cổng và trách nhiệm

| Đường dẫn | Trách nhiệm |
|---|---|
| `/storefront` | Website thương mại, giới thiệu dịch vụ và tiếp nhận khách hàng |
| `/office` | Văn phòng khách hàng, giao việc, điều hành và thực hiện nghiệp vụ |
| `/owner` | Quản trị chủ sở hữu, quản lý văn phòng, quyền và hạn mức |

Giám đốc AI trung tâm điều hành hai phòng độc lập. Phòng **Kinh doanh trực tuyến** xử lý chuỗi bán hàng. Phòng **Thiết kế website** nhận yêu cầu dịch vụ riêng, không phụ thuộc việc duyệt sản phẩm bán hàng. Hai phòng có thể dùng chung danh tính, phạm vi văn phòng, công việc, tài chính và nhật ký. Mọi truy cập phải tuân thủ RLS và RBAC.

## Chuyển giao dữ liệu kinh doanh

Nghiên cứu thị trường → Tìm nguồn hàng → Phân tích và lựa chọn sản phẩm → Chiến lược marketing → Sản xuất nội dung → Kiểm duyệt → Đăng bài tiếp thị → Tư vấn và bán hàng → Đo lường và tối ưu.

Giữ liên kết giữa nhiệm vụ, nguồn và sản phẩm được chọn, chiến lược, phiên bản nội dung được duyệt, lịch đăng, kết quả đăng, khách hàng, đơn và số liệu thực tế. Công đoạn sau sử dụng kết quả công đoạn trước. Khi dữ liệu thay đổi, kiểm tra phiên bản và trạng thái duyệt để tránh sử dụng kết quả cũ. Phân biệt dự báo, đơn dự kiến và giao dịch đã ghi nhận.

## Nền tảng và khoảng cách tại 00B

| Đích theo PRD | Hiện trạng tại `9b28d2b` |
|---|---|
| pnpm workspace | Gốc và `studio/` đang dùng npm với hai lockfile |
| Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui | Đã có ba thành phần đầu, chưa xác nhận cấu hình shadcn/ui |
| PostgreSQL, Supabase Auth, RLS và RBAC | Có PostgreSQL, RLS và phân quyền. Tài khoản và phiên hiện do Studio quản lý |
| Hai phòng độc lập | Phiếu website còn dùng bước lập kế hoạch bán trong `studio/lib/rooms.ts` và hàm SQL lưu, giao phiếu |
| Giao diện SaaS tiếng Việt theo mẫu đã duyệt | Còn sai lệch về chế độ mặc định, màu, kích thước sidebar, nhóm menu và tổng quan |

Giữ mẫu đã duyệt, mặc định tối, hỗ trợ sáng, không tự thay đổi thiết kế. Các khoảng cách trên cần nhiệm vụ được duyệt riêng. Ưu tiên Script, API, mã nguồn mở và AI cục bộ. Chỉ bổ sung FastAPI, Redis, Celery, n8n, FFmpeg, ComfyUI và Local Agent ở giai đoạn nghiệp vụ tương ứng.

## Hợp đồng nghiệp vụ theo [PRD](PRD.md)

Giám đốc chọn phòng, nhân viên và công cụ theo quyền. Ba chế độ thủ công, bán tự động và tự động dùng chung cơ chế duyệt, kiểm soát chi phí, tạm dừng và hủy. Ưu tiên bán tự động ban đầu. Tư vấn nhiều sản phẩm phải kiểm tra quyền trước khi chủ động gửi liên kết.

Dịch vụ website đi từ tiếp nhận yêu cầu qua phân tích dự án, thiết kế UI/UX, lập trình, kiểm thử, triển khai đến bàn giao và bảo trì. Phiếu website gắn với bước bán hàng hiện tại là điểm cần xử lý sau phê duyệt. Tham chiếu [dữ liệu và quyền](DATABASE.md), [giao diện](UI_SPEC.md) và [nghiệm thu](ACCEPTANCE_CRITERIA.md).

## Bảo toàn hệ thống

Tiếp tục sửa trực tiếp Studio trên `studio/09-tools`. Đánh giá khả năng dùng lại Smart AI Commerce trước khi thay thế. Không dựng bản song song nếu có thể sửa ứng dụng hiện tại. Thực hiện theo [quy định phát triển](../AGENTS.md) và [kế hoạch tích hợp](INTEGRATION_PLAN.md).

### Phạm vi thử nghiệm 01D.4

Local vẫn mặc định. Chỉ cấu hình máy chủ mới bật supabase-lab với STUDIO_TEST_DB=isolated và STUDIO_LAB_SCOPE=recovery-017, không có VERCEL, đúng cặp studio_app và studio_bridge cùng database postgres hoặc copy_postgres trên 127.0.0.1 cổng 54618. Đây là tên phạm vi thử, migration hiện tại là 018. Không cấp các biến này cho tiến trình production. Luồng phục hồi thử được mô tả trong [BACKUP_RESTORE](security/BACKUP_RESTORE.md).

### 01E · Nghiệm thu

Giữ kiến trúc hai provider. Lọc dữ liệu cấu trúc tại PostgreSQL trước khi dựng trang hoặc payload RSC theo [019](DATABASE.md). Proxy HTTPS của [bài thử](DEPLOYMENT.md) và CA riêng chỉ dùng trong lab. Không thay cấu hình vận hành thực tế.

## 02C.1 · Kiểm tra đề xuất

[Quy trình](ai/PLANNING_QUALITY.md) tách lựa chọn đầu ra, hình thức và rủi ro của model khỏi kiểm tra phạm vi, phụ thuộc, quyền và duyệt. Nút có gợi ý của 02B vẫn dùng được độc lập. Không tự đổi chế độ. Đường thử nghiệm không gợi ý chưa đạt chất lượng. Hợp đồng bàn giao nằm trong JSONB của mục tiêu. Không có worker hoặc quyền thực thi bên ngoài mới.

### 02C.2 · Thực thi theo yêu cầu

ExecutionPanel → executeDraft → execute_step → perform → execute_step → duyệt qua advance_objective. Hai giao dịch ngắn tách phần xử lý khỏi khóa PostgreSQL. Không có worker nền. Xem [hướng dẫn](ai/AGENT_EXECUTION.md).

## 02D · Điều phối nội bộ

Web bật ủy quyền theo mục tiêu đã duyệt. PostgreSQL giữ hàng đợi, phiên bản, quyền và kết quả. Tiến trình Node độc lập dùng RPC giới hạn để nhận, gia hạn, lưu hoặc báo lỗi. Duyệt của người dùng mở bước phụ thuộc. Không giữ transaction khi chạy công cụ. Xem [runtime](ai/WORKER_RUNTIME.md).

## 02E · Ranh giới nghiệm thu

Sau 025 người vận hành phải xác nhận môi trường tại PostgreSQL trước khi worker nhận việc. Web thủ công độc lập, người dùng cần đăng nhập lại khi mốc khởi động database thay đổi. Việc khởi động lại tiến trình Node riêng vẫn theo cơ chế lease 024. [Ma trận kiểm chứng](ai/PHASE_02_ACCEPTANCE.md) tách điều phối, dữ liệu mẫu và chất lượng AI.

## 03A · Quan sát giá

Thị trường dùng lại bộ lọc discovery, đọc có giới hạn và kiểm tra độ sâu của public-listings, market-html. Server Action đặt chỗ, đóng transaction, đọc API cố định rồi kiểm tra lại quyền khi ghi. Đọc bằng Server Component theo RLS. market.review gắn một quan sát với execution_runs qua execute_step và duyệt v1. Không chuyển giá sang nhật ký dùng chung, parser ngoài không chạy trong worker. Xem [adapter](market/SOURCE_ADAPTERS.md).

### 03B · Báo cáo thị trường

Observations kết hợp Research ở Thị trường và Nguồn hàng. Server Action kiểm tra quyền, dùng bộ phân tích xác định phía máy chủ và chuyển cùng phiên bản vào execute_step qua submit_research. Server Component đọc theo phiên và tính lại bằng công thức v1 từ bản nhập đóng theo ngày, không dùng cache chia sẻ. Không có tiến trình hoặc nguồn mạng mới. [Quy tắc](market/OPPORTUNITY_SCORING.md).
