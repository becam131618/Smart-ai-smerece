# 02D · Tiến trình điều phối trong lab

## Khởi động và dừng

Dùng Node 24 và PostgreSQL của lab đã áp dụng migration 025 và xác nhận môi trường theo mục 02E trước khi chạy worker. Không dùng pool ở chế độ transaction cho khóa theo phiên. Web giữ DATABASE_URL của studio_app. Trong một terminal riêng, chỉ đưa chuỗi kết nối của studio_runner vào WORKER_DATABASE_URL qua kho bí mật. Không truyền ADMIN_DATABASE_URL, cookie, token, mật khẩu quản trị hoặc biến model cho worker.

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

## 02E · Migration 025 thay quy trình khởi động 024

**Sau khi cài 025, phục hồi hoặc khởi động lại PostgreSQL, worker mặc định bị khóa.**

Đây là khóa cấp database. Web thủ công có thể dùng sau đăng nhập mới. Dừng riêng Node rồi bật lại khi PostgreSQL còn nguyên phiên khởi động vẫn áp dụng cơ chế lease của 024. Việc khởi động lại PostgreSQL, kể cả có kế hoạch, buộc đăng nhập lại và xác nhận lại điều phối. Chi phí vận hành này được chọn để tránh tự chạy công việc trên bản sao vật lý.

1. Cô lập đích, dừng web và worker, chặn truy cập bên ngoài. Trước khi sao lưu dừng ghi, chờ transaction kết thúc và ghi nhận mốc thu hồi độc lập. Thực hiện pg_dump -Fc vào kho riêng hoặc sao chép cả cụm đã dừng sạch. Không sao chép thư mục PostgreSQL đang chạy bằng lệnh sao chép tệp thông thường.
2. Phục hồi vào đích riêng. Trước mở dịch vụ, kiểm tra đúng máy chủ, database, phiên bản migration, khóa tích hợp và quyền role. Đối chiếu dữ liệu, audit, liên kết định danh và các quyết định thu hồi sau mốc sao lưu. Nếu không đối chiếu được thì tiếp tục cách ly. Cơ chế này không cấp phép khôi phục provider Supabase. Giữ quy trình phục hồi hai database và xoay khóa riêng nếu có.
3. Dùng phiên psql quản trị được ủy quyền, không dùng studio_app hoặc studio_runner. Chạy lệnh kiểm tra dưới đây. So sánh kết quả với đích đã chọn và xác nhận ngoài database. Nếu phát hiện bản phục hồi đang báo sẵn sàng, dừng vận hành để điều tra.

```sql
SELECT current_database(), inet_server_addr(), inet_server_port(),
       pg_postmaster_start_time(), studio.runtime_epoch(), studio.dispatch_ready();
SELECT enabled, problem, count(*) FROM studio.auto_queue GROUP BY enabled, problem;
```

4. Trong lab phục hồi, vô hiệu phiên cũ khi dịch vụ còn dừng. 025 đã loại phiên sai mốc khỏi me và session_matches. Xóa các dòng phiên cũ trong database đích đã được xác nhận theo quy trình phục hồi. Không tác động lịch sử, tài khoản, membership, audit hoặc sổ. Xác nhận bằng cách nhập lại chuỗi runtime_epoch của đúng đích vào psql, không đưa lệnh sau vào trình khởi động tự động.

```sql
\prompt 'Nhập mốc môi trường đã đối chiếu: ' confirmed
SELECT studio.activate_dispatch(:'confirmed');
SELECT studio.dispatch_ready();
SELECT count(*) FROM studio.auto_queue WHERE enabled OR ticket IS NOT NULL OR lease IS NOT NULL;
```

5. Kỳ vọng true và 0. Mốc gồm cụm, OID, thời điểm khởi động do tiến trình PostgreSQL đang chạy cung cấp và tệp vật lý của bảng xác nhận. Khi kích hoạt, các ủy quyền trước đó bị tắt, lượt đang giữ bị ngắt, tín hiệu cũ được dọn và có audit. Kết quả chờ duyệt giữ nguyên. Khởi động worker bằng login riêng, kiểm tra heartbeat mới, cho phép đăng nhập lại và yêu cầu người có quyền chủ động bật từng mục tiêu. Với lượt gián đoạn, kiểm tra kết quả cũ, số lần còn lại và chọn thử lại thủ công trước khi bật.
6. Nếu chỉ cần quay về thủ công, tắt tự động của từng mục tiêu, dừng Node và thu hồi EXECUTE của studio_worker trên studio.work(uuid,text,uuid,jsonb). Kiểm tra đăng nhập và duyệt bước sau. Không xóa bảng. Sau khi có phê duyệt vận hành lại, cấp lại đúng EXECUTE này nếu đã thu hồi.

Rào chắn không thay thế khóa mạng, giám sát bên ngoài hoặc đối chiếu quyền. Không phục hồi tại chỗ chỉ một số bảng trên server đang mở, không dựa vào timestamp khi khôi phục nguyên trạng bộ nhớ máy ảo. Chưa kiểm chứng failover nhiều máy hoặc sự cố đồng hồ. Khi cần phân tách mạnh hơn trước production, yêu cầu xác nhận môi trường bằng hệ thống quản trị độc lập.

### Tái lập kiểm tra trong lab

- `bash scripts/verify-worker.sh` cần lịch sử Git đủ hai mốc 02C.2 và 02D. Thử DDL lỗi, upgrade, ngắt PostgreSQL, sao chép vật lý khi dừng và pg_restore logic. Chỉ script lab tự xác nhận trên cụm do chính nó tạo.
- `bash scripts/verify-soak.sh` cần Linux với /proc, port loopback 54628 trống, PostgreSQL và Node trong PATH. Hai worker nhận 11 việc mỗi đợt ở phút 0, 10 và 20. Mỗi 10 giây ghi RSS, tick CPU, số kết nối, lease đang giữ, heartbeat và số lượt xử lý. Chạy ít nhất 1.800 giây theo đồng hồ đơn điệu. Đổi tick sang giây bằng getconf CLK_TCK. Không đếm review là phê duyệt nghiệp vụ. Không dùng script này trên cụm đang có dữ liệu.

## Lịch sử dài hạn · đề xuất chưa áp dụng

| Nhóm | Thời hạn đề xuất để chủ dự án xem xét | Tra cứu và xuất |
|---|---|---|
| Mục tiêu đang chạy, đang duyệt hoặc giải quyết tranh chấp | Giữ trực tuyến cho đến khi đóng và hết ràng buộc liên quan | Web theo quyền hiện hành và văn phòng hoạt động |
| Kết quả và quan hệ bàn giao đã duyệt | 12 tháng trực tuyến sau khi đóng, sau đó xem xét chuyển sang kho chỉ đọc. Không di chuyển nếu còn tham chiếu hoạt động | Tra theo văn phòng, mục tiêu, bước, phiên bản và mốc thời gian. Áp dụng quyền hiện tại khi đọc lại |
| Log chẩn đoán kỹ thuật đã loại bí mật | Đề xuất 14 ngày, giữ riêng bằng chứng khi có sự cố | Chỉ quản trị vận hành, không xuất nội dung hồ sơ |
| Audit, dữ liệu tài chính và bằng chứng bắt buộc | Giữ nguyên đến khi có chính sách pháp lý và nghiệp vụ được duyệt | Không xuất đại trà. Cần chủ văn phòng, quyền đọc tương ứng và phê duyệt xuất riêng |

Chưa triển khai xuất hoặc xóa tự động. Không mặc định Platform Owner có quyền lấy nội dung khách hàng. Đề xuất cảnh báo ở 80% và 90%, xử lý trước 2.000 lượt. Trần này áp dụng cho execution_runs, không phải tổng dung lượng database. Dự toán theo GB-tháng dữ liệu, chỉ mục, WAL và số bản sao cộng lượt phục hồi, phí truyền và nhân công. Đo bằng pg_total_relation_size trên lab đại diện trước khi định giá. Không di chuyển hoặc xóa dòng chỉ để chạy tiếp khi hết hạn mức.

Công cụ đồng bộ kiểm tra thời gian sau khi chạy, có thể trì hoãn event loop và heartbeat. Kiểm tra bằng `node studio/tests/measure-draft.mjs` trên 100 phép tính với 5 sản phẩm và 31 quan sát mỗi hồ sơ. Bài đo cố ý chạy liên tục không có nhịp quét hoặc chờ PostgreSQL. Trước khi cho phép parser nặng cần tiến trình con riêng với hạn mức CPU, bộ nhớ, thời gian cứng và kênh dữ liệu giới hạn. Không đưa credential worker vào tiến trình xử lý nội dung.

## 03C · Rà soát nội bộ mỗi 24 giờ

Mặc định tắt. Chỉ sau khi nguồn nội bộ và công cụ được phê duyệt mới đặt STUDIO_LOCAL_SCOUT=approved cho tiến trình worker hiện có. Đây là cờ vận hành phía máy chủ, không mở quyền truy cập dịch vụ ngoài. Bật riêng tại Thị trường của từng văn phòng. Nếu chưa đủ cả hai điều kiện thì không có cập nhật nền. Cần kiểm tra ngày cập nhật, cờ đã bật không chứng minh worker đang chạy.

Worker ưu tiên công việc đã lên hàng đợi. Khi rảnh, mỗi tiến trình kiểm tra tối đa một lần/phút. Một văn phòng đến hạn mỗi lượt kiểm tra, khóa hàng SKIP LOCKED, chỉ làm mới khi chưa có lần nào hoặc đủ 24 giờ. Không đảm bảo đúng một giờ cố định nếu hết năng lực hoặc phải dừng. Tối đa 40 mã báo cáo và 50 mã báo giá trong snapshot. Khi mở Tổng quan, máy chủ áp dụng lại RLS và phân tích trên các mã này theo ngày hiện tại. Lọc trực tiếp ở Thị trường không kích hoạt dịch vụ ngoài. Không gọi AI hoặc thu phí.

Bài kiểm thử độc lập sau build dùng `bash scripts/verify-studio.sh --scout-lab` trên cơ sở dữ liệu trống tự tạo, Chromium và worker thật với dữ liệu mẫu. Chỉ kích hoạt trên lab này. Tắt tính năng bằng công tắc văn phòng và bỏ biến khi khởi động lại worker. Sau restore xem quy trình đối chiếu và kích hoạt ở trên, sau đó tắt và bật lại theo từng văn phòng được duyệt.
