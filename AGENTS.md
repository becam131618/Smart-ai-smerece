# AI Business Studio — Văn phòng kinh doanh AI

## Trước khi sửa

1. Mọi phiên làm việc phải đọc nhiệm vụ được duyệt, chỉ dẫn áp dụng cho đường dẫn cần sửa và bộ đặc tả trong repository trước khi sửa mã. Không dựa vào trí nhớ các cuộc trò chuyện cũ. Đọc theo thứ tự ưu tiên sau.

   1. [PRD.md](docs/PRD.md) — mục tiêu và chức năng.
   2. [UI_SPEC.md](docs/UI_SPEC.md) — giao diện và mẫu được duyệt.
   3. [ARCHITECTURE.md](docs/ARCHITECTURE.md) — kiến trúc.
   4. [DATABASE.md](docs/DATABASE.md) — dữ liệu, quyền và khôi phục.
   5. [ROADMAP.md](docs/ROADMAP.md) — thứ tự phát triển.
   6. [ACCEPTANCE_CRITERIA.md](docs/ACCEPTANCE_CRITERIA.md) — nghiệm thu.
   7. [PROGRESS.md](docs/PROGRESS.md) — tiến độ thực tế.

   Đọc thêm [kiểm kê](docs/LEGACY_INVENTORY.md), [kế hoạch tích hợp](docs/INTEGRATION_PLAN.md) và tài liệu liên quan. Khi tài liệu mâu thuẫn phải báo cáo, không tự ý đổi đặc tả hoặc tự chọn mẫu thay thế.
2. Kiểm tra `git status -sb`, nhánh, remote và diff, kể cả phần đã stage. Ghi lại SHA nền trước thay đổi lớn. Không ghi đè, hoàn tác hoặc đưa thay đổi chưa commit của chủ dự án vào commit của nhiệm vụ.
3. Giữ nguyên mục tiêu, PRD 1.0 Baseline, mẫu giao diện, ba cổng và hai phòng nghiệp vụ độc lập. Không nhảy giai đoạn hoặc mở rộng phạm vi. Nếu yêu cầu mâu thuẫn, báo rõ điểm cần chủ dự án quyết định trước khi sửa phần liên quan.

## Phát triển trực tiếp

- Làm trên checkout hiện tại của `becam131618/Smart-ai-smerece`, nhánh `studio/09-tools`. Không tạo nhánh hoặc PR mới theo nhiệm vụ, chức năng hay giai đoạn. Không tạo worktree khi chưa được yêu cầu.
- Ưu tiên **Tận dụng → Sửa chữa → Nâng cấp → Hoàn thiện**. Trong phạm vi được duyệt, được sửa và tái cấu trúc trực tiếp giao diện, component, nghiệp vụ, API, workflow, Giám đốc AI, nhân viên AI, cấu trúc mã và tích hợp. Chỉ viết mới khi phần hiện có không phù hợp hoặc không đáp ứng được. Không dựng ứng dụng song song khi có thể tiếp tục phát triển ứng dụng hiện tại.
- Không giữ mã sai lệch, trùng lặp hay dư thừa chỉ vì đó là mã cũ. Trước khi loại bỏ, kiểm tra nơi sử dụng, phụ thuộc, dữ liệu, tác động và cách khôi phục. Bảo toàn chức năng đang hoạt động, dữ liệu người dùng, bí mật cấu hình và ứng dụng Vite legacy. Không xóa các thư mục `src/`, `server/`, `public/`.
- Tách giao diện, nghiệp vụ và adapter. Bảo đảm dữ liệu được chuyển giao giữa các công đoạn. Thay đổi xác thực, cơ sở dữ liệu hoặc xóa dữ liệu phải có phương án sao lưu, kiểm thử và khôi phục. Khi đổi schema, lập kế hoạch di chuyển và thử phục hồi từ bản sao lưu cũ.
- Không đưa bí mật vào frontend, Git, log hoặc dữ liệu mẫu. Khi thử nghiệm không gọi dịch vụ trả phí, đăng bài, tạo đơn, ghi nhận doanh thu hoặc gửi tin thật.

## Kiểm thử và bàn giao

- Kiểm thử trước khi báo hoàn thành. Với tài liệu, kiểm tra liên kết, nội dung, phạm vi diff và `git diff --cached --check`. Với mã ứng dụng, thêm kiểm thử nghiệp vụ và chạy lint, typecheck, test, build theo dự án. Dùng Node 24 và pnpm theo packageManager ở gốc. Chạy `pnpm install --frozen-lockfile` từ gốc và giữ một pnpm-lock.yaml cho cả workspace. Xem [cách kiểm thử và khôi phục](docs/PACKAGES.md).
- Giao diện tiếng Việt, hỗ trợ sáng/tối, kiểm tra PC và điện thoại từ 360 px. Chỉ cho phép thao tác hoạt động, ghi rõ mô phỏng hoặc chưa kết nối. Không trình bày dữ liệu mẫu như dữ liệu thực.
- Cập nhật [tiến độ](docs/PROGRESS.md) sau mỗi nhiệm vụ. Ghi phạm vi, kết quả kiểm thử và phần chưa xác minh. Kiểm tra diff, chỉ stage thay đổi thuộc nhiệm vụ, commit sau mỗi nhiệm vụ hoàn thành và push lên `origin studio/09-tools` sau khi kiểm thử đạt. Xác minh SHA trên GitHub và báo cáo bằng tiếng Việt.
- Không force push, viết lại lịch sử, tự xóa nhánh, tự merge main, tự đóng hoặc merge PR #1–#11. Chủ dự án quyết định riêng việc xử lý các PR cũ. Nếu push bị từ chối vì lịch sử khác nhau, kiểm tra khác biệt và bảo toàn cả hai phía.
