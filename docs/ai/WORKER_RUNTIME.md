# 02D · Tiến trình điều phối trong lab

## Khởi động và dừng

Dùng Node 24 và PostgreSQL của lab đã áp dụng migration 024. Không dùng pool ở chế độ transaction cho khóa theo phiên. Web giữ DATABASE_URL của studio_app. Trong một terminal riêng, chỉ đưa chuỗi kết nối của studio_runner vào WORKER_DATABASE_URL qua kho bí mật. Không truyền ADMIN_DATABASE_URL, cookie, token, mật khẩu quản trị hoặc biến model cho worker.

Quản trị viên tạo login một lần trên cụm thử nghiệm riêng bằng psql sau migration. Kiểm tra tên chưa được bên khác dùng trước khi tạo. Mật khẩu nhập tương tác.

```sql
CREATE ROLE studio_runner LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE IN ROLE studio_worker;
\password studio_runner
```

- Cửa sổ web chạy `pnpm --dir studio run build` rồi `pnpm --dir studio run start --hostname 127.0.0.1` sau khi cấu hình như [SETUP](../SETUP.md).
- Cửa sổ worker chạy `pnpm --dir studio run worker` hoặc `cd studio && node worker.mjs`. Dùng `node worker.mjs --once` trong studio để xử lý tối đa một lượt quét.
- Dừng bằng Ctrl+C hoặc SIGTERM gửi trực tiếp đến tiến trình Node. Đợi tiến trình thoát rồi mới sao lưu. Không dùng SIGKILL trừ kiểm thử sự cố.
- Trong Giám đốc AI, duyệt kế hoạch, mở mục Thực thi khi bước sẵn sàng, điền hồ sơ có nguồn, chọn **Bật tự động cho mục tiêu này**. Với mục tiêu đã đi qua bước công cụ, hệ thống lấy hồ sơ từ lượt đã duyệt. Đóng trang không dừng worker. Tải lại để xem tín hiệu, trạng thái và lịch sử. Bấm duyệt từng kết quả để chuyển tiếp. Tắt tự động trả lại quyền chạy thủ công. Nếu đã bắt đầu, lượt bị hủy và vẫn tính vào hạn mức.
- Không dùng quyền nền cho kế hoạch chưa duyệt, công cụ AI, tác động ngoài, chi phí hoặc bước thiếu hỗ trợ. Tất cả mục tiêu bắt đầu ở thủ công. Bật cho từng mục tiêu, không có cờ bật toàn văn phòng.

## Cơ chế và giới hạn

Một dòng auto_queue là con trỏ tới bước và phiên bản hiện hành trên objectives. ID công việc logic gồm goal, bước và version. Trước khi nhận, thời điểm sẵn sàng thực tế còn phụ thuộc trạng thái, phê duyệt, quyền và hạn mức. Mỗi lượt nhận cấp UUID mới trong execution_runs, gắn worker_id. Khóa ngắn SKIP LOCKED trên văn phòng, mục tiêu, hàng đợi cùng chỉ mục duy nhất chống nhận trùng. Hai lần polling được tuần tự hóa trong giao dịch nhận việc để giữ thứ tự và giới hạn số slot. Ưu tiên thu hồi lease hết hạn, tiếp theo văn phòng lâu chưa được chạy, rồi ưu tiên mục tiêu và thời điểm đến hạn. Công cụ chạy ngoài giao dịch.

RPC studio.work chỉ dành cho studio_worker. Worker không được đọc trực tiếp bảng, đăng nhập thay người dùng, gọi auto_move, duyệt, bật tự động hoặc tự chọn văn phòng. Worker là tiến trình tin cậy phải được cách ly như máy chủ vì nhận hồ sơ khi claim và trả kết quả. Không cung cấp tài khoản này cho AI hoặc trình duyệt. PostgreSQL kiểm tra tư cách người giao và người bật, quyền công cụ, quyền đọc tài chính của tuyến kinh doanh và phiên bản. Công cụ xác định dùng chung perform và schema từ danh mục. Đầu ra được kiểm tra lại ở DB trước khi ghi. Đạt cấu trúc và qua kiểm tra tự động chỉ cho phép đưa vào review. Người duyệt chịu trách nhiệm xác minh nghiệp vụ.

| Giới hạn lab | Cách xử lý |
|---|---|
| Hai slot, mỗi tiến trình một lượt | Phù hợp thử hai worker trên hai CPU. Slot thứ ba phải chờ. |
| Quét mỗi 2 giây khi hoạt động, thêm 3 giây sau lỗi | Giảm tải SQL, không có vòng lặp thử lại liên tục trên cùng công việc. |
| Heartbeat 4 giây khi xử lý, lease 15 giây, trần 60 giây | Cho phép bỏ lỡ vài nhịp. Khi idle, cập nhật qua lần quét. Tín hiệu cũ hơn 15 giây không được tính là đang hoạt động. |
| 10 mục tiêu tự động/văn phòng kể cả đang dừng hoặc chờ duyệt | Giới hạn hồ sơ chờ và phạm vi việc được ủy quyền. |
| 3 lượt/bước, 24 lượt/văn phòng/giờ, một lượt chạy/văn phòng | Dùng chung với thao tác thủ công. Hết hạn mức thì kiểm tra sau một phút. |
| Một lượt suy luận trong Studio | Khóa advisory theo phiên dùng chung cho các Server Action gọi mô hình. Trigger chặn đặt chỗ AI chồng nhau giữa planning_runs và execution_runs. Không kiểm soát ứng dụng độc lập gọi Ollama bên ngoài Studio. |
| Hồ sơ 8 KiB, kết quả 12 KiB, tối đa 2.000 lượt/văn phòng | Trần lý thuyết khoảng 39,1 MiB cho hai trường JSONB cộng lại. Chưa tính index, metadata, audit, lưu trữ vật lý hoặc bản sao. |

Lịch sử hiển thị 5 lượt/trang theo mục tiêu, lọc theo bước, ngày và trạng thái. Dung lượng tính trên các dòng người xem được phép thấy, không phải dung lượng đĩa. Không xóa tự động. Khi chạm 2.000 lượt, ngừng tiếp nhận lượt mới và trình phương án lưu trữ cho chủ dự án. Chỉ giữ hai dòng heartbeat, không ghi prompt hoặc hồ sơ vào log. Trong lab giới hạn log tiến trình ở phiên thử, không thêm kho log dài hạn. Audit và kết quả cần giữ cho đến khi có chính sách lưu trữ được duyệt.

## Phục hồi

- Hết lease hoặc lỗi tạm thời của công cụ nội bộ an toàn mới được thử lại sau 5 rồi 10 giây. Phiên bản và ticket cũ không được ghi. Không bảo đảm công cụ chỉ chạy đúng một lần khi sự cố phân tán.
- Nếu worker mất kết nối, kiểm tra DB, quyền login và heartbeat, rồi khởi động lại tiến trình. Khi claim sau, thu hồi lượt hết hạn trước khi chạy lại. Lỗi dữ liệu, quyền hoặc chất lượng cần người xử lý. Khi tạm dừng giữa lượt, kết quả cũ mất hiệu lực, tiếp tục dùng một lần thử còn lại. Khi quyền hoặc khóa thay đổi, cần kiểm tra và bật lại. Kết quả đã ghi review chờ duyệt, không chạy lại khi restart.
- Trước backup, dừng web và worker, kiểm tra kết nối ghi đã dừng, pg_dump -Fc bằng vai trò sao lưu. Bảo quản riêng và mã hóa bản sao, không đưa vào Git. Dùng pg_restore -1 vào database trống khác với đủ role và grant, so sánh theo ID các bảng trong scripts/verify-worker.sh. Vô hiệu phiên cũ khi web vẫn dừng.
- Tên cụm vật lý và OID database được đối chiếu bằng system_identifier và OID. Bản sao khác cụm hoặc database bị chặn nhận việc. Trước khởi động ở mọi kiểu restore phải cô lập mạng, dừng runner, thu hồi quyền gọi studio.work, đối chiếu trạng thái thu hồi theo nguồn độc lập, xóa tín hiệu kỹ thuật cũ, tắt ủy quyền cũ bằng set_auto với người quản lý hợp lệ rồi kiểm tra lại quyền. Không tự sửa định danh cụm trong hàng đợi. Chỉ cấp lại EXECUTE cho nhóm worker sau khi đánh giá và bật lại từng mục tiêu đã xác nhận. Bản sao vật lý giữ nguyên cả hai định danh cần rào chắn vận hành riêng. Không coi kiểm tra OID là chứng nhận phục hồi production.
- Rollback chức năng bằng tắt tự động, dừng worker, thu hồi EXECUTE của studio_worker, giữ bảng và xử lý thủ công. Không hạ schema. Kiểm tra bằng `bash scripts/verify-worker.sh` từ gốc repo với Git đủ lịch sử 02C.2, PostgreSQL trong PATH, cổng loopback 54625 trống và tài khoản OS không phải root.
