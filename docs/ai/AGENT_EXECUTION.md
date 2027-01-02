# Thực thi có người duyệt · 02C.2

Tại Giám đốc AI, nhập mục tiêu, xem tuyến công việc rồi duyệt kế hoạch. Khi bước sẵn sàng, mở **Thực thi**, chọn nguồn, nhập JSON ở bước đầu. Ví dụ dưới đây phải chọn **Mẫu thử**.

```json
{
  "source": "Bảng thử nội bộ",
  "asOf": "2026-01-05",
  "mode": "Affiliate",
  "audience": "Sinh viên",
  "products": [{"name":"Bút","supplier":"Xưởng thử","price":100000,"other":2000,"rate":10,"terms":"Sau đối soát"}],
  "orders": 10,
  "ads": 16000,
  "observations": [2,4]
}
```

Tự bán dùng mode "Bán hàng", thay terms bằng cost (giá vốn mỗi đơn) và đổi rate sang % phí. price, other, ads lần lượt là giá bán, chi phí khác mỗi đơn và tổng quảng cáo dự kiến bằng VND. orders là số đơn giả định, observations là số câu hỏi từng ngày nếu có. Mỗi dòng sản phẩm là một kịch bản riêng. Dòng đầu là hồ sơ chuyển cho Marketing sau khi duyệt.

```json
{"site":"Quán trà","source":"Chủ quán","audience":"Du khách","pages":["Trang chủ","Liên hệ"]}
```

Sau mỗi lần chạy, xem kết quả, đối chiếu nguồn và duyệt hoặc trả lại. Với kế hoạch rút gọn không có hồ sơ phù hợp, tiếp tục thủ công. Không nhập thông tin bí mật. Dữ liệu nguồn do người nhập khai báo, chưa chứng minh độc lập. Người duyệt có thể là người chạy có quyền. Chưa áp dụng kiểm soát hai người.

## Giao dịch và lỗi

1. Server Action kiểm tra phiên, loại bước, quyền, hợp đồng v1 và hồ sơ. execute_step ghim phiên, khóa văn phòng và mục tiêu, kiểm tra phiên bản, quyền, hạn mức, gọi advance_objective để bắt đầu, ghi ticket. Commit trước khi gọi công cụ.
2. perform chỉ xử lý dữ liệu có schema. Nút AI cần OLLAMA_MODEL=qwen2.5:1.5b phía máy chủ và dịch vụ nội bộ 127.0.0.1:11434. Chỉ truyền một chủ đề trong danh sách cố định, không gửi hồ sơ hay nháp cũ. Hủy yêu cầu AI khi phát hiện mất quyền hoặc hủy lượt qua lần kiểm tra 1,5 giây. Không tự thử lại.
3. Giao dịch mới kiểm tra lại phiên, quyền, văn phòng, người chạy, ticket và phiên bản. Lỗi lưu mã, AI bị loại vì chất lượng giữ tối đa 600 ký tự để xem xét. Chỉ kết quả qua kiểm tra chuyển sang review. Bước tiếp chỉ nhận hồ sơ đã duyệt đúng phiên bản. Dữ liệu thực thi không được ghi vào sổ tài chính.
4. Nếu tiến trình chết, sau 60 giây lượt quá hạn được dọn khi có lần bắt đầu hợp lệ tiếp theo. Dùng nút báo lỗi với lý do ở bước đang chạy rồi thử lại hoặc hủy kế hoạch. Không có worker tự khôi phục. Thu hồi quyền làm mất hiệu lực lượt đang chạy. Nếu mất quyền vĩnh viễn, chủ văn phòng cần xử lý thủ công theo phạm vi truy cập.

Giới hạn mặc định 3 lần/bước tính cả thủ công, 24 lượt công cụ/văn phòng trong cửa sổ một giờ. Có thể hạ bằng cấu hình PostgreSQL studio.execution_hour từ 1 đến 24. Một lượt đang chạy/văn phòng, một lượt AI thực thi toàn hệ thống. Hạn mức planning_runs riêng giữ nguyên. Mỗi lượt tối đa 8 KiB đầu vào, 12 KiB kết quả theo JSONB, tối đa 2.000 ký tự văn bản chính. Chưa có hạn mức dung lượng tích lũy dài hạn, cần theo dõi và thiết lập lưu trữ trước production.

## 02D · Ủy quyền theo mục tiêu

Thủ công vẫn mặc định. Sau khi duyệt kế hoạch và có đủ dữ liệu, người có quyền bật chế độ tự động riêng cho từng mục tiêu. Worker Node dùng chung perform, Tool Registry và execution_runs, không gọi Server Action bằng cookie người dùng. Mỗi lượt phải qua kiểm tra quyền hiện tại, hợp đồng đầu ra và duyệt thủ công trước khi chuyển bước. Xem [quy trình vận hành](WORKER_RUNTIME.md).
