# Bàn giao kết quả v1

Migration 022 bổ sung vào output JSONB của từng bước, không thay PK hoặc ghi lại lịch sử. Hàm advance_objective sao chép nguyên bản sau accept, kiểm tra depends và so khớp đầu vào khi bắt đầu. Server Action kiểm tra thêm readHandoff cho gói mới trước start/retry. Gói cũ tiếp tục chịu kiểm tra 020.

| Trường | Ý nghĩa |
|---|---|
| schema, version | Phiên bản hợp đồng 1 và phiên bản dữ liệu khi nộp |
| goal, source, office | ID mục tiêu, bước nguồn và văn phòng, đối chiếu với phiên và bước trước |
| kind, staff | Loại đầu ra và ID nhân viên theo danh mục |
| provider, sample | manual hoặc fixture đang phát sinh. Dự trù observed, ai, rules cho dữ liệu quan sát, suy luận, quy tắc. Cờ mẫu được truyền tiếp cả khi biên tập thủ công |
| at, text | Mốc ghi và nội dung tối đa 2.000 ký tự |
| verified, missing, restriction | Chưa xác minh, cần kiểm chứng độc lập, chỉ dùng làm nháp |
| approvedAt, approvedBy, approvedVersion | Chỉ có sau duyệt, phiên bản phải trùng. Không thay thế kiểm chứng nguồn |

Không biến phê duyệt nháp thành xác nhận dữ liệu thị trường hay doanh thu. Không đưa text vào prompt, SQL thực thi, lệnh máy hoặc yêu cầu mạng. Không tự động cập nhật ledger. Chưa triển khai worker.

## 02C.2 · Bàn giao hồ sơ có giới hạn

Hợp đồng v1 trên mục tiêu chỉ giữ nhãn nguồn, phiên bản, người duyệt và thông báo có nháp. Nội dung nằm trong execution_runs có RLS. Liên kết parent đòi cùng văn phòng, cùng mục tiêu, đúng bước phụ thuộc, trạng thái approved và task_version + 1 bằng approvedVersion. Chỉ dùng nhánh đã duyệt. Hồ sơ ban đầu đi xuyên chuỗi, message từ strategy được dùng cho content, article từ content đi qua calendar tới sales. Nếu origin là fixture, cả kết quả có sử dụng mô hình cũng giữ cờ sample. Không nâng verified sau khi duyệt nháp.

## 02D · Bàn giao trong hàng đợi

Kết quả review chưa phải nguồn hợp lệ. Sau accept, bước sau kiểm tra hợp đồng v1, mã mục tiêu, văn phòng, bước nguồn, phiên bản đã duyệt, trạng thái approved, hồ sơ và nguồn trùng khớp. execution_runs.parent nối lượt con với lượt cha. Thiếu bài viết, thông điệp hoặc bước bắt buộc thì dừng. Nguồn fixture vẫn là fixture kể cả sau khi duyệt. Không suy ra bằng chứng đăng bài hoặc giao dịch.

## 02E · Kiểm tra tiếp nhận

Bộ operations.check.mjs kiểm tra parent, ID, bước, nguồn, cờ chưa xác minh và phiên bản. queue.check.mjs kiểm tra cập nhật hồ sơ sau khi từ chối, quyền đến muộn và giữ kết quả cũ tại giới hạn lưu trữ. Chỉ kết quả được duyệt của đúng phiên bản làm đầu vào. Tham chiếu nguồn và bằng chứng sản phẩm cho 03A mới là [đề xuất](../market/PHASE_03_READINESS.md).

## 03A · Từ market sang source

Người dùng chọn hồ sơ mới nhất. market.review sử dụng origin=user cho thao tác chọn, provider=rules cho xử lý. Nguồn dữ liệu thực tế nằm ở market_observations.source và method. execution_runs.observation giữ đúng bản ghi qua FK cùng văn phòng. Sau accept, input của bước source bằng output v1 đã duyệt, verified vẫn false. Tra cứu lại hồ sơ cần quyền hiện hành. Không tự điền giá vốn, không tự chuyển sang Marketing, không chuyển API hoặc bằng chứng cho AI.

### 03B · Nghiên cứu sang Nguồn hàng

Dùng đầu ra v1 đã duyệt của market làm đầu vào source. Nguồn hàng tra lượt market.report theo văn phòng và mục tiêu, lấy phiên bản task_version + 1, mã lượt, nhóm, VN, hình thức, tham chiếu, dữ liệu còn thiếu và hướng khảo sát. Mã ứng viên là mã lượt cộng thứ tự trong danh sách. Không đưa nội dung riêng vào nhật ký mục tiêu. verified vẫn sai kể cả sau duyệt. Báo cáo cũ hoặc thiếu chỉ chuyển yêu cầu xác minh. Chặn chạy draft kế tiếp từ payload nghiên cứu và chặn bật hàng đợi. Không chuyển tới Marketing.
