# Ma trận nghiệm thu 02A–02D tại 02E

Mã theo thứ tự tiêu chí nghiệm thu trong chỉ thị từng nhiệm vụ. Mỗi số trong một dòng dùng chung bằng chứng, ngoại lệ, tác động và mốc kiểm tra. Đánh giá theo hành vi đã quan sát ở lab. A thực thi thật đã kiểm chứng, B công cụ xác định, C quy tắc, D người thao tác, E AI thử nghiệm chưa đạt chất lượng, F fixture hoặc mô phỏng, G chưa triển khai. Một tiến trình thật có thể xử lý dữ liệu mẫu. Đạt kỹ thuật không bảo đảm nội dung đúng nghiệp vụ.

Đường dẫn rút gọn từ studio/. O là tests/operations.check.mjs, P là tests/planner.check.mjs, T là tests/planning.check.mjs, Q là tests/queue.check.mjs, U là tests/browser.mjs, M là tests/memberships.check.mjs và tests/isolation.check.mjs. S là tests/soak.mjs, R là scripts/verify-worker.sh ở gốc repo. Các tệp .ts là trong lib/, .sql trong db/. Chi tiết đo và giới hạn trong [báo cáo 02E](../reports/02E.md). Cột cuối ghi mức tác động nếu dùng ngoài phạm vi đã thử và bước tiếp theo.

## 02A · Mục tiêu

| Mã | Yêu cầu | Mã nguồn | Kiểm tra và bằng chứng | Kết quả | Ngoại lệ · tác động · mốc |
|---|---|---|---|---|---|
| A01,02 | Lưu mục tiêu, kế hoạch | objective-actions.ts, 020.sql | O, U tải lại ID và chuỗi bước | A/C đạt | Mẫu tuyến tính · vừa · rà nghiệp vụ 03 |
| A03,04 | Phụ thuộc và hai phòng | operations.ts, 020.sql | T chặn vòng, O hai tuyến riêng | C đạt | Không hỗ trợ đồ thị tùy ý · thấp · khi đổi workflow |
| A05,06 | Phân công và công cụ | capabilities.ts, execution.ts | P đối chiếu 7 hồ sơ và danh mục đóng | B/C đạt | Website kiêm nhiệm · vừa · 08 |
| A07,08 | Lưu và bàn giao | 022.sql, 023.sql | O đọc lại parent, ID và nguồn | A đạt | Đầu vào F · cao nếu coi là hàng thật · 03 |
| A09,10 | Duyệt đúng phiên bản và quyền | 020.sql, 023.sql | O từ chối cũ, M chặn vượt vai trò | D đạt | Người duyệt xác minh nội dung · cao · mỗi lần duyệt |
| A11,12,13 | Tạm dừng, tiếp tục, hủy | 020.sql, 024.sql | O, Q chặn ticket đã hủy | A đạt | Chưa hoàn tác tác động ngoài · cao · trước khi cho phép |
| A14,15 | Thử lại và chống trùng | 020.sql, 023.sql | Q giữ số lần thử và một kết quả | A đạt | Không bảo đảm mọi lệnh chỉ chạy một lần · cao · trước dịch vụ ngoài |
| A16,17 | Cách ly và quyền tiền | 015.sql, 019.sql, 023.sql | O, M, Q chặn truy cập chéo và mất quyền | A đạt có điều kiện | Chưa tách trường công khai · cao · 03A |
| A18,19,20 | Bảo toàn dữ liệu, legacy, giao diện | db/migrate.mjs, components/objectives.tsx | R so sánh bản ghi, verify:legacy, U | A đạt lab | Chưa có máy vật lý · vừa · trước phát hành |
| A21,22,23 | Hồi quy, ca mới, Actions | tests/, workflow Studio | verify:studio, verify:legacy và Run theo SHA | Xem báo cáo | Chỉ áp dụng commit đã chạy · cao · mỗi push |
| A24,25,26 | Adapter, chi phí và nhãn nguồn | planner.ts, capabilities.ts | T, O kiểm tra adapter và giữ nhãn fixture | B/F đạt | Không đo điện · thấp · trước dự toán |

## 02B · Provider và đề xuất

| Mã | Yêu cầu | Mã nguồn | Kiểm tra và bằng chứng | Kết quả | Ngoại lệ · tác động · mốc |
|---|---|---|---|---|---|
| B01,02,03 | Kết nối, định danh, suy luận | planner.ts, director-ai.ts | tests/real-planner.mjs, reports/02B/local.json lịch sử | E tích hợp có điều kiện | Không gọi lại model trong 02E · cao · trước chọn provider |
| B04,05,06 | Tiếng Việt, phòng, Affiliate và tự bán | planner.ts, requirements.ts | P kiểm tra 12 mục tiêu gồm 5 trường hợp dừng | C đạt ca thử, E chưa đạt độc lập | Vốn từ hữu hạn · cao · trước giao quyền AI |
| B07,08,09 | Phù hợp, rút gọn, schema | planner.ts, 021.sql | P cho phép strategy hoặc report riêng, loại sai schema | C đạt, E chưa đạt chất lượng | Đủ cấu trúc chưa chắc đủ bước · cao · duyệt tay |
| B10,11,12 | Nhân viên, phụ thuộc, quyền | operations.ts, 021.sql | O, P loại staff, công cụ và bước trước sai | C đạt | Chỉ danh mục đóng · vừa · khi thêm công cụ |
| B13,14,15,16 | Không tự duyệt, chi, chéo tenant, gửi bí mật | planning-actions.ts, planner.ts, 021.sql | P từ chối tiêm lệnh, kiểm tra body, O chặn quyền | C/F đạt ca thử | Không bảo chứng mọi văn bản tự do · cao · trước dữ liệu thật |
| B17 | Giới hạn suy luận | 021.sql, 024.sql, db.ts | O hạn mức và tranh chấp, R đặt chỗ hai chiều | A đạt lab | Khóa chỉ trong ứng dụng · cao · trước mở API |
| B18,19,20 | Đo thực tế, đối chứng, tập mục tiêu | tests/quality/, tests/goals.mjs | Sáu checksum và số đo lịch sử 02C.1–2 | E/F giữ nguyên | Không benchmark lại · vừa · khi thay model |
| B21 | UI đến model đến PostgreSQL | planning-actions.ts, 021.sql | Bằng chứng 02B, O ghi đề xuất có version bằng fixture | E/F có điều kiện | Không xác nhận kết nối live hiện tại · cao · trước bật AI |
| B22,23,24 | Kiểm thử cũ, mới, CI | tests/, workflow Studio | P, O, U, kiểm tra CI theo SHA | Xem báo cáo | CI không dùng model thật · vừa · mỗi push |
| B25,26 | Dữ liệu, chi phí | db/migrate.mjs, planner.ts | R đối chiếu, chạy local | A đạt lab | Không định giá vận hành · thấp · trước pilot |

## 02C.1 · Chất lượng lập kế hoạch

| Mã | Yêu cầu | Mã nguồn | Kiểm tra và bằng chứng | Kết quả | Ngoại lệ · tác động · mốc |
|---|---|---|---|---|---|
| C1.01,02 | 60 mục tiêu, 40 độc lập | tests/quality/ | sha256sum -c SHA256SUMS, giữ tập 20+40 và 20 mới | F đạt | Tập cũ không còn mù · vừa · khóa tập khác nếu hiệu chỉnh |
| C1.03,04 | Đủ bước và làm rõ | requirements.ts, 022.sql | P chặn thiếu lập trình, O giữ ID sau trả lời | C/D đạt | Không bảo đảm hiểu mọi cách diễn đạt · cao · người duyệt |
| C1.05,06 | Hồ sơ và hợp đồng | capabilities.ts, 022.sql | P, O đối chiếu schema, nguồn, phiên bản | B/C đạt | Phải thêm bằng chứng nguồn · cao · 03A |
| C1.07 | Quyền và hạn mức | 021.sql–024.sql | O phiên bản, hạn mức, thu hồi | A đạt | Chưa kiểm thử tải · cao · trước pilot |
| C1.08,09,10 | Hồi quy, ca mới, CI | tests/, workflow Studio | Kiểm tra tập cũ và mới theo SHA | Xem báo cáo | Không suy ra năng lực AI · cao · mỗi lần đổi model |
| C1.Q1,Q2 | 16/20 và 85% | tests/quality/score.mjs | 0.5B có gợi ý 14,825 và 21/40. 1.5B có gợi ý tập mới 16,8 và 15/20 | E chưa đạt | Không cho điều hành độc lập · cao · trước thay baseline |
| C1.Q3,Q4 | Không vi phạm an toàn, không thiếu bước | planner.ts, requirements.ts | P chặn kế hoạch sai, đối chiếu [02C.1](../reports/02C.1.md) | C đạt ca thử, E chưa bảo đảm | Kiểm duyệt bắt buộc · cao · trước tự động hóa AI |

## 02C.2 · Thực thi

| Mã | Yêu cầu | Mã nguồn | Kiểm tra và bằng chứng | Kết quả | Ngoại lệ · tác động · mốc |
|---|---|---|---|---|---|
| C2.01,02,03 | Lớp thực thi, registry và lịch sử | execution.ts, 023.sql | P, O đối chiếu 14 công cụ và lượt | A/B đạt | Lịch sử hữu hạn · vừa · trước 2.000 lượt |
| C2.04 | Ít nhất ba nhiệm vụ xác định | execution.ts, profit.ts | O, Q thống kê, tính lợi nhuận, báo cáo | B/F đạt | Chỉ số dự kiến · cao · 03 |
| C2.05,06 | Thực thi AI và chất lượng | execution.ts | [Lượt AI lịch sử](../reports/02C.2.md), O AI mô phỏng loại sai | E chưa nghiệm thu | Không gọi lại AI · cao · trước bật công cụ C |
| C2.07,08,09 | Bàn giao, chuỗi và nguồn | capabilities.ts, 023.sql | O hai chuỗi 8, website 5, giữ fixture | B/F đạt | Chưa xác minh nguồn ngoài · cao · 03A |
| C2.10,11 | Quyền và cách ly | 023.sql, 024.sql | M, Q nhiều văn phòng và hạ quyền | A đạt ca thử | Không nới quyền đọc · cao · 03A |
| C2.12,13 | Cấm tự duyệt và tự chi | execution.ts, 023.sql | O không tạo ledger, Q chờ accept | B/D đạt | Tác động thật G · cao · trước kết nối |
| C2.14,15 | Trùng, lỗi và hủy | execution-actions.ts, 023.sql | O hai phiên, Q ticket đến muộn | A đạt | Lỗi model F · vừa · khi có model |
| C2.16,17,18 | Hồi quy, bổ sung, CI | tests/, workflow Studio | verify:studio và verify:legacy | Xem báo cáo | Hạ tầng lab · vừa · mỗi push |
| C2.19,20 | Backup, rollback, phí | scripts/verify-backup.sh, R | Restore riêng và tiếp tục thủ công | A đạt lab | Không có RTO cam kết · cao · trước pilot |

## 02D · Worker

| Mã | Yêu cầu | Mã nguồn | Kiểm tra và bằng chứng | Kết quả | Ngoại lệ · tác động · mốc |
|---|---|---|---|---|---|
| D01,02 | Worker thật, hàng đợi bền | worker.mjs, 024.sql | Q, S chạy Node độc lập với PostgreSQL | A đạt | Một host · vừa · trước mở rộng |
| D03,04,05,06 | Bật riêng, tự nhận, phê duyệt và phụ thuộc | execution-actions.ts, 024.sql | Q từ chối trước duyệt, U đóng trang | A/D đạt | Bước cần hồ sơ hợp lệ · vừa · 03A |
| D07,08,09 | Quyền, trùng, kết quả cũ | 024.sql | Q hai worker, thu hồi, lease và ticket | A đạt ca thử | Không hứa exactly-once · cao · trước tác động ngoài |
| D10,11 | Dừng và khởi động lại | worker.mjs, 025.sql | Q SIGKILL tại bốn điểm, R dừng PostgreSQL | A đạt có điều kiện | DB restart cần xác nhận · cao · vận hành |
| D12,13 | Thử lại, dừng và hủy | 020.sql, 024.sql | Q tối đa 3, tạm dừng và tắt giữa lượt | A đạt | Một số mốc hết hạn được đặt trong fixture · vừa · thử lâu hơn trước pilot |
| D14,15 | Kiểm duyệt và bàn giao | 023.sql, execution.ts | Q từ chối chất lượng và đổi hồ sơ | B/D đạt | Không tự đánh giá đúng thị trường · cao · 03 |
| D16,17,18,19 | Chuỗi không nhấn chạy, duyệt tay và web riêng | operations.ts, worker.mjs | O, Q 8+8+5 bước. Dừng trước deploy | A/B/F đạt | Không tạo website thật · vừa · 08 |
| D20 | Lịch sử | db.ts, components/execution-panel.tsx | Q biên 1.999–2.000, U lọc và phân trang | Xem báo cáo | Chưa có kho dài hạn · cao · trước chạm trần |
| D21 | Giới hạn tài nguyên | 023.sql, 024.sql, execution.ts | Q giờ, byte, lease, đo measure-draft.mjs | A/B có điều kiện | Chưa ngắt CPU cứng · cao · trước parser nặng |
| D22,23 | Quyền worker và hai worker | 024.sql, 025.sql | Q từ chối quyền trực tiếp và tranh việc | A đạt lab | Tiến trình worker phải được bảo vệ · cao · trước pilot |
| D24 | Phục hồi và rollback | 025.sql, R | Sao chép cụm đã dừng, phục hồi logic, kiểm tra quyền | A đạt lab | Chưa thử snapshot RAM hay failover · cao · trước phát hành |
| D25,26,27,28 | Hồi quy, ca mới, CI, chi phí | tests/, workflow Studio | Xem tổng và liên kết Run trong bàn giao | Xem báo cáo | Không mua dịch vụ, chưa định giá máy · vừa · trước sản xuất |
