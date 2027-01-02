# Công cụ nội bộ v1

Danh mục đóng tại studio/lib/execution.ts, hồ sơ và nhân viên theo profile(kind) của 02A. Cần chủ văn phòng hoặc quản lý mục tiêu của mình theo RLS, tools.use và thêm finance.read cho toàn bộ tuyến kinh doanh vì hồ sơ có giá. Không cấp quyền ghi sổ. Không có công cụ đọc mạng ngoài, xuất bản hay giao dịch trong danh mục này.

| ID | Nhóm | Đầu ra và kiểm tra |
|---|---|---|
| draft.market | B | Số quan sát, min, max, trung bình giá và thiếu tồn kho. Cần nguồn và ngày hợp lệ. |
| draft.source | B | Danh sách nhà cung cấp do người dùng khai báo, điều kiện hoa hồng nếu Affiliate. |
| draft.analysis | A | estimate làm tròn phí/hoa hồng mỗi đơn bằng BigInt. Lãi đơn bằng hoa hồng trừ chi phí khác hoặc giá bán trừ vốn, phí và chi phí khác. Lãi dự kiến bằng lãi đơn nhân số đơn trừ quảng cáo. Hòa vốn làm tròn lên nếu lãi đơn dương. |
| draft.strategy | D | Từ phân tích đã duyệt, tạo thông điệp, đối tượng, chỉ số và lịch gợi ý theo mẫu. |
| draft.content | D | Từ thông điệp đã duyệt, tạo bài, kịch bản, mô tả ảnh và lịch nháp. |
| ai.content | C | Cùng hồ sơ, thêm đúng một câu mở đầu từ Ollama. Kiểm tra model, JSON, câu hỏi, chủ đề và lọc cam kết. Con người kiểm tra ý nghĩa. |
| draft.calendar | D | Lịch nháp cần bài viết. |
| draft.sales | D | Bản tư vấn có bài đã chuyển tiếp và lưu ý xác minh giá, tồn kho. |
| draft.report | A | So sánh dự báo theo hồ sơ, cộng số câu hỏi nếu có. Không đọc ledger. |
| draft.intake, draft.spec, draft.design, draft.code, draft.test | D | Cùng hồ sơ website 1–5 trang, lần lượt trả yêu cầu, đặc tả, tiêu chí giao diện, kế hoạch lập trình, kiểm thử từng trang. |

Công cụ xác định chạy đồng bộ với đầu vào giới hạn, kiểm tra thời gian sau xử lý 2 giây, chưa ngắt CPU cứng. AI tối đa 45 giây, context 2048, sinh tối đa 160 token, 2 luồng CPU, giới hạn phản hồi generate 32 KiB. Chỉ thử sách, bút, trà, túi vải, đèn bàn, khăn len, bình nước. Đầu ra là văn bản nội bộ. Không có tệp hình ảnh, video hay website đã triển khai. Xem [quy trình](AGENT_EXECUTION.md).

## 02D · Điều kiện chạy nền

Danh sách cho phép gồm draft.market, source, analysis, strategy, content, calendar, sales, report và intake, spec, design, code, test cùng tiền tố draft. Worker kiểm tra nhân viên, khả dụng, tác động draft, loại khác C và schema. Không nhận địa chỉ mạng, mã lệnh hay công cụ từ mô hình. Các bước website cuối không đủ năng lực tự chạy.

| Nguồn | Phạm vi và giới hạn | Trạng thái |
|---|---|---|
| rules | Hồ sơ có nguồn trong cùng văn phòng, 2 giây kiểm tra thời gian xử lý, không dùng token | Cho phép tạo bản nháp nội bộ chờ duyệt |
| Ollama qwen2.5:1.5b | Thử viết nội dung theo yêu cầu thủ công, tối đa 240 token đầu ra, 45 giây. Kiểm tra cấu hình và phản hồi của model khi gọi | Chưa nghiệm thu nghiệp vụ, cấm tự chạy, chi phí chưa đo |
| Ollama qwen2.5:0.5b | Đối chứng lập kế hoạch trong lab theo giới hạn planner | Chưa nghiệm thu điều hành, cấm tự chạy |

Giới hạn chung một lượt suy luận trong ứng dụng, dùng khóa phiên PostgreSQL trên kết nối riêng. Lỗi kết nối hoặc tranh chấp phải dừng lượt tương ứng. Không tự chuyển sang mô hình trả phí. Giới hạn thời gian công cụ đồng bộ không phải cách ly CPU cứng.

## 02E · Ranh giới mở rộng

Kiểm tra đối chiếu 13 draft xác định và ai.content. Ba bước deploy, handoff, maintain chưa có công cụ. Khi đề xuất công cụ mới phải khai báo schema đóng, nhân viên, giới hạn, nguồn, quyền, tác động, lỗi, điều kiện duyệt và đồng bộ danh sách cho phép ở PostgreSQL. Không tự cấp quyền dựa vào tên do AI trả về.

Trong 02E không đổi quyền công cụ. Bản ghi business mang toàn bộ hồ sơ qua chuỗi, kể cả chi phí. Phải tách phần công khai trước khi bỏ finance.read. Xem [phân loại dữ liệu](../market/PHASE_03_READINESS.md).

## 03A · Công cụ quan sát theo yêu cầu

market.open-prices v1 thuộc loại E đọc công khai theo [hợp đồng](../market/SOURCE_ADAPTERS.md). market.review v1 thuộc loại B kiểm tra tham chiếu hồ sơ v1 và chuẩn bị đầu ra market nội bộ, dùng cùng trần lượt và quyền của execute_step. Đầu vào là phiên bản mục tiêu và ID quan sát, đầu ra qua execution_runs và duyệt v1. Cả hai giới hạn nhân viên 1 và thao tác do người có quyền khởi tạo. Không thêm vào 14 công cụ nháp cũ, không bật cho worker. Thu thập và duyệt là hai lượt riêng. Không tự nâng dữ liệu khai báo thành xác minh.

### 03B · market.report v1

Công cụ phân tích loại B của bước market, nhân viên 1. Kế thừa tool("market") cho lượt nội bộ, tối đa 3 lần mỗi bước, 24 lượt mỗi giờ và 1 lượt thực thi đồng thời mỗi văn phòng. Đầu vào signals v1 tối đa 12 chuỗi, kết quả văn bản tối đa 2.000 ký tự. Phân tích đồng bộ trên dữ liệu giới hạn, ngân sách kế thừa 2 giây không ngắt được CPU. Không truy cập mạng, không chạy nền. Phải có tools.use và finance.read, mục tiêu có hình thức bán, kế hoạch đã duyệt, chứng cứ và ngày. Trạng thái kiểm thử lab, cần người duyệt. Xem [hợp đồng](../market/MARKET_SIGNALS.md).

### 03C · Sàng lọc trong luồng market.report

Giữ hợp đồng thực thi market.report, phân biệt dữ liệu phân tích mới bằng revision 2 trên từng chuỗi. Nhân viên nghiên cứu áp dụng [quy tắc sàng lọc](../market/03C_PRODUCT_DISCOVERY.md) trên báo giá VN và báo cáo đã duyệt. Cùng yêu cầu quản lý, tools.use, finance.read. Không cấp quyền gọi API ngoài hay tự phê duyệt. [Worker](WORKER_RUNTIME.md) chỉ làm mới danh sách tham chiếu nội bộ khi được bật.
