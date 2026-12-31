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
