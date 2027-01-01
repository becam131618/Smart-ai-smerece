# Kế hoạch tích hợp AI Business Studio

## 02B · Phạm vi tích hợp đã thử

Ollama là provider duy nhất cho đề xuất linh hoạt. PlanningAdapter nhận yêu cầu đã giới hạn, model phía máy chủ và AbortSignal. Giao diện trả dữ liệu có cấu trúc kèm nguồn và mức sử dụng. Xem [cách chạy lab](SETUP.md#ollama-lab) và [đánh giá](reports/02B.md). OpenAI-compatible, OpenAI, Gemini và Claude chưa kết nối. Mọi bổ sung cần duyệt phạm vi dữ liệu, nguồn chi phí và xác minh quyền trước khi bật. Không chuyển provider tự động.

## Điểm xuất phát

Repository `becam131618/Smart-ai-smerece`, nhánh làm việc `studio/09-tools`, SHA nền 00B `9b28d2b1eeb095daf53632970f73506ee4901e62`. Giữ PRD 1.0 Baseline và [kiến trúc đã chốt](ARCHITECTURE.md). 00B không chuyển dữ liệu, thay xác thực, sửa ứng dụng hay tích hợp vào main.

## Đối chiếu phần đã xây dựng

| PR hiện có | Phần đánh giá để dùng lại | Giai đoạn PRD |
|---|---|---|
| #1–#3 | Nền móng, ba cổng, giao diện văn phòng, hạn mức | 01, 10 |
| #4–#6 | Tìm nguồn, đối chiếu sản phẩm và phân tích | 03 |
| #7 | Chiến lược, chiến dịch, thư viện, duyệt và lịch đăng | 04–06 |
| #8 | Khách hàng, tư vấn và đơn dự kiến | 07 |
| #9 | Dự báo, thu chi và công nợ | 09 |
| #10 | Điều phối, giao việc và theo dõi tiến độ | 02 |
| #11 | Kiểm tra Ollama và nguồn hàng | 02–03 theo nghiệp vụ |

Rà soát phiếu website trong quy trình bán hàng để dùng lại phần phù hợp ở 08. Việc đã có mã chưa chứng minh từng giai đoạn đã đạt yêu cầu. Đặc biệt, lịch đăng thủ công chưa xác nhận đăng tự động, đơn dự kiến chưa xác nhận doanh thu, phản hồi mô phỏng chưa xác nhận kết nối thật.

## Đối chiếu 00C

Mốc 00B đã nghiệm thu là `2f34b47`. Sử dụng [kiểm kê](LEGACY_INVENTORY.md) để xác định phần giữ lại, sửa, nâng cấp hoặc thay thế. Đối chiếu [PRD](PRD.md) cho từng lần bàn giao, [ánh xạ menu](UI_SPEC.md) khi đổi lối vào và [dữ liệu](DATABASE.md) khi đụng tới quyền hoặc lưu trữ. Ghi bằng chứng theo [tiêu chí nghiệm thu](ACCEPTANCE_CRITERIA.md). 00C chỉ lập tài liệu, không thực hiện chuyển đổi.

## Quy trình cho nhiệm vụ triển khai được duyệt

1. Đọc [quy định](../AGENTS.md), [lộ trình](ROADMAP.md) và [tiến độ](PROGRESS.md). Kiểm tra nhánh, remote, trạng thái và diff. Ghi SHA nền trước sửa lớn. Tách thay đổi của chủ dự án khỏi phạm vi commit.
2. Tìm chức năng tương ứng trong Studio và Vite legacy. Xác định nơi gọi, API, luồng dữ liệu, quyền, cấu hình và kiểm thử liên quan. Sửa trực tiếp khi khả thi. Chỉ viết mới phần chưa đáp ứng. Trước khi bỏ mã trùng hoặc sai, xác minh phụ thuộc, tác động, dữ liệu và đường khôi phục.
3. Khi được duyệt chuyển công cụ quản lý gói, đối chiếu phụ thuộc, lockfile và CI của cả hai ứng dụng. Kiểm chứng cài đặt, kiểm thử và build trước khi loại bỏ cấu hình cũ.
4. Trước thay đổi xác thực, cơ sở dữ liệu hoặc xóa dữ liệu, lập phương án sao lưu và phục hồi. Kiểm tra bản sao trên môi trường riêng, đối chiếu tài khoản, văn phòng, quyền và số liệu trước và sau. Thử đăng nhập, thu hồi phiên, RLS và cách ly văn phòng. Nếu kiểm tra thất bại, dừng triển khai, phục hồi dữ liệu và phiên bản tương thích theo phương án đã thử. Không ghi bí mật vào Git.
5. Kiểm thử luồng từ đầu vào đến đầu ra, kể cả trường hợp lỗi, dữ liệu cũ và người dùng thiếu quyền. Xác minh các chức năng đang hoạt động và cập nhật tiến độ. Không tự triển khai việc ngoài phạm vi.
6. Kiểm tra diff đã stage, commit từng nhiệm vụ hoàn thành, push thông thường lên `origin studio/09-tools` khi kiểm thử đạt. Đối chiếu SHA từ xa với HEAD. Không force push, viết lại lịch sử hoặc tự xóa nhánh.

## Xử lý GitHub

Không tạo nhánh hay PR mới theo nhiệm vụ. Push lên nhánh hiện tại sẽ cập nhật nội dung PR #11 vì PR này dùng cùng nhánh nguồn. Giữ nguyên quan hệ các PR #1–#11, không tự đóng, đổi nhánh đích hay merge. Việc xử lý các PR cũ và tích hợp vào main chờ quyết định riêng của chủ dự án.

## 02C.1 · Chỉ trong lab

Dùng [bộ đo đã khóa](ai/MODEL_EVALUATION.md) để phân biệt trả đúng JSON với đủ khả năng nhận việc. Qwen 0.5B chưa đạt, giữ điều phối theo quy tắc và kiểm duyệt của con người. Không tự mở quyền công cụ. Thử model mới cần phê duyệt, đo bằng tập mới nếu đã hiệu chỉnh. Trước khi kết nối nhân viên phải kiểm tra [năng lực](ai/AGENT_CAPABILITIES.md) và [gói bàn giao](ai/TASK_HANDOFF.md).

### 02C.2 · Lab

Chỉ thử Ollama nội bộ qua ai.content với chủ đề cho phép, không đưa mô hình vào vai trò tự chủ. Giữ kiểm thử CI độc lập với mô hình. Xem [hướng dẫn](ai/AGENT_EXECUTION.md). Tích hợp nguồn ngoài, xuất bản, gửi tin và thanh toán không nằm trong luồng thực thi này.

## 02D · Worker

Dùng PostgreSQL và Node sẵn có, không thêm dịch vụ. Đặt WORKER_DATABASE_URL riêng ở tiến trình nền. Xác minh bằng verify:studio và scripts/verify-worker.sh trên cụm thử riêng. Không cho model hoặc công cụ tác động ngoài tham gia tự động. Giữ các điều kiện phát hành giai đoạn 01.

## 02E · Chuẩn bị nguồn thật

Giữ nguyên quyền cho đến khi có hợp đồng chỉ chứa trường công khai được kiểm chứng xuyên suốt. Đề xuất 03A bắt đầu từ một nguồn có quyền sử dụng, ghi xuất xứ, mốc quan sát, bằng chứng và điều kiện xác minh. [Bản đồ tái sử dụng và hợp đồng đề xuất](market/PHASE_03_READINESS.md). Không bật tích hợp sàn hoặc provider mới trong 02E.

## 03A · Nguồn công khai

[Open Prices](market/DATA_SOURCES.md) được kiểm tra với dữ liệu cộng đồng, ngoài CI. Bảo toàn luồng cũ cho sàn nhưng không kích hoạt thêm truy cập sàn. Giữ finance.read cho đường hỗn hợp. Trước khi tách cần quyền đọc công khai riêng, kiểm thử dữ liệu trình duyệt sau hạ quyền và bảo vệ báo giá nội bộ. Chưa phê duyệt truy cập thương mại, liên kết Affiliate hay tự động hóa thu thập nền.

### 03B

Ưu tiên bản xuất có quyền theo [danh mục](market/DATA_SOURCES.md). Chưa bật thu thập định kỳ của worker. Trước khi cân nhắc dùng lại auto_queue phải có điều khoản, quyền, ngân sách nguồn, adapter được duyệt, giới hạn đồng thời, chống trùng, kiểm tra DNS và SSRF, timeout, hủy và backoff, lịch sử, cách ly parser nặng. Không đổi mặc định văn phòng. Dữ liệu lập báo cáo đến từ thao tác dán thủ công.
