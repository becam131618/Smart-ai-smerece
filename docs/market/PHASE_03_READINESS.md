# Chuẩn bị giai đoạn 03 · Nguồn và sản phẩm

02E chỉ khảo sát. Chưa gọi sàn để xác nhận dữ liệu, xin quyền API, chấp thuận điều khoản hay triển khai schema sản phẩm. Không dùng số liệu mẫu làm chứng cứ kinh doanh.

## Bản đồ mã nguồn

| Đường dẫn | Dùng lại | Khoảng trống và điều kiện kiểm tra |
|---|---|---|
| studio/lib/discovery.ts | request, discover, rank, manualSource, lọc giá, chống trùng mã, giới hạn phản hồi, mốc lấy dữ liệu | Phân biệt mã hàng, biến thể, người bán, thị trường, giá niêm yết và giá có điều kiện. Không dùng vị trí xếp hạng để suy ra nhu cầu. |
| studio/lib/market-check.ts, studio/scripts/verify.mjs | Kiểm tra từng nguồn, mã, ảnh, giá và tình trạng hàng | Kết quả kiểm tra chỉ có giá trị tại thời điểm quan sát. Theo dõi lần xác minh và mã lỗi riêng. |
| studio/lib/public-listings.ts, market-html.ts | URL tìm kiếm theo sàn, đọc giới hạn, phân tích trang và kiểm tra liên kết | Xử lý cấu trúc đổi, trang chặn hoặc thiếu trường bằng trạng thái không xác minh. Không vượt CAPTCHA hoặc tự thay nguồn. Cần cô lập CPU parser. |
| studio/lib/hunt.ts, studio/lib/rooms.ts | Server Action, hồ sơ nhập tay, chuyển nguồn sang sản phẩm, phân tích nội bộ | Gắn bằng chứng, phiên bản và phạm vi sử dụng. Từ chối nguồn hết hạn trước chuyển giao. |
| server/shopee.mjs, src/shopee.ts, src/ShopeeGateway.tsx | Cổng Shopee cục bộ, phương thức yêu cầu và chẩn đoán | Tách credential từng văn phòng, kiểm tra quyền đối tác, hạn mức, thu hồi khóa và điều kiện lưu dữ liệu. |
| src/discovery.ts, publicMarket.ts, lazadaPage.ts, shopeePage.ts, marketEvidence.ts, marketIdentity.ts | Bộ đọc legacy, nhận diện mã hàng, đối chiếu chứng cứ | Đánh giá quy tắc theo phiên bản. Không nhập dữ liệu trình duyệt làm nguồn tài chính chính thức. |
| src/affiliate.ts, affiliatePicks.ts, shopeeAnalysis.ts, shopeeTracking.ts | So sánh, quy tắc Affiliate, theo dõi | Cần nguồn chính thức cho điều kiện, chuyển đổi, đối soát và hoa hồng thực nhận. Không tự sinh link. |
| studio/lib/execution.ts, capabilities.ts, operations.ts, studio/worker.mjs, studio/db/023.sql–025.sql | Danh mục đóng, hợp đồng v1, quyền, nguồn, điểm duyệt và kiểm soát lượt | draft.market và draft.source hiện đọc hồ sơ nhập sẵn. Chưa có công cụ worker truy vấn sàn thật. Không tự thêm loại E vào danh sách chạy nền. |

Các ca studio/tests/sources.check.mjs, market-check.check.mjs, market-html.check.mjs và market-fixture.mjs kiểm tra bộ đọc, lỗi và dữ liệu giả. Kiểm thử legacy nằm cạnh mã nguồn, ví dụ src/publicMarket.test.ts và marketEvidence.test.ts. Không xác nhận độ sẵn sàng của bất kỳ sàn nào từ các ca này.

## Nguồn dự kiến và quy tắc tiếp nhận

| Nguồn | Đường hiện có | Điều kiện trước khi lấy dữ liệu thật |
|---|---|---|
| Hồ sơ do người dùng cung cấp | Nhập tay | Kiểm tra quyền sử dụng và ngày hiệu lực. Giữ nhãn người cung cấp, cần đối chiếu độc lập. |
| Tiki | Đọc JSON danh sách và đối chiếu trang chi tiết | Kiểm tra quyền truy cập, điều khoản API, trường được phép lưu và tần suất. Endpoint có thể đổi hoặc đóng. |
| Shopee Affiliate | Gateway loopback, paired theo đúng văn phòng, origin và token máy chủ | Chỉ dùng với quyền đối tác hợp lệ. Kiểm tra quốc gia, chiến dịch, hạn mức, tỷ lệ theo ngành và điều kiện loại trừ. |
| Shopee công khai, Lazada | Bộ đọc HTML công khai có giới hạn | Cần rà soát điều khoản, robots, quyền tái sử dụng văn bản và ảnh. Nếu không được phép thì dừng, ưu tiên API được cấp phép. Chưa có xác nhận API Affiliate Lazada hoạt động. |

Không coi khả năng đọc HTTP là giấy phép khai thác. Trước pilot cần xác nhận nguồn, mục đích, lưu trữ, xuất dữ liệu, quyền riêng tư và chi phí với chủ dự án. Chi phí tháng dự kiến bằng phí quyền truy cập + số yêu cầu tính phí × đơn giá + dung lượng bằng chứng và backup × giá lưu trữ + CPU, mạng và công bảo trì. Chưa có báo giá xác minh.

## Hợp đồng đề xuất product-observation v1

| Nhóm | Trường | Kiểm tra |
|---|---|---|
| Phạm vi | office_id, internal_id, schema_version, revision | UUID do server quản lý, FK cùng văn phòng, RLS, sửa tạo phiên bản mới |
| Định danh nguồn | source, external_product_id, variant_id, seller_id, source_url | Mã nguồn là chuỗi giữ số 0 đầu. Chỉ URL HTTPS đã kiểm theo sàn, bỏ token và truy vết nhạy cảm. Không gộp theo tên |
| Mô tả | name, category, supplier | Văn bản giới hạn, nguồn không phải chỉ thị. Phân biệt sàn, gian hàng, nhà cung cấp |
| Chào bán | price, currency, price_conditions, verified_stock | Số nguyên đơn vị tiền nhỏ nhất, mã ISO, điều kiện voucher, giá theo biến thể. Tồn kho chưa xác minh là null |
| Hiệu quả | verified_sales, sales_window, rating, rating_scale, review_count | Ghi rõ kỳ đo và loại chỉ số. Không đổi số đánh giá thành lượt bán hoặc dùng một giá để suy ra xu hướng |
| Affiliate | commission_rate, commission_basis, terms, valid_until | Có chứng cứ, điều kiện, thời hạn. Thiếu chứng cứ giữ null. Không ghi dự kiến vào ledger |
| Xác minh | collected_at, verified_at, verification_status, missing_fields, evidence, use_limits | UTC, trạng thái supplied, observed, verified, stale, disputed hoặc fixture. Chứng cứ tối thiểu gồm tham chiếu hợp lệ, thời điểm và phiên bản bộ đọc. Chỉ giữ bản chụp khi được phép |
| Bàn giao | goal_id, step_id, run_id, source_revision, approved_by, approved_at | Tham chiếu v1 được duyệt, kiểm tra lại quyền, cùng tenant và đúng phiên bản. Đổi giá, nguồn hoặc điều kiện phải duyệt lại |

Dùng null cho dữ liệu chưa biết, phân biệt với giá trị 0 đã xác minh. Giữ từng lần quan sát riêng, phát hiện bản trùng theo văn phòng, nguồn, mã, biến thể, người bán và mốc thu thập. Không ghép trường mâu thuẫn. Gắn cờ để người dùng đối chiếu. Không chuyển bằng chứng thô hoặc hồ sơ tài chính vào prompt.

## Quyền đề xuất cho 03A

- market, source chỉ cần thuộc tính công khai đã xác định phạm vi. Giá niêm yết và tỷ lệ công khai khác với báo giá riêng, điều kiện đối tác hoặc giá nhập thương lượng.
- analysis, report cần giá vốn, phí, chi quảng cáo và lợi nhuận dự kiến nếu tính hiệu quả. Không cần cấp quyền ghi sổ. Đọc ledger cần quyền tài chính riêng theo chính sách hiện hành.
- strategy, content, calendar, sales chỉ nên nhận bản tóm tắt đã duyệt, không có vốn nội bộ hoặc danh sách khách. Nếu cần khách hàng phải có mục đích hợp lệ, giảm dữ liệu định danh và kiểm tra quyền cụ thể.
- Thiết kế website dùng hợp đồng riêng. Bí mật tích hợp chỉ ở máy chủ.

Hiện mọi bước kinh doanh nhận lại cùng payload có thể chứa vốn và ngân sách. RLS của execution_runs áp dụng theo dòng. Bỏ finance.read ở một bước lúc này có thể làm lộ cả hồ sơ. Giữ chính sách hiện hành cho đến khi kiểm chứng projection chỉ chứa trường công khai ở RPC, lịch sử, RSC, cache, worker và bàn giao sau khi hạ quyền.

Đề xuất 03A thử nhập và đối chiếu một nguồn hợp pháp có quyền rõ ràng, ưu tiên hồ sơ tự cung cấp, kiểm tra sai nguồn, thiếu trường, trùng, hết hạn, đổi giá, xung đột, cách ly tenant và thu hồi quyền. Chỉ mở nguồn ngoài sau phê duyệt riêng.

## Đối chiếu lại khi triển khai 03A

| Chức năng, tệp | Dùng lại | Nâng cấp, phần không phù hợp và rủi ro | Ca kiểm tra |
|---|---|---|---|
| studio/lib/discovery.ts, market-check.ts, hunt.ts | Trường keyword, cách kiểm tra nguồn, kiểm tra quyền hai lần ngoài giao dịch mạng | Không đi qua rank hoặc nominate cho giá ngoại tệ. Kết quả tổng hợp dễ mất điều kiện giá | sources.check, market-check.check, observations.check |
| studio/lib/public-listings.ts, market-html.ts | readBounded, checkStructure | Không thực thi HTML, không nhận URL từ bên ngoài. Giữ parser HTML khỏi worker | market-html.check, observations.check |
| studio/lib/rooms.ts, execution.ts, capabilities.ts, operations.ts, studio/worker.mjs | Trang nghiệp vụ, vai trò, duyệt, hạn mức và bàn giao v1 | Không đưa báo giá thiếu vốn vào draft.analysis, không cho AI đọc bằng chứng hoặc truy vấn mạng | operations.check, queue.check, prices-browser |
| server/shopee.mjs, src/shopee.ts, src/ShopeeGateway.tsx | Tách gateway và mã sản phẩm, định danh người bán | Không sao chép token và cơ chế ghép nối legacy vào trình duyệt Studio. Cần quyền đối tác | Kiểm thử server và Vite |
| src/discovery.ts, publicMarket.ts, lazadaPage.ts, shopeePage.ts, marketEvidence.ts, marketIdentity.ts | Đối chiếu ID, bằng chứng và lọc chào bán | Không dùng tên làm khóa, không nhập toàn bộ trang hoặc tin giá thẻ rẻ nhất | src/publicMarket.test.ts, src/marketEvidence.test.ts và bộ legacy |
| src/affiliate.ts, affiliatePicks.ts, shopeeAnalysis.ts, shopeeTracking.ts | Phân tách tỷ lệ dự kiến và chuyển đổi | Không tạo tracking, không coi đề xuất hay biến động bộ đếm là doanh số thật | Bộ Vite, không gọi tài khoản Affiliate |

Kết quả [03A](../reports/03A.md) dùng dữ liệu quốc tế. Chưa xác nhận nhu cầu ở Việt Nam. Đề xuất trước đây dùng đơn vị tiền nhỏ nhất dành cho tính toán giao dịch. Quan sát hiện lưu số thập phân theo đơn vị tiền nguồn để đối chiếu, chưa chuyển sang sổ.

## 03B

Đã có [hợp đồng tín hiệu](MARKET_SIGNALS.md), [so sánh cùng kỳ](TREND_ANALYSIS.md) và [sàng lọc](OPPORTUNITY_SCORING.md). Chỉ chuyển câu hỏi nghiên cứu đã duyệt sang Nguồn hàng. Chưa có chuỗi nhu cầu mua hiện hành tại VN, quyền API sàn, giá vốn hoặc xác minh Affiliate. Giữ ngoại lệ 03A. Chưa triển khai 03C.
