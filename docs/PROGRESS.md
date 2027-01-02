# AI Business Studio

## 03A · Nền tảng quan sát giá

Đã thử Open Prices, báo giá thủ công, migration 026, lịch sử và bàn giao market sang source trong lab. [Báo cáo](reports/03A.md) ghi phạm vi kiểm chứng. Chưa nghiệm thu nguồn hàng tại Việt Nam hoặc năng lực AI độc lập. Chờ chủ dự án quyết định. Chưa triển khai 03B.

## 02E · Nghiệm thu kỹ thuật giai đoạn 02

Đã thử điều phối nhiều văn phòng, giới hạn lịch sử, khôi phục vật lý và logic. Migration 025 khóa worker và vô hiệu phiên cũ sau khởi động lại PostgreSQL. [Báo cáo](reports/02E.md) và [ma trận](ai/PHASE_02_ACCEPTANCE.md) phân biệt kiểm thử thực tế với dữ liệu mẫu. Chờ chủ dự án nghiệm thu. Chưa nghiệm thu AI tự chủ, nội dung AI hoặc production. Chưa triển khai 03.

## 02D · Điều phối có kiểm soát

Sau nghiệm thu kỹ thuật có điều kiện 02C.2, đã triển khai và thử worker Node, hàng đợi PostgreSQL 024 và lịch sử có phân trang trong lab. Cả hai tuyến kinh doanh chạy công cụ nội bộ với mẫu thử, website dừng trước triển khai. Giữ duyệt thủ công, không giao quyền tự chủ cho AI. [Báo cáo](reports/02D.md) và [hướng dẫn](ai/WORKER_RUNTIME.md). Chờ chủ dự án nghiệm thu.

## 02B · Đề xuất bằng Ollama trong lab

Chủ dự án đã nghiệm thu có điều kiện 02A. Đã kết nối Qwen2.5 0.5B cục bộ với Studio, lưu bản nháp có kiểm soát và giữ bước duyệt riêng. [Báo cáo 02B](reports/02B.md) phân biệt đầu ra thật, gợi ý bằng quy tắc và năm mục tiêu không gửi đi. Hạn chế chính là chất lượng phân loại độc lập. Giữ các điều kiện phát hành giai đoạn 01. Chờ nghiệm thu.

## 02A · Điều phối mục tiêu

Chủ dự án nghiệm thu có điều kiện 01E trong lab và mở giai đoạn 02. [Báo cáo 02A](reports/02A.md) mô tả hai mẫu kế hoạch tách biệt, migration 020, chuyển giao bản duyệt, kiểm thử phân quyền, phục hồi và ngoại lệ. Lập kế hoạch theo quy tắc, thực hiện thủ công hoặc bằng mẫu thử. Đạt 146 Studio + 382 Vite + 12 server trong lab. Có một advisory Moderate ở dependency phát triển. Giữ các điều kiện phát hành. Chờ nghiệm thu, chưa triển khai 02B.

## 01E · Nghiệm thu nền móng

Chủ dự án đã nghiệm thu có điều kiện 01D. Nền b87a034. [Báo cáo 01E](reports/01E.md) ghi nhận migration 019 bảo vệ trường chưa phân loại, 533 ca tự động, 30 tổ hợp Chromium, HTTPS, hai phiên và phục hồi lab. [Cài đặt](SETUP.md) và [triển khai lab](DEPLOYMENT.md). Giữ các điều kiện phát hành. Chờ chủ dự án nghiệm thu, chưa triển khai 02.

## 01D.4 · Hoàn tất diễn tập phục hồi

Từ d72cfce, bổ sung 018, siết quyền đọc audit và JSONB, kiểm chứng chặn hai cặp lệch mốc, xoay khóa, thu hồi khi gián đoạn và đăng nhập lại bằng Chromium trên bản phục hồi rồi local. 532 kiểm thử tự động đạt. Xem [kết quả và giới hạn](reports/01D.4.md). Giữ release gate production. Chờ chủ dự án nghiệm thu.

## 01D.4 · Cập nhật thử nghiệm

Nghiệm thu có điều kiện 01D.3, giữ ngoại lệ. [01D.4](reports/01D.4.md) triển khai trong lab, còn điều kiện chặn. Chưa chuyển 01E.

## 01D.3 · Thử xác thực, bàn giao từng phần

Chủ dự án nghiệm thu kỹ thuật 01D.2 trong môi trường thử và bảo lưu ngoại lệ. [Kết quả](reports/01D.3.md) gồm migration 016, GoTrue và Mailpit cục bộ, ánh xạ và thu hồi. Chưa chuyển production. Chờ nghiệm thu.

## 01D.2 · Thành viên đa văn phòng — đã nghiệm thu kỹ thuật

- Nền c8a2bda. Chủ dự án chấp nhận kỹ thuật 01D.1 trong phạm vi thử, bảo lưu ngoại lệ.
- Thêm 015, quyền tài chính, giới hạn đọc theo thành viên, chọn văn phòng theo phiên, quản lý thành viên, giao/nộp kết quả, khóa tài khoản và chống ghi đè hạn mức. Chỉ chuyển dữ liệu giả lập.
- [Báo cáo](reports/01D.2.md) · [Bằng chứng](reports/01D.2/). Chưa chuyển production hoặc bắt đầu 01D.3.

## 01D.1 · Dữ liệu, xác thực và quyền — đã nghiệm thu kỹ thuật

- Nền 255f199. Chủ dự án nghiệm thu kỹ thuật 01C và 01C.1, giữ các ngoại lệ. Bổ sung kiểm thử PostgreSQL ba văn phòng, hai phiên Chromium và diễn tập khôi phục. Dọn phiên đăng nhập bị từ chối ở văn phòng khóa.
- [Kết quả và các giới hạn](reports/01D.1.md). Không đổi schema, chính sách quyền hay định danh. Chưa triển khai 01D.2.

## 01C.1 · Bảo mật phụ thuộc — đã nghiệm thu kỹ thuật

- Từ 270e016, nâng htmlparser2 lên 12.0.0 và domutils lên 4.1.2. Audit giảm từ 2 High và 4 Moderate xuống 0. Giới hạn xử lý HTML, bổ sung 5 kiểm thử và kiểm tra audit trong CI.
- Local đạt 522/522, Chromium và khôi phục 517/517. Giữ ESLint Studio 9 do peer plugin. [Báo cáo và bằng chứng](reports/01C.1.md). Chưa chuyển 01D.

## 01C · Nền tảng frontend và quản lý phụ thuộc — đã nghiệm thu kỹ thuật

- Nền bdc2208 trên studio/09-tools. Chủ dự án đã nghiệm thu kỹ thuật 01B theo UI_SPEC với các ngoại lệ trong báo cáo.
- Chuyển hai package hiện có sang pnpm 11.25.0 và một khóa chung. Tái sử dụng PrimaryButton, giữ token và logic 01B. Cập nhật CI, [hướng dẫn](PACKAGES.md) và [khôi phục](ROLLBACK_01C.md).
- Local đạt 517 bài và Chromium trên cả npm khôi phục và pnpm. [Báo cáo và 12 ảnh](reports/01C.md) ghi sáu cảnh báo domutils còn mở và phân biệt CI GitHub với kiểm thử local. Chưa sang 01D.

## 01B · Chuẩn hóa giao diện — đã nghiệm thu kỹ thuật

- Chủ dự án đã nghiệm thu 01A trong phạm vi thử nghiệm. Nền `794bd825edadb8ee251acce40bc9beed9a917d18` trên `studio/09-tools`.
- Đồng bộ ba cổng, mặc định tối, lưu lựa chọn sáng, sidebar 252 px, bốn nhóm và 15 mục, bảo toàn URL cũ. Chín khối tổng quan dùng dữ liệu được phép đọc, giao việc bằng cơ chế hiện có.
- Lint, typecheck, build, 123 kiểm thử Studio, 382 Vite, 12 server và Chromium đạt. [Báo cáo 01B và 12 ảnh](reports/01B.md) ghi giới hạn thiết bị giả lập, trạng thái tải toàn trang và dịch vụ ngoài. Chưa có A01 gốc để nghiệm thu đối chiếu. Chưa chuyển sang 01C.

## 01A · Nền móng ứng dụng — đã nghiệm thu trong môi trường thử

- Chủ dự án đã nghiệm thu tài liệu 00C với ngoại lệ thiếu ảnh gốc, kết thúc 00 và cho phép bắt đầu 01. Mốc chờ duyệt 00C trong lịch sử và lộ trình đã được giải quyết. Chưa nghiệm thu giao diện khi chưa đối chiếu A01.
- Nhánh `studio/09-tools`, nền `059046b65a8c6d746657c236f05e801be1875e46`. Sửa Giám đốc chọn nhầm nhiệm vụ khi mã liên kết không hợp lệ. Bổ sung kiểm thử Chromium và RLS trên hai văn phòng.
- Lint, typecheck, build Studio đạt. Từ 118 lên 120 kiểm thử đạt, Chromium đạt ba cổng. Vite đạt lint, 382 test, 12 test server và build. Sàn và Ollama dùng mô phỏng. Xem [báo cáo và sáu ảnh](reports/01A.md) về giới hạn và phương án chuyển đổi. Chưa bắt đầu 01B.

## 00C · Hoàn thiện đặc tả và khóa giao diện — đã nghiệm thu tài liệu, ngoại lệ ảnh gốc

- **Giai đoạn 00** trên `studio/09-tools`, nền `2f34b47a6ff4b08c0d82dfd1a7390a9ee8ea8b0c`. Chủ dự án đã nghiệm thu 00B trong phạm vi năm file.
- Tạo [PRD 1.0 Baseline](PRD.md), [UI_SPEC và wireframe](UI_SPEC.md), [DATABASE](DATABASE.md), [LEGACY_INVENTORY](LEGACY_INVENTORY.md), [ACCEPTANCE_CRITERIA](ACCEPTANCE_CRITERIA.md). Đồng bộ [AGENTS](../AGENTS.md), [kiến trúc](ARCHITECTURE.md), [lộ trình](ROADMAP.md), [kế hoạch tích hợp](INTEGRATION_PLAN.md) và nhật ký này.
- [Danh mục tham chiếu](design-reference/README.md) ghi 20 lượt hình, hai mẫu lặp theo quan sát. Thiếu tệp gốc có thể sao chép vào Git. Không tự thay mẫu.
- Kiểm tra tĩnh các liên kết, đường dẫn kiểm kê, bảng màu, nhóm menu, chín khối, thứ tự 00–10, migration 001–014 và diff tài liệu. Chưa xác minh DB triển khai, giao diện chạy thật hay dịch vụ ngoài. Không chạy migration, thay package, giao diện hoặc mã ứng dụng.
- Dừng chờ nghiệm thu. 01A mới là đề xuất kiểm kê phụ thuộc và lập kế hoạch kiểm chứng nền móng trước chuyển đổi.

## 00B · Quy định phát triển chính thức — đã nghiệm thu

- Dự án **Văn phòng kinh doanh AI** giữ PRD 1.0 Baseline, mục tiêu, giao diện đã duyệt, ba cổng và hai phòng nghiệp vụ độc lập. Giai đoạn hiện tại là 00.
- Nhánh duy nhất dùng để tiếp tục công việc là `studio/09-tools`. Commit nền trước 00B là `9b28d2b1eeb095daf53632970f73506ee4901e62`. Không tạo nhánh hoặc PR theo nhiệm vụ. Chủ dự án xử lý riêng PR #1–#11.
- Cập nhật [AGENTS.md](../AGENTS.md) và nhật ký này. Tạo [kiến trúc](ARCHITECTURE.md), [lộ trình](ROADMAP.md) và [kế hoạch tích hợp](INTEGRATION_PLAN.md). Chỉ thay đổi tài liệu, giữ nguyên mã ứng dụng, dữ liệu và cấu hình.
- Kiểm tra 00B gồm phạm vi năm file, liên kết nội bộ, thứ tự 00–10 và bảo toàn lịch sử. Studio đạt lint, build, 118 kiểm thử và Chromium sáng/tối trên cụm thử riêng. Các kết nối ngoài trong bài thử trình duyệt dùng mô phỏng.
- Các nhiệm vụ sau được sửa trực tiếp phần hiện có theo phạm vi đã duyệt. Dừng sau 00B chờ chủ dự án nghiệm thu. Chưa chuyển sang giai đoạn 01.

**Lịch sử trước 00B** — Các số giai đoạn bên dưới thuộc cách đánh số cũ. Dùng lộ trình trong thư mục docs để đối chiếu với PRD.

## Nền 01B dựng lại
Tại 2bdf11e không tìm thấy nhánh, PR nhiệm vụ 01 hoặc docs/. Theo lựa chọn của chủ dự án, nhánh studio/01b-foundation thay thế phần nền bị thiếu. Không xác nhận tương đương một đặc tả 01B chưa được cung cấp.

Dùng Node 24 và cụm PostgreSQL riêng mới (đã thử 17 với pgcrypto). Trong studio chạy npm ci. Đặt ADMIN_DATABASE_URL của quản trị viên và DATABASE_URL của studio_app cùng trỏ tới cơ sở dữ liệu này, mật khẩu ngẫu nhiên dài ít nhất 16 ký tự. Chạy npm run migrate hai lần để áp dụng và kiểm tra checksum. npm test dùng quản trị viên trong giao dịch rollback trên cơ sở kiểm thử riêng. Xóa biến quản trị trước khi chạy web. Không đưa URL thật vào Git.

Migration 001 tạo mới, không đụng IndexedDB hay định dạng sao lưu Vite. Chưa nhập dữ liệu Vite sang Studio. Sao lưu bằng pg_dump và thử khôi phục trên cụm riêng trước lần nâng cấp sau, giữ cả vai trò studio_app. Không sửa migration đã chạy.

Đã thử cục bộ 6 kiểm thử PostgreSQL gồm ẩn danh, cách ly văn phòng, quyền, hạn mức, lịch sử, khóa phiên. Vite đạt lint, build, 382 kiểm thử và 12 kiểm thử máy chủ.

## 02 · AI Business Studio

[PR nền 01B](https://github.com/becam131618/Smart-ai-smerece/pull/1) đã qua CI. Nhánh studio/02-business-studio dựa trên studio/01b-foundation. Xem xét nền trước, sau đó kiểm tra lại đích PR 02. Không tự merge. Không thay đổi bản Vite hay triển khai lên GitHub Pages. Máy chủ Next.js và PostgreSQL là bắt buộc cho các chức năng riêng tư.

| Khu vực | Hoạt động | Chưa tích hợp |
| --- | --- | --- |
| /storefront | Giới thiệu, quy trình, so sánh gói dự kiến, hỏi đáp, tạo văn phòng, đăng nhập | Thanh toán, xác minh email, khôi phục mật khẩu |
| /office | 16 mục điều hướng. Lưu nhiệm vụ, hạn mức, lịch sử, tạm dừng, tiếp tục và duyệt thủ công từng bước. Xem công việc chung theo công đoạn | 7 vai trò AI mới là danh sách. Chưa tự tìm hàng, phân tích, chạy AI, đăng bài, tư vấn, tạo website, quản lý CRM hoặc tính doanh thu |
| /owner | 13 mục điều hướng. Thống kê từ CSDL, danh sách tài khoản, mở/khóa cả văn phòng, giới hạn nhiệm vụ, nhật ký thay đổi | Chưa đổi vai trò cá nhân, cấu hình gói, AI, API, script, workflow, chi phí, MFA hay thay đổi chính sách bảo mật |

Tìm kiếm dùng lại hàm normalize đã kiểm thử từ src/model.ts, sao chép riêng để không kéo Vite vào Next. Thông báo lấy từ nhiệm vụ mở hoặc nhật ký khi tải trang, chưa đẩy thời gian thực. Trong Giám đốc AI, nhập mục tiêu, ghi nguồn sản phẩm, tự duyệt sản phẩm, duyệt kế hoạch rồi xác nhận kịch bản tư vấn. Không đưa mật khẩu, khóa dịch vụ hay thông tin nhạy cảm vào ghi chú. Chưa có đồng bộ với Vite.

### Chạy thử với PowerShell trên Windows 11

Dùng Node 24 và PostgreSQL riêng đã cài pgcrypto. Tạo cơ sở dữ liệu trống trước, chưa tạo vai trò studio_app. Hai URL PostgreSQL cùng máy chủ, cổng và tên cơ sở dữ liệu. Dùng định dạng postgresql://tên:mật_khẩu@localhost:5432/studio với ký tự đặc biệt được mã hóa URL. Không lưu mật khẩu vào tệp mã nguồn.

```powershell
git fetch origin
git switch studio/02-business-studio
cd studio
npm ci
$env:ADMIN_DATABASE_URL = Read-Host "URL quản trị cụm riêng"
$env:DATABASE_URL = Read-Host "URL studio_app với mật khẩu mới"
npm run migrate
Remove-Item Env:ADMIN_DATABASE_URL
npm run dev
```

Mở http://localhost:3000/storefront và đăng ký. Nếu cần tạo chủ hệ thống, dùng cửa sổ riêng trong studio với ADMIN_DATABASE_URL, STUDIO_OWNER_EMAIL mới và STUDIO_OWNER_PASSWORD ngẫu nhiên 16–128 ký tự cấp qua môi trường an toàn. Chạy npm run owner rồi đóng cửa sổ. Công cụ không nâng quyền tài khoản có sẵn. Không cấp biến quản trị cho tiến trình web. Dùng HTTPS ngoài localhost. Trước khi mở công khai cần giới hạn đăng nhập và đăng ký, xác thực email, MFA, chính sách lưu dữ liệu, giám sát và kiểm thử phục hồi.

### Kiểm tra lại

- Trong studio chạy npm run lint, npm run typecheck, npm run build. npm test cần ADMIN_DATABASE_URL của cụm kiểm thử đã migrate.
- Kiểm tra trình duyệt tạo tài khoản và ghi dữ liệu nên chỉ dùng cụm tạm. Khởi động bản build bằng npm start -- -H 127.0.0.1 -p 3210 với DATABASE_URL. Trong tiến trình kiểm thử riêng, đặt ADMIN_DATABASE_URL cùng cụm, STUDIO_TEST_DB=isolated và CHROME_PATH tới Chrome rồi chạy npm run test:browser. Đặt STUDIO_SHOTS nếu cần lưu ảnh. Xem .github/workflows/studio.yml.
- Ảnh trong [screenshots](screenshots/) là dữ liệu thử nghiệm cô lập, không phải khách hàng hoặc doanh số thực.

Kết quả cục bộ bản 02 đạt lint, TypeScript strict, build, 6 kiểm thử PostgreSQL. Chromium đi qua 29 mục ở 360 px, thử 3 giao diện ở 360, 390, 768, 1440 px sáng và tối, không thấy tràn ngang hoặc lỗi console. Đã thử tạo tài khoản, tìm kiếm, thu gọn, thông báo, tạm dừng, tiếp tục, duyệt 4 công đoạn, chặn sai vai trò, khóa phiên và đăng xuất. Chưa thử Safari trên iPhone thật. Vite đạt lại lint, typecheck, build và 394 kiểm thử, còn cảnh báo đóng gói từ Vite.

## 02B · Phòng nghiệp vụ trên điện thoại

Nhánh studio/02b-workspaces dựa trên [PR 02](https://github.com/becam131618/Smart-ai-smerece/pull/2). Giữ ứng dụng Vite và các nhiệm vụ cũ. Chạy lại npm run migrate trước khi khởi động Next.js. Migration 002 thêm dossier mặc định rỗng và hàm lưu từng phiếu. Đã thử nâng từ 001 có dữ liệu và chạy lại. Sao lưu PostgreSQL trước khi nâng, nếu cần quay về ứng dụng 02 có thể giữ cột bổ sung. Không thay đổi định dạng sao lưu IndexedDB.

1. Tạo nhiệm vụ ở Giám đốc AI. Mở phiếu thị trường hoặc nguồn hàng. Mỗi nhiệm vụ giữ một sản phẩm. Dán liên kết gốc và địa chỉ HTTPS của ảnh công khai từ nguồn tin cậy. Khi hiển thị ảnh, trình duyệt kết nối trực tiếp tới máy chủ ảnh. Chưa tự đọc ảnh từ URL trang sản phẩm.
2. Lưu rồi về Giám đốc để gửi duyệt. Ở Phân tích sản phẩm, tự chấm ba tiêu chí từ 1 đến 5 và ghi rủi ro. Tổng điểm không dự báo doanh số. Quản lý quyết định duyệt.
3. Chuẩn bị chiến lược, chiến dịch, bài viết, lịch, dự toán và trang giới thiệu. Lịch là kế hoạch, chưa tự đăng. Dự toán không ghi nhận chi phí thật. Trang giới thiệu chỉ xem trước.
4. Sau khi duyệt kế hoạch, ghi nhu cầu và soạn hội thoại thử với liên kết nguồn. Chưa gọi chatbot hay gửi tin thật. Xác nhận ở Giám đốc để kết thúc.

Phiếu là tùy chọn, lưu trước khi chuyển phòng. Mỗi loại phiếu chỉ có một bản hiện tại trên mỗi nhiệm vụ. Nhật ký ghi nhận thao tác, không lưu mọi phiên bản nội dung. Quản lý chỉ sửa được ở công đoạn tương ứng, không sửa khi tạm dừng. Vai trò AI và danh sách công cụ chỉ để tổ chức công việc, chưa thực thi hay kết nối sàn. Chủ hệ thống có thêm tổng hợp hạn mức và các trang mô tả dịch vụ chưa cấu hình.

Kết quả 02B tại máy thử nghiệm đạt lint, TypeScript, build, 8 kiểm thử PostgreSQL và 394 kiểm thử Vite/máy chủ. Chromium thử 29 mục, cả 11 loại phiếu sau lưu và tải lại, giao diện sáng/tối ở 360, 390, 768, 1440 px, quy trình duyệt, đăng xuất và thu hồi quyền. Ảnh trong screenshots/02b sử dụng dữ liệu kiểm thử, phản hồi ảnh được Playwright cung cấp tại URL thử nghiệm. Ảnh cuộn dài đặt thanh truy cập nhanh ở cuối để không che nội dung. Chưa xác minh ảnh từ sàn thực tế hay Safari trên iPhone.

## 03 · Tìm và trình duyệt sản phẩm, hỗ trợ soạn nháp

Nhánh studio/03-discovery phụ thuộc [PR 02B](https://github.com/becam131618/Smart-ai-smerece/pull/3). Sao lưu PostgreSQL, chạy npm run migrate trong studio với hai URL như trên rồi gỡ ADMIN_DATABASE_URL khỏi môi trường web. Migration 003 thêm cột discovery có thể trống và hàm ghi kết quả, không thay đổi dữ liệu nhiệm vụ cũ hoặc IndexedDB. Có thể quay về mã 02B với cột bổ sung.

### Sử dụng trên điện thoại

1. Mở Nguồn để tìm mới hoặc chọn nhiệm vụ ở Giám đốc AI rồi bấm Tìm và xếp hạng sản phẩm. Chọn một nguồn và nhập từ khóa, giá tối đa nếu cần. Để trống từ khóa để đọc danh mục 1882 của Tiki hoặc danh sách mặc định từ Shopee. Từ khóa được gửi đến nguồn đã chọn, không chuyển sang nguồn khác khi lỗi.
2. Máy chủ đọc trang đầu, kiểm tra mã, đường dẫn, ảnh HTTPS, lọc trùng và ngân sách. Giữ tối đa 10 đề xuất theo tổng đã bán, đánh giá rồi giá tăng dần. Đây là ảnh chụp số liệu tại thời điểm truy vấn, chưa phải dự báo xu hướng. Giá Shopee là mức thấp nhất. Ảnh do trình duyệt tải trực tiếp từ CDN của sàn.
3. Tìm mới chỉ tạo nhiệm vụ nếu có kết quả. Với nhiệm vụ hiện tại, lần tìm thành công thay báo cáo trước kể cả khi không có kết quả. Lỗi nguồn giữ nguyên báo cáo. Chọn để duyệt thay sản phẩm nháp và chuyển sang bước đánh giá. Phải tự kiểm tra nguồn, phân loại, giá và quyền tiếp thị rồi duyệt ở Giám đốc. Đường dẫn là trang sản phẩm, không gắn mã hoa hồng.
4. Sau khi duyệt, mở Chiến lược marketing hoặc Xưởng sản xuất nội dung. Sau khi duyệt kế hoạch, mở Tư vấn bán hàng. Dùng Soạn theo mẫu, xem trước, chọn Điền vào ô trống rồi kiểm tra và lưu. Có thể dùng mô hình cục bộ khi đã cấu hình. Không gửi tin, xuất bản hay duyệt tự động.

### Nguồn và dịch vụ

- Tiki dùng điểm đọc công khai đã có trong src/discoverySources.ts, không cần khóa. Phụ thuộc quyền truy cập của máy chủ. Lần kiểm tra trực tiếp trong Cloud bị proxy từ chối HTTP 403.
- Shopee Affiliate chỉ dùng dịch vụ đọc có sẵn ở server/gateway.mjs trên cùng máy. Xem [hướng dẫn gateway](../GATEWAY.md). Cấu hình khóa Shopee riêng cho tiến trình gateway, chạy npm run gateway ở gốc kho sau npm ci. Tiến trình Next chỉ cần APP_ORIGIN và PAIR_TOKEN trùng với gateway, cùng STUDIO_SHOPEE_OFFICE là UUID của một văn phòng được cấp quyền. Không đưa khóa Shopee vào Next hoặc các biến NEXT_PUBLIC. Gateway thử nghiệm chưa hỗ trợ nhiều tài khoản Shopee đồng thời. Không cần công khai cổng 4318.
- Nếu đã cài Ollama với mô hình cục bộ, đặt OLLAMA_MODEL cho Next. Mỗi yêu cầu chỉ gửi tên, giá và nhà bán đến dịch vụ 127.0.0.1 cổng 11434. Mặc định không gọi AI. Không tự tải mô hình. Tắt dịch vụ đám mây của Ollama khi triển khai. Trước khi mở rộng cần bổ sung giới hạn tài nguyên, kiểm soát chống lạm dụng và xác thực nhà cung cấp.
- Kiểm thử nguồn dùng phản hồi cô lập, không khẳng định đã kết nối sàn hoặc chạy mô hình thật. Chỉ dùng tests/market-fixture.mjs trong cụm kiểm thử riêng theo CI. Không dùng trình nạp này khi chạy ứng dụng.

Đã chạy migration 003 hai lần trên nền 002, lint, kiểm tra kiểu, build và 13 kiểm thử Studio. Chromium đã kiểm tra lưu và tải lại đề xuất, giữ kết quả khi gặp HTTP 429, chuyển đúng liên kết sang trạng thái chờ duyệt tại 360 px và điền mẫu sau duyệt. Bộ kiểm tra còn đi qua 29 mục và 11 phiếu, 4 kích thước sáng/tối. Vite đạt lại lint, build, 382 kiểm thử và 12 kiểm thử máy chủ. [Ảnh kiểm thử nguồn hàng](screenshots/hunt-03-mobile.png).

## 03B · Kiểm tra nguồn hàng công khai

Nhánh studio/03b-market-check dựa trên [PR 03](https://github.com/becam131618/Smart-ai-smerece/pull/4). Không đổi schema so với 03. Chạy npm ci trong studio để cập nhật bộ đọc HTML và công cụ kiểm tra ảnh.

Trong văn phòng, vào **Nguồn**, chọn **Shopee công khai** hoặc **Lazada**, nhập từ khóa rồi bấm **Tìm và xếp hạng**. Hai lựa chọn này đọc trang tìm kiếm công khai từ máy chủ, không gửi cookie, không đăng nhập, không dùng khóa Affiliate và không chạy JavaScript của trang. Bộ đọc chỉ chấp nhận sản phẩm có liên kết khớp sàn và mã, ảnh HTTPS từ miền nguồn, giá hợp lệ. Đọc JSON-LD và dữ liệu JSON nhúng của Lazada nếu có. Không suy ra lượt bán từ số đánh giá. Nếu sàn yêu cầu đăng nhập, chuyển hướng, giới hạn truy cập hoặc chỉ hiện sản phẩm sau khi chạy JavaScript, Studio báo lỗi và giữ báo cáo cũ. **Shopee Affiliate** vẫn là lựa chọn riêng, cần ghép nối cho văn phòng cụ thể.

### Nghiệm thu trực tiếp

Chạy từ studio với Node 24 bản cập nhật mới và mạng có quyền truy cập ba sàn.

```sh
npm run check:markets -- "tai nghe"
```

Lệnh này gửi từ khóa tới cả ba nguồn công khai, không dùng tài khoản, không ghi PostgreSQL, không sử dụng bộ dữ liệu kiểm thử. Kiểm tra đề xuất đầu tiên của từng nguồn, đối chiếu mã và giá trên trang chi tiết rồi tải và giải mã ảnh. Không theo chuyển hướng. Mỗi nguồn có kết quả riêng, lệnh trả mã lỗi khi bất kỳ nguồn nào chưa đạt. Kết quả chỉ có giá trị cho truy vấn và thời điểm kiểm tra. Trong ứng dụng, thao tác tìm chỉ truy vấn sàn đã chọn. Người dùng vẫn cần đối chiếu phân loại, giá, hàng tồn và hoa hồng trước khi duyệt.

Tại Cloud, yêu cầu đọc cả ba tên miền đều bị proxy từ chối khi mở kết nối (HTTP 403). Chưa xác nhận được sản phẩm thật. Cần cấp quyền cho shopee.vn, www.lazada.vn, tiki.vn và tên miền ảnh thực sự được nguồn trả về. Nếu có mã sản phẩm nhưng chưa đối chiếu được chi tiết hoặc giải mã ảnh, chưa tính là đạt. CI dùng trang mô phỏng tách biệt, không thay thế kiểm tra trực tiếp.

Đã chạy lint, typecheck, build, 17 kiểm thử Studio và 394 kiểm thử hồi quy Vite/máy chủ. Bài kiểm tra trình duyệt dùng dữ liệu cô lập để thử cả ba nguồn ở 360 px, thao tác lại sau lỗi, kiểm tra đường dẫn sau tải lại và dừng ở bước chờ duyệt. Tách biệt hoàn toàn kiểm thử này với lệnh check:markets.

### 03B · Đối chiếu Tiki khi JSON-LD thiếu spid

Nếu URL trong JSON-LD thiếu spid, công cụ check:markets đọc thêm dữ liệu sản phẩm đang xem trong __NEXT_DATA__. Mã sản phẩm phải khớp đường dẫn, current_seller.product_id phải khớp spid từ tìm kiếm và cả giá sản phẩm, giá nhà bán lẫn giá JSON-LD phải khớp giá tìm kiếm. Không dùng dữ liệu đánh giá hay sản phẩm liên quan. Nếu URL có spid khác, vẫn từ chối.

Lần kiểm tra tiếp theo với “tai nghe” xác nhận Tiki TK-272420799-272420800, 434.000 đồng, ảnh 280×280. Với “chuột máy tính”, trang chi tiết thiếu dữ liệu có cấu trúc hợp lệ. Shopee không đọc được phản hồi và Lazada thiếu dữ liệu công khai khi tìm cả hai từ khóa. Chưa nghiệm thu toàn bộ ba sàn.

### 03B · Phân biệt hết hàng và trang kiểm tra truy cập

Kiểm tra lại đề xuất đầu tiên trên Tiki xác nhận “tai nghe” (TK-272420799-272420800, 434.000 đồng) và “bàn phím” (TK-275197306-276390027, 470.000 đồng), cả hai ảnh 280×280. Với “chuột máy tính”, trang MK500 (275216729) báo hết hàng trong cả JSON-LD và dữ liệu sản phẩm. Công cụ báo hết hàng khi mã khớp và vẫn trả lỗi, không chuyển sang sản phẩm khác.

Cả ba truy vấn Lazada nhận trang kiểm tra truy cập HTTP 200, nay được phân loại là từ chối truy cập. Shopee vẫn không đọc được phản hồi. Chưa đạt nghiệm thu ba nguồn. Lint, typecheck, build và 19 kiểm thử Studio đạt sau hai lượt migrate trên cụm PostgreSQL tạm.

### 03B · Kiểm tra riêng Shopee Affiliate

Trong studio chạy `npm run check:affiliate -- "tai nghe"` trên cùng máy với gateway. Xem [GATEWAY.md](../GATEWAY.md) để cấu hình gateway tại 127.0.0.1:4318. Chỉ gateway nhận SHOPEE_APP_ID và SHOPEE_APP_SECRET. Tiến trình kiểm tra cần APP_ORIGIN và PAIR_TOKEN trùng gateway cùng STUDIO_SHOPEE_OFFICE của văn phòng đã được cấp quyền. Không gửi khóa qua chat hoặc lưu vào Git.

Lệnh tìm ưu đãi, lấy đề xuất đầu tiên, truy vấn lại qua cùng API bằng shopId và itemId, đối chiếu giá tối thiểu và giải mã ảnh của đề xuất. Hai truy vấn dùng hạn mức API. Không kiểm tra giá thanh toán, tồn kho hoặc hoa hồng. Lệnh check:markets vẫn chỉ dùng ba nguồn công khai.

Lần chạy Cloud thiếu cấu hình ghép nối nên chưa truy vấn được Affiliate thật. Kiểm thử mô phỏng kiểm tra mã shop, sản phẩm, giá, số kết quả và việc tách mã ghép nối khỏi yêu cầu ảnh. [Lazada Open Platform](https://open.lazada.com/apps/doc/doc.htm?nodeId=10777) trả trang đăng nhập trong môi trường này. Chưa xác minh API tìm ưu đãi theo từ khóa và phạm vi quyền tại Việt Nam, chưa tích hợp API Lazada.

### 03B · Nhập tay từ liên kết và lọc tồn kho Tiki

Quản lý mở **Nguồn → Nhập thủ công từ Shopee hoặc Lazada** khi chưa chọn nhiệm vụ. Nếu đang xem nhiệm vụ, chọn **Tìm cho nhiệm vụ mới**. Dán URL HTTPS đầy đủ từ trang sản phẩm (không dùng liên kết rút gọn), nhập tên, nhà bán, giá nguyên dương bằng đồng và URL ảnh HTTPS từ cùng sàn. Chọn **Tạo nhiệm vụ nháp**. Mỗi lần lưu thành công dùng một nhiệm vụ trong hạn mức. Studio tạo nhiệm vụ và lưu phiếu cùng giao dịch, không ghi đè nhiệm vụ cũ.

Studio lấy mã từ đường dẫn và loại bỏ chuỗi truy vấn và phần sau dấu #. Trình duyệt tải ảnh từ nguồn. Thông tin nhập tay chưa được xác minh qua API. Đối chiếu lại phân loại, giá, tồn kho và quyền tiếp thị trước khi trình duyệt ở Giám đốc AI. Không thay đổi schema.

Tìm Tiki bỏ qua kết quả có inventory_status bằng out_of_stock ngay trong phản hồi tìm kiếm. Khi tìm kiếm thiếu trạng thái hoặc khác trang chi tiết, vẫn cần mở trang gốc để kiểm tra trước khi chọn.

Đạt lint, typecheck, build và 22 kiểm thử với PostgreSQL tạm. Chromium 360 px dùng dữ liệu mô phỏng cho cả hai sàn, thử từ chối sai miền, sửa và lưu, tải lại đúng giá và liên kết ở trạng thái nháp. Truy vấn thật “chuột máy tính” vẫn gặp hàng hết ở trang chi tiết.

### 03B · Kiểm tra đề xuất Tiki trước khi trình duyệt

Trong **Nguồn**, ở từng đề xuất Tiki, chọn **Kiểm tra giá, ảnh và tồn kho**. Máy chủ kiểm tra quyền quản lý, nhiệm vụ chưa tạm dừng ở bước tìm nguồn và phiên bản báo cáo. Máy chủ lấy sản phẩm từ báo cáo đã lưu, kiểm tra lại mã và miền trước khi tải trang chi tiết và giải mã ảnh của đề xuất. Nếu giá thay đổi, hãy tìm lại để cập nhật báo cáo.

Chỉ báo còn hàng khi trạng thái sản phẩm là available và đối chiếu được mã cùng giá. Nếu thiếu dữ liệu tồn kho, hãy kiểm tra trực tiếp trên Tiki. Khi báo hết hàng, giao diện ẩn nút chọn cho lần kiểm tra đó. Kết quả chỉ hiện tạm thời, không lưu vào PostgreSQL, không tự trình duyệt và không bắt buộc kiểm tra để chọn. Tải lại trang sẽ xóa kết quả kiểm tra. Không thay đổi schema.

Thử hàm đối chiếu với phản hồi thật cho “tai nghe” và “bàn phím” thấy còn hàng, giá lần lượt 434.000 và 470.000 đồng, ảnh 280×280. Trang chi tiết “chuột máy tính” báo hết hàng.

Đạt lint, typecheck, build, 23 kiểm thử Studio và bộ kiểm thử Chromium. Thao tác kiểm tra Tiki ở 360 px dùng phản hồi mô phỏng trên cụm riêng.

### 03B · Lịch sử Tiki và chặn sản phẩm hết hàng (004)

Thay thế cơ chế hiển thị tạm thời ở trên. Mỗi lần kiểm tra đã lưu ghi thời gian, mã đề xuất, giá trong báo cáo, kết quả đối chiếu và tình trạng tồn kho vào lịch sử nhiệm vụ. Xem **Lịch sử kiểm tra** dưới đề xuất hoặc **Lịch sử nhiệm vụ** ở Giám đốc AI. Giá đã lưu là giá tại lần tìm, không phải giá mới khi hệ thống báo chênh lệch. Hãy tìm lại nếu giá thay đổi.

Trong cùng nhiệm vụ, khi Tiki báo hết hàng, giao diện và PostgreSQL chặn trình duyệt mã đó kể cả sau tải lại hoặc tìm lại. Lỗi mạng hoặc chưa rõ tồn kho không gỡ chặn. Chỉ kết quả kiểm tra thành công báo còn hàng cho cùng mã mới gỡ chặn. Kiểm tra vẫn tùy chọn với mã chưa từng bị chặn. Mỗi lần lưu tăng phiên bản nhiệm vụ, vì vậy tab khác cần tải lại.

Trước khi nâng cấp, sao lưu PostgreSQL cùng vai trò và thử phục hồi trên cụm riêng. Chạy npm run migrate trong studio trước khi khởi động ứng dụng mới. Migration 004 thêm hàm ghi lịch sử và trigger kiểm tra khi chuyển từ bước tìm nguồn sang đánh giá, không sửa dữ liệu cũ hay IndexedDB. Nếu quay về ứng dụng 003, giữ 004 để duy trì chặn, phiên bản cũ không hỗ trợ gỡ chặn qua giao diện. Muốn phục hồi nguyên trạng 003 cần dùng bản sao trước nâng cấp trên cụm riêng và đối chiếu các thay đổi phát sinh.

Đã thử khôi phục bản sao cụm 003 có dữ liệu, chạy migrate hai lần và đối chiếu nhiệm vụ, lịch sử, báo cáo. Đạt lint, typecheck, build, 24 kiểm thử Studio. Chromium dùng dữ liệu mô phỏng ở 360 px để kiểm tra hết hàng, tải lại, xác nhận còn hàng, tải lại lịch sử hai lần kiểm tra và trình duyệt.

### 03B · So sánh sản phẩm trong một lần tìm

Trong **Nguồn**, mở **So sánh sản phẩm** khi báo cáo có ít nhất hai đề xuất. Bảng hiển thị tối đa 10 sản phẩm của cùng nguồn, gồm tên, nhà bán, mã, giá đã lưu, lượt bán, đánh giá và tồn kho. Chọn tên để chuyển đến thẻ sản phẩm. Ở màn hình hẹp, mỗi dòng được trình bày thành hai cột số liệu. Sắp xếp bảng không thay đổi báo cáo, thứ tự thẻ hay quyết định duyệt. Tải lại sẽ trở về thứ tự đề xuất.

Giá Shopee Affiliate là giá thấp nhất. Dữ liệu chưa có được phân biệt với số 0. Với Tiki, bảng dùng lịch sử của đúng mã trong nhiệm vụ và hiển thị thời gian xác nhận theo giờ Việt Nam. Nếu lần kiểm tra mới nhất chưa rõ, bảng giữ chặn khi lần xác nhận trước báo hết hàng. Chọn ưu tiên còn hàng để đưa các mã đã xác nhận còn hàng lên đầu và mã hết hàng xuống cuối. Bảng không tự gọi sàn, không so sánh giữa các nhiệm vụ, không cần migration mới sau 004.

Đạt lint, typecheck, build, 25 kiểm thử Studio. Chromium dùng dữ liệu mô phỏng kiểm tra bảng ở 360 và 1440 px, sáng và tối, bốn lựa chọn sắp xếp, chuyển đến thẻ và cập nhật trạng thái sau tải lại.

### 03B · Tính lợi nhuận dự kiến

Trong **Nguồn**, mở **Tính lợi nhuận dự kiến** trên thẻ đề xuất. Giá bán mặc định lấy từ báo cáo, có thể chỉnh để thử phương án khác. Shopee Affiliate mặc định dùng tiếp thị liên kết. Các nguồn còn lại mặc định tự bán. Nhập tỷ lệ thực tế theo thỏa thuận của bạn, Studio không tự lấy phí hoặc hoa hồng. Mỗi đơn thành công được tính một sản phẩm.

- Tự bán tính lãi mỗi đơn trước quảng cáo bằng giá bán trừ giá vốn, phí sàn và chi phí khác mỗi đơn.
- Tiếp thị liên kết tính hoa hồng trên giá bán rồi trừ chi phí khác mỗi đơn. Không tính cả giá bán vào thu nhập. Phí và hoa hồng được làm tròn đến đồng theo từng đơn.
- Lợi nhuận dự kiến bằng lãi mỗi đơn trước quảng cáo nhân số đơn thành công rồi trừ tổng quảng cáo. Khi lãi mỗi đơn dương, số đơn tối thiểu để bù chi phí là tổng quảng cáo chia lãi mỗi đơn và làm tròn lên. Ngân sách quảng cáo tối đa để không lỗ tính theo số đơn đã nhập.

Ví dụ mô phỏng với giá bán 300.000 đồng, vốn 200.000 đồng, phí 10%, chi phí khác 10.000 đồng mỗi đơn, tổng quảng cáo 150.000 đồng. Cần ít nhất 3 đơn để bù chi phí. Bán 4 đơn dự kiến lãi 90.000 đồng.

Chỉ tính các khoản đã nhập. Cần tự dự trù thuế, vận chuyển, hoàn trả và khoản phát sinh nếu có. Số liệu tính tại trình duyệt, mất khi tải lại hoặc thay báo cáo. Không thay đổi giá nguồn, ghi nhận doanh thu, tạo đơn hay tự duyệt. Không cần migration mới sau 004.

Đạt lint, typecheck, build và 29 kiểm thử Studio. Chromium 360 px thử chuyển từ tự bán sang tiếp thị liên kết, tính lãi, lỗ, số đơn hòa vốn và đặt lại trên dữ liệu mô phỏng ở hai chế độ sáng tối.

### 03B · Lưu và so sánh phương án lợi nhuận (005)

Thay đổi cách lưu của mục trên. Trong **Nguồn**, mở **Tính lợi nhuận dự kiến**, nhập số liệu rồi chọn **Lưu phương án**. Quản lý có thể lưu khi nhiệm vụ đang tìm nguồn và chưa tạm dừng. Mỗi nhiệm vụ giữ một phương án mới nhất cho từng nguồn và mã sản phẩm. Lưu lại thay thế phương án cũ và tăng phiên bản nhiệm vụ. Nhật ký ghi thao tác và mã, không lưu các phiên bản chi phí trước. **Đặt lại** phục hồi phương án đã lưu hoặc giá trị ban đầu khi chưa lưu. Thay đổi chưa lưu mất khi tải lại.

Tìm lại cùng mã trên cùng nguồn sẽ hiện lại phương án. Giá dự tính giữ nguyên khi giá báo cáo thay đổi. Kiểm tra cảnh báo giá trước khi lưu lại. Trong **So sánh sản phẩm**, chọn **Lợi nhuận cao nhất** để xếp tổng lãi dự kiến giảm dần, kể cả số âm, sau đó đến sản phẩm chưa lưu. Bảng hiển thị hình thức, số đơn và giá tính. Để so sánh công bằng hãy dùng cùng số đơn và cùng phạm vi chi phí. Số liệu chỉ dùng để lập kế hoạch, không ghi nhận doanh thu hoặc tự duyệt.

Trước khi nâng cấp, sao lưu PostgreSQL và vai trò rồi thử khôi phục trên cụm riêng. Chạy npm run migrate trong studio trước khi dùng bản mới. Migration 005 thêm cột plans mặc định rỗng và hàm lưu, không sửa các báo cáo hoặc định dạng IndexedDB cũ. Có thể chạy lại bản 004 và giữ nguyên cột mới, bản cũ không hiển thị phương án. Đã thử khôi phục cụm 004 có nhiệm vụ mẫu, nâng lên 005 hai lượt và đối chiếu tiêu đề, lịch sử, báo cáo cũ.

Đạt lint, typecheck, build và 31 kiểm thử Studio. Chromium 360 px dùng dữ liệu mô phỏng để lưu, tải lại phương án tiếp thị liên kết, xếp phương án lỗ trước sản phẩm chưa lưu và khôi phục số liệu bằng Đặt lại.

### 03B · Điểm cơ hội kinh doanh

Trong **Nguồn**, mở **Điểm cơ hội** ở từng thẻ để xem lý do. Khi có từ hai đề xuất, chọn **So sánh sản phẩm → Điểm cơ hội cao nhất**. Điểm được tính lại từ phương án đã lưu, số liệu lần tìm và lịch sử Tiki. Việc sắp xếp chỉ đổi vị trí trong bảng. Không tự duyệt, không gọi AI hay sàn, không cần migration mới sau 005.

Thang 100 điểm là quy tắc tham khảo do dự án đặt, chưa kiểm chứng với doanh số thực. Hết hàng đã xác nhận, dự kiến lỗ hoặc hòa vốn được 0 điểm. Nếu chưa lưu phương án và chưa xác nhận hết hàng, sản phẩm hiển thị “Chưa đủ dữ liệu” và xếp cuối khi sắp theo điểm. Với phương án có lãi, cộng các phần sau.

| Tiêu chí | Tối đa | Cách tính |
| --- | ---: | --- |
| Lợi nhuận | 40 | Lãi sau quảng cáo chia cho (giá bán dự tính × số đơn). Mỗi 1% được 2 điểm, làm tròn điểm. Cả hai hình thức đều dùng tổng giá trị đơn hàng làm mẫu số. |
| Lượt bán | 20 | Từ 1, 10, 100, 1.000 lượt bán tích lũy lần lượt được 5, 10, 15, 20 điểm. |
| Đánh giá | 20 | Số sao nhân 4 và làm tròn. |
| Tồn kho | 10 | Lần kiểm tra gần nhất trong nhiệm vụ xác nhận còn hàng. |
| Rủi ro | 10 | 5 điểm nếu giá dự tính khớp báo cáo, 5 điểm nếu vẫn lãi khi chỉ đạt 80% số đơn làm tròn xuống với ngân sách quảng cáo giữ nguyên. |

Thiếu số liệu ở tiêu chí nào thì không cộng phần đó. Nguồn chưa hỗ trợ xác nhận tồn kho sẽ không có điểm tồn kho. Tự đối chiếu giá, ngày kiểm tra, số lượt đánh giá, chi phí và quyền bán trước khi chọn. Không dùng điểm để dự báo tốc độ bán.

Đạt lint, typecheck, build và 35 kiểm thử Studio. Chromium ở 360 px với dữ liệu mô phỏng đã kiểm tra xếp theo điểm, mở giải thích, đổi phương án lỗ sang lãi, hết hàng và có hàng trở lại sau tải lại.

### 03B · Báo cáo đề xuất cho Giám đốc AI

Trong **Nguồn**, chọn **Xem báo cáo tại Giám đốc AI** sau khi có kết quả tìm kiếm. Cũng có thể mở nhiệm vụ ở Giám đốc AI. Báo cáo dùng dữ liệu tìm kiếm, lịch sử kiểm tra Tiki và phương án đã lưu của chính nhiệm vụ. Báo cáo không gọi mô hình AI hay truy vấn lại sàn.

Ở bước tìm nguồn, ưu tiên sản phẩm có điểm cơ hội cao nhất trong nhóm có lãi, điểm dương và chưa bị chặn vì hết hàng. Khi bằng điểm, giữ thứ tự trong báo cáo tìm kiếm. Nếu chưa có ứng viên, xem lý do và trở lại Nguồn để kiểm tra hoặc điều chỉnh phương án. Chưa xác nhận tồn kho vẫn có thể được đề xuất kèm cảnh báo. Mở **Cơ sở đánh giá** để xem điểm thành phần, mức lãi và tác động nếu số đơn giảm. Đối chiếu giá tính, số đơn, phí và quyền tiếp thị trước khi trình.

Quản lý chọn **Trình quản lý duyệt** để thay sản phẩm nháp và chuyển sang bước đánh giá. Máy chủ kiểm tra quyền, phiên bản và trạng thái nhiệm vụ, lấy sản phẩm từ báo cáo đã lưu và áp dụng chặn hết hàng của PostgreSQL. Tại Giám đốc AI, báo cáo chờ duyệt theo đúng mã đã trình, kể cả khi chọn sản phẩm khác trong Nguồn. Duyệt sản phẩm là thao tác riêng. Không tự duyệt hoặc gửi thông báo ra ngoài. Không cần migration sau 005.

Đạt lint, typecheck, build và 37 kiểm thử Studio. Chromium ở 360 px sáng và tối dùng dữ liệu mô phỏng để xem điểm, lợi nhuận, lý do, trình sản phẩm và xác nhận bước chờ duyệt riêng.

### 03B · Trả sản phẩm về Nguồn để tìm phương án thay thế (006)

Ở **Giám đốc AI**, quản lý mở nhiệm vụ đang chờ duyệt sản phẩm, chọn **Từ chối và yêu cầu tìm sản phẩm khác**, nhập lý do và tiêu chí thay thế (1–500 ký tự), rồi bấm **Xác nhận từ chối**. Không nhập bí mật hoặc thông tin cá nhân. Nhiệm vụ tạm dừng hoặc đã qua bước duyệt sản phẩm không thể bị trả lại bằng thao tác này.

Cùng nhiệm vụ trở về **Nguồn** và hiện yêu cầu mới nhất. Phiếu sản phẩm và đánh giá hiện tại được chuyển vào lịch sử kèm lý do, thời gian và mã người thao tác. Báo cáo tìm kiếm, phương án lợi nhuận, lịch sử Tiki và phiếu thị trường vẫn còn. Không tạo nhiệm vụ mới, không gửi tin và không tự chạy tìm kiếm.

Chọn sản phẩm khác trong kết quả, tìm lại hoặc lưu phiếu nguồn mới rồi trình ở Giám đốc AI. Sau lần từ chối, chỉ nhập ghi chú sẽ không đủ để trình lại. Mã hoặc liên kết trùng chính xác với sản phẩm đã từ chối trong cùng nhiệm vụ bị loại khỏi đề xuất ưu tiên và bị chặn khi trình lại. Không nhận diện mọi biến thể URL thủ công hoặc liên kết rút gọn. Mỗi lần trình lại vẫn cần duyệt riêng.

Trước khi nâng cấp, sao lưu PostgreSQL và vai trò, thử khôi phục trên cụm riêng. Chạy npm run migrate trong studio trước khi khởi động phiên bản mới. Migration 006 thêm hàm từ chối và trigger kiểm tra thay thế, không sửa các hàng cũ hay IndexedDB. Đã thử khôi phục bản sao cụm 005 có nhiệm vụ mẫu, chạy migrate hai lần và đối chiếu dữ liệu. Nếu quay về ứng dụng 005, giữ migration 006 để duy trì chặn và lịch sử. Giao diện 005 không hiển thị đầy đủ sự kiện từ chối và nhãn các lần trình lại.

Đạt lint, typecheck, build, 39 kiểm thử Studio và bộ Chromium. Ở 360 px với dữ liệu mô phỏng, đã từ chối TK-37, tải lại yêu cầu, trình TK-38 và xác nhận lịch sử còn lý do cùng hai lần trình.

### Tổng kiểm tra 03B · 27/12/2026

[Báo cáo nghiệm thu 03B](ACCEPTANCE-03B.md) ghi kết quả trên mã 80c220f. Đã sửa trường hợp Tiki trả mã chào bán khác khi báo hết hàng. Đạt 39 kiểm thử Studio, 382 kiểm thử Vite, 12 kiểm thử máy chủ và Chromium trên cụm riêng. Thử phục hồi 003 và nâng lên 006 thành công. Chưa đạt nghiệm thu kết nối ba sàn vì Shopee công khai và Lazada vẫn bị chặn, Affiliate chưa ghép nối. Giữ PR #5 mở.

## 04 · Hỗ trợ phân tích sản phẩm trước khi duyệt

Nhánh `studio/04-product-analysis` dựa trên [PR #5](https://github.com/becam131618/Smart-ai-smerece/pull/5) tại 0baf532. Giữ migration 006. Không thay đổi trạng thái [nghiệm thu các nguồn 03B](ACCEPTANCE-03B.md).

1. Trong **Nguồn**, lưu phương án rồi trình sản phẩm. Quản lý mở **Phân tích sản phẩm** khi nhiệm vụ đang chờ duyệt và chưa tạm dừng. Cần có phiếu sản phẩm.
2. Kiểm tra lượt bán, đánh giá, tồn kho và hai mức lợi nhuận. Kịch bản giảm đơn dùng 80% số đơn dự kiến, làm tròn xuống và giữ nguyên tổng quảng cáo. Ví dụ 4 đơn giảm còn 3, lãi mỗi đơn trước quảng cáo 60.000 đồng và tổng quảng cáo 150.000 đồng thì lãi dự kiến giảm từ 90.000 còn 30.000 đồng. Đây là mô phỏng theo phương án đã lưu.
3. Chỉ ghép dữ liệu khi mã, URL, tên, giá và nhà bán cùng khớp với đề xuất. Với phiếu thủ công không khớp, Studio nêu thông tin cần bổ sung. Danh sách kiểm tra theo quy tắc vẫn dùng được khi không có AI.
4. Nếu đã có Ollama và mô hình cục bộ, tắt dịch vụ đám mây của Ollama, đặt OLLAMA_MODEL cho máy chủ Studio và khởi động lại. Chọn **Phân tích bằng AI cục bộ** để lấy nhận xét về nhu cầu, nhà bán, rủi ro và bước kiểm chứng. Máy chủ chỉ gọi 127.0.0.1 cổng 11434, không tự tải mô hình. Dữ liệu gửi gồm tên sản phẩm, nhà bán, giá, sàn, lượt bán, đánh giá, trạng thái và thời gian kiểm tra kho, số đơn, lợi nhuận mô phỏng, hình thức kinh doanh và danh sách kiểm tra. Không dùng ghi chú khách hàng, lịch sử hội thoại hay URL sản phẩm làm đầu vào. Không nhập thông tin nhạy cảm trong tên sản phẩm hoặc nhà bán.
5. Đọc và xác minh nhận xét. Chọn **Điền điểm cần kiểm tra vào ô trống** để chép danh sách và hai mục rủi ro, bước tiếp theo của AI nếu có. Ô đã có nội dung được giữ nguyên. Quản lý tự chấm ba tiêu chí và bấm **Lưu hồ sơ**. Nhận xét chưa chép vào phiếu chỉ hiện tạm thời. Không tự chấm điểm hoặc duyệt.

Đạt lint, typecheck, build, 43 kiểm thử Studio và Chromium trên cụm riêng. Đã thử phiếu thủ công, kịch bản giảm đơn, nhận xét Ollama mô phỏng, giữ ghi chú và điểm tự chấm. Chưa kiểm tra suy luận thật vì máy thử không có dịch vụ Ollama. Bộ mô phỏng chỉ chạy qua tests/market-fixture.mjs trong quy trình kiểm thử cô lập.

### 04 · Báo cáo phân tích chuyên sâu

Ở bước chờ duyệt, mở **Phân tích sản phẩm → Báo cáo phân tích chuyên sâu**. Báo cáo có bốn mục tùy chọn, mỗi mục tối đa 800 ký tự. Phiếu cũ vẫn lưu được chỉ với ba điểm tự chấm và ghi chú rủi ro.

- **Khách hàng mục tiêu** dùng nhóm người mua trong phiếu thị trường của nhiệm vụ. Nếu để trống, báo cáo đưa ra giả thuyết và câu hỏi để kiểm chứng. Khi đổi sản phẩm, kiểm tra lại nhóm người mua vì phiếu thị trường được giữ theo nhiệm vụ.
- **Điểm mạnh** dùng tín hiệu bán hàng tích lũy, mức từ 4 sao và khả năng duy trì lãi khi số đơn giảm. **Hạn chế** nêu dữ liệu còn thiếu, rủi ro giá, tồn kho và lợi nhuận. Không suy ra độ bền, chất lượng hoặc tốc độ bán từ các số liệu này.
- **Chiến lược bán hàng** gợi ý khảo sát khi chưa có phương án, rà soát chi phí khi chưa có lãi, thử nội dung tự nhiên khi dễ lỗ hoặc thử bán quy mô nhỏ. Với phương án tiếp thị liên kết còn lãi sau khi giảm đơn, theo dõi lượt nhấp và hoa hồng thực nhận.

Có thể bấm **Phân tích bằng AI cục bộ** để bổ sung nhận xét nếu đã cấu hình Ollama. Các gợi ý AI được ghi riêng và cần kiểm chứng. Nhóm khách hàng và ghi chú từ phiếu thị trường không được chuyển sang mô hình. Phản hồi theo cấu trúc bốn trường cũ vẫn được chấp nhận.

Chọn **Điền các mục báo cáo còn trống**, sửa nội dung, tự chấm điểm và **Lưu hồ sơ**. Muốn thay một mục, xóa riêng nội dung đó rồi điền lại. Các mục đã lưu có thể xem ở hồ sơ liên quan và lịch sử khi từ chối. Không tự chuyển sang chiến dịch hoặc đăng bài. Dùng JSON của phiếu phân tích hiện có, không cần migration sau 006. Bản ứng dụng cũ không biết bốn mục mới và có thể bỏ chúng khi lưu lại phiếu, nên sao lưu trước khi quay về phiên bản cũ.

Đạt lint, typecheck, build và 47 kiểm thử Studio. Chromium kiểm tra hiển thị phiếu ở 360, 390, 768, 1440 px sáng tối, điền ô trống, giữ ghi chú tự nhập và tải lại. Kết quả Ollama trong kiểm thử là mô phỏng, chưa nghiệm thu mô hình thật.

## 05 · Từ phân tích sản phẩm đến kế hoạch marketing

Nhánh `studio/05-marketing-strategy` dựa trên [PR #6](https://github.com/becam131618/Smart-ai-smerece/pull/6) tại 0bd8124. Giữ migration 006. Các gợi ý mới chạy theo quy tắc trên dữ liệu của nhiệm vụ, không gọi mô hình AI hay gửi thông tin ra ngoài.

1. Lưu phiếu phân tích rồi duyệt sản phẩm ở Giám đốc AI. Quản lý mở **Chiến lược marketing** khi nhiệm vụ đang ở bước lập kế hoạch và không tạm dừng. Nếu đã duyệt mà không có phiếu phân tích, vẫn có thể lập chiến lược thủ công hoặc dùng chức năng soạn nháp cũ.
2. Xem nhóm người mua, thông điệp dự thảo, cách thử nghiệm và các lưu ý về hạn chế, rủi ro. Nếu mã, liên kết, tên, giá nguồn và nhà bán cùng khớp với đề xuất đã chọn, Studio lấy tổng quảng cáo và mục tiêu số đơn từ phương án lợi nhuận đã lưu. Mức 0 đồng khác với chưa có ngân sách. Khi thiếu phương án, công cụ để trống ngân sách và gợi ý theo dõi phản hồi trong 7 ngày. Kiểm tra lại trước khi dùng, đặc biệt nếu phương án chưa có lãi.
3. Chọn **Điền kế hoạch vào ô trống**, xem **Chọn kênh và cách đo hiệu quả** rồi chọn kênh ưu tiên. Chỉnh các trường, kiểm tra ngân sách và bấm **Lưu hồ sơ**. Không tự chọn kênh hoặc tự duyệt. Số liệu lập kế hoạch không thay đổi phương án lợi nhuận gốc.
4. **Lập chiến dịch** mở phiếu cùng nhiệm vụ. Dùng nút điền kế hoạch để nhận tên gợi ý, kênh và mục tiêu đã lưu. Tự chọn ngày bắt đầu và kết thúc. **Lập dự toán** mở Tài chính để lấy ngân sách quảng cáo nếu chiến lược đã có số tiền. Nhập chi phí sản xuất và chi phí khác riêng. Lưu từng phiếu để xác nhận.
5. Khi chiến lược và các phiếu đã lưu khác kênh hoặc ngân sách, xem cảnh báo trong phần lưu ý. Không đồng bộ đè thay đổi thủ công. Xóa riêng ô cần điền lại rồi bấm điền và lưu. Không tự chi tiền, chạy quảng cáo hoặc đăng bài.

Kênh, cách thử nghiệm, ngân sách trong chiến lược và mục tiêu trong chiến dịch là trường tùy chọn của phiếu JSON hiện có. Phiếu cũ không bắt buộc nhập thêm. Sao lưu trước khi quay về ứng dụng cũ vì khi lưu lại ứng dụng cũ có thể bỏ trường mới.

Đạt lint, typecheck, build và 51 kiểm thử Studio với PostgreSQL tạm. Chromium thử chuyển phân tích sang chiến lược, giữ mục tiêu tự nhập, điền kênh và mục tiêu chiến dịch, chuyển ngân sách sang dự toán, kiểm tra sau tải lại ở 360, 390, 768 và 1440 px sáng tối. Dùng dữ liệu thử nghiệm cô lập.

### 05 · Lịch sản xuất và ngân sách theo ngày

Trong Chiến dịch, nhập ngày bắt đầu rồi chọn 7, 14 hoặc 30 ngày để điền ngày kết thúc. Có thể sửa ngày tùy ý trước khi lưu. Chiến dịch và Lịch hiển thị gợi ý theo tuần cho kênh của chiến dịch đã lưu. Ngày cuối dành cho đánh giá. Lịch thủ công được giữ riêng.

Mỗi lần xem, hệ thống chia toàn bộ ngân sách quảng cáo hiện có trong Chiến lược cho số ngày, tính cả hai đầu. Mỗi ngày đầu nhận thêm một đồng cho đến hết phần dư. Bỏ trống ngân sách khác với nhập 0 đồng. Thay đổi Chiến lược có thể làm thay đổi phân bổ. Không ghi sang Tài chính, đặt lịch thật hoặc chi tiền. Không đổi schema.

Chạy lại `npm run check:markets -- "tai nghe"` trên nhánh 05. Tiki đối chiếu được TK-272420799-272420800 giá 434.000 đồng tại thời điểm thử. Shopee trả phản hồi không đọc được, Lazada từ chối truy cập. Lệnh trả mã 1.

Đạt lint, typecheck, build, 54 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px với PostgreSQL tạm và nguồn hàng mô phỏng.

### 05 · Soạn và duyệt nội dung theo ngày

Khi có quyền sửa ở giai đoạn marketing và đã lưu sản phẩm cùng chiến dịch, mở Chiến dịch hoặc Lịch. Chọn **Soạn nội dung** dưới ngày sản xuất. Ngày cuối dành cho đánh giá nên không có bản nháp. Mẫu cục bộ dùng tên sản phẩm, chủ đề tuần, ngày trong tuần và kênh. Kiểm tra và sửa tiêu đề, bài đăng, kịch bản video và lời kêu gọi hành động.

Chọn **Duyệt bản này** rồi **Tải bản đã duyệt** để giữ tệp TXT. Cả bốn phần phải có nội dung. Mỗi lần sửa cần duyệt lại. Đây là bước tự duyệt trong trình duyệt. Chuyển tuần, tải lại hoặc rời trang sẽ mất chỉnh sửa chưa tải. Không lưu trạng thái duyệt vào cơ sở dữ liệu, không ghi đè phiếu Nội dung, không đăng bài hay gửi tin.

Đạt lint, typecheck, build, 56 kiểm thử và Chromium ở bốn kích thước sáng tối. Đã kiểm tra sửa sau duyệt, duyệt lại và đọc nội dung tệp tải về trên dữ liệu thử cô lập.

### 05 · Kho nội dung và lịch sử duyệt

Thay thế bước tự duyệt tạm thời phía trên. Trong Chiến dịch hoặc Lịch, quản lý mở ngày sản xuất rồi chọn **Lưu phiên bản**. Bản mới ở trạng thái **Chờ duyệt**. Quản lý có thể tự duyệt hoặc yêu cầu chỉnh sửa. Sửa và lưu tạo bản kế tiếp. Chỉ bản mới nhất của cùng ngày và cùng thông tin chiến dịch được xét duyệt. Kho giữ cả các bản cũ khi thay đổi chiến dịch. Tải TXT từ bản đã duyệt. Chỉnh sửa chưa lưu sẽ mất khi rời trang. Không tự đăng hay gửi tin.

Trước khi triển khai, sao lưu PostgreSQL, chạy `npm run migrate` trong studio bằng cấu hình quản trị rồi khởi động ứng dụng mới. Migration 007 thêm library và library_version vào nhiệm vụ với giá trị mặc định [] và 0 cùng hàm ghi có kiểm tra quyền, giai đoạn và phiên bản. Nội dung từng chỉ lưu trên trình duyệt không tự chuyển vào kho. Nếu quay lại mã cũ, giữ các cột mới và sao lưu kho trước khi phục hồi dữ liệu cũ.

Đã khôi phục bản sao thử nghiệm 006, chạy migration hai lần, đối chiếu tiêu đề, lịch sử, dữ liệu tìm kiếm và kho trống. Đạt lint, typecheck, build, 58 kiểm thử và Chromium sáng tối ở 360, 390, 768 và 1440 px. Kiểm tra quyền, xung đột phiên bản, từ chối duyệt lặp, yêu cầu sửa, duyệt bản mới, tải lại và tải TXT.

### 05 · Theo dõi lịch đăng của phiên bản đã duyệt

Mở Chiến dịch hoặc Lịch trong nhiệm vụ, tìm **Lịch đăng bài** và chọn **Lên lịch** cho bản đã duyệt. Mỗi phiên bản có một lịch riêng giữ kênh của chiến dịch khi soạn. Chọn ngày từ ngày sản xuất đến hết chiến dịch và nhập giờ Việt Nam. Có thể đổi giờ, đổi ngày, hủy rồi lên lịch lại. Lịch hiển thị theo thứ tự ngày giờ, tách biệt với phiếu Lịch thủ công.

Chỉ chọn **Đánh dấu đã đăng** sau khi tự đăng bên ngoài. Đây là xác nhận thủ công và kết thúc việc sửa lịch của phiên bản đó. Không gửi nội dung đến nền tảng hoặc xác minh bài đăng. Phiên bản mới không thay thế lịch của bản cũ. Hủy lịch cũ nếu chuyển sang bản khác.

Sao lưu PostgreSQL trước khi chạy `npm run migrate` trong studio rồi triển khai ứng dụng mới. Migration 008 thêm hàm ghi lịch vào trường publication tùy chọn của bản đã duyệt trong library. Không cần chuyển đổi bản cũ. Khi quay lại ứng dụng 007 giữ nguyên kho và sao lưu lịch mới trước khi phục hồi dữ liệu. Đã khôi phục bản sao thử nghiệm 007 có bản duyệt, chạy migration hai lần và đối chiếu dữ liệu.

Đạt lint, typecheck, build, 59 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Đã kiểm tra lịch sau tải lại, trạng thái giữa hai phòng, ngày giờ sai, bản chưa duyệt, hủy và lên lịch lại trên cụm dữ liệu thử cô lập.

### 05 · Điều hành marketing

Trong Chiến dịch và Lịch, xem các nhiệm vụ đang ở giai đoạn marketing của văn phòng, gồm cả nhiệm vụ tạm dừng có nhãn riêng. Chọn một ngày hoặc chuyển tuần để xem lịch đăng từ thứ Hai đến Chủ nhật theo giờ Việt Nam. Bảng dùng lịch của bản đã duyệt, không tính phiếu Lịch nhập tay. Chọn một bài để mở kế hoạch của nhiệm vụ.

Bài chờ duyệt tính bản mới nhất mỗi ngày của chiến dịch hiện tại. Bài quá hạn là lịch chưa xác nhận đã đăng khi đã qua phút hẹn, kể cả ngoài tuần chọn. Mốc thời gian cập nhật mỗi 30 giây theo đồng hồ thiết bị. Tải lại để nhận thay đổi từ người khác. Tiến độ tính số bài đánh dấu đã đăng trên tổng lịch chưa hủy. Lịch còn hiệu lực của kế hoạch cũ được tách riêng khi thông tin chiến dịch thay đổi. Không thay đổi schema.

Đạt lint, typecheck, build và 61 kiểm thử. Chromium kiểm tra chờ duyệt, chuyển tuần, tiến độ và giao diện sáng tối ở 360, 390, 768 và 1440 px với dữ liệu thử cô lập.

### 05 · Hiệu quả marketing theo kênh

Vào Chiến dịch hoặc Lịch. Trong Lịch đăng bài, quản lý chọn **Nhập số liệu bài đăng** dưới bài đã đánh dấu đăng khi nhiệm vụ còn ở giai đoạn marketing và đang hoạt động. Nhập số lũy kế nguyên không âm cho từng bài, tối đa 12 chữ số mỗi ô. Cập nhật sẽ thay thế số liệu trước. Chỉ quy mỗi đơn, doanh thu và chi phí cho một bài để tránh tính trùng. Dữ liệu do người dùng nhập để phân tích, không tạo đơn hay ghi sổ kế toán.

**Hiệu quả theo kênh** tổng hợp toàn bộ thời gian trong văn phòng, kể cả nhiệm vụ đã qua giai đoạn marketing. Hiển thị số bài có dữ liệu trên tổng bài đã đăng. Chỉ dùng bài có đầy đủ số liệu. Lợi nhuận bằng tổng doanh thu trừ quảng cáo, giá vốn và chi phí khác. ROI bằng lợi nhuận chia tổng chi phí, tính theo phần trăm. ROAS bằng phần doanh thu quy cho quảng cáo chia chi quảng cáo. Doanh thu quảng cáo đã nằm trong tổng doanh thu. Tính các tỷ lệ sau khi cộng theo kênh, hiển thị — nếu mẫu số bằng 0. Không dùng dự toán thay chi phí thực.

Sao lưu PostgreSQL trước khi chạy `npm run migrate` trong studio và triển khai mã mới. Migration 009 thêm hàm ghi metrics tùy chọn cho bản đã duyệt và đã đăng. Bản cũ thiếu số liệu vẫn giữ nguyên. Nếu quay về ứng dụng 008, giữ kho và sao lưu số liệu mới trước khi phục hồi dữ liệu. Đã thử khôi phục bản sao 008, chạy migration hai lần và đối chiếu kho cũ.

Đạt lint, typecheck, build, 64 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Dùng PostgreSQL thử nghiệm cô lập để kiểm tra quyền, phiên bản, cập nhật, tải lại và đối chiếu ROI, ROAS.

### 05 · Cảnh báo theo kênh và rà soát ngân sách

Trong Chiến dịch hoặc Lịch, xem **Hiệu quả theo kênh** của toàn văn phòng. Phân tích theo quy tắc trên bài đã nhập số liệu. Cảnh báo khi lỗ, giá vốn và chi phí khác vượt doanh thu, có chi quảng cáo nhưng chưa có đơn hoặc chi quảng cáo lớn hơn hay bằng doanh thu từ quảng cáo. Mốc sau tương ứng ROAS không quá 1, chưa tính giá vốn.

Chọn **Rà soát ngân sách chiến dịch** để mở Chiến lược. Chỉ tính bài đã đăng thuộc đúng thông tin chiến dịch hiện tại của nhiệm vụ. Kiểm tra số bài có số liệu, kênh ưu tiên, chi thực tế và ngân sách. Khi đủ số liệu, kênh khớp, có rủi ro và còn ngân sách, hệ thống đề xuất giảm tổng ngân sách về mức đã chi theo báo cáo. Kiểm tra các khoản chưa nhập trước khi quyết định. Không tự tăng ngân sách khi có lãi.

**Điền ngân sách đề xuất** chỉ điền vào phiếu nếu kênh và ngân sách chưa bị chỉnh sửa. Quản lý có thể sửa hoặc bỏ đề xuất. Chọn **Lưu hồ sơ** để xác nhận theo quy trình hiện có. Nếu kho nội dung thay đổi trong lúc xem đề xuất, tải lại rồi đánh giá lại. Ngân sách mới được chia lại cho cả kỳ. Dự toán, số liệu thực tế và quảng cáo bên ngoài giữ nguyên. Không đổi schema.

Đạt lint, typecheck, build, 67 kiểm thử và Chromium sáng tối tại 360, 390, 768 và 1440 px. Thử trên dữ liệu cô lập, giữ chỉnh sửa tay, không tự lưu và từ chối đề xuất cũ khi tab khác thay đổi số liệu.

### 05 · Tổng kết marketing cho Giám đốc

Trong Giám đốc, mở nhiệm vụ marketing. **Tổng kết marketing** hiển thị mục tiêu gốc, kênh, tiến độ, độ đầy đủ của dữ liệu, chi phí và kết quả trên các bài đã đăng của chiến dịch hiện tại. Lịch chưa xử lý của kế hoạch cũ được nhắc riêng. Tỷ lệ không có mẫu số hiển thị —. Mục tiêu nhập tự do cần quản lý tự đối chiếu.

- **Tiếp tục** khi đã có đơn, có lãi, đủ số liệu bài đã đăng, chi trong ngân sách cùng kênh và không còn cảnh báo.
- **Tạm dừng chi quảng cáo** khi đã có số liệu cho mọi bài đã đăng của chiến dịch và tổng lợi nhuận âm.
- **Điều chỉnh** trong các trường hợp còn lại, gồm thiếu dữ liệu, hòa vốn, vượt ngân sách, chi quảng cáo cao, còn bản chờ duyệt, cần sửa hoặc lịch chưa xử lý.

Các đề xuất theo quy tắc chỉ hỗ trợ quyết định. Quản lý có thể quay lại Chiến dịch, Lịch hoặc Chiến lược, tạm dừng nhiệm vụ hoặc nhập ghi chú và duyệt chuyển sang bán hàng. Nếu kho nội dung thay đổi sau khi mở báo cáo, quy trình duyệt hủy giao dịch để quản lý xem lại. Sau khi chuyển bước, báo cáo vẫn đọc được, lịch và số liệu marketing không còn cho sửa. Không thay đổi schema.

Đạt lint, typecheck, build, 70 kiểm thử và Chromium trên dữ liệu cô lập. Đã thử báo cáo ở 360 px sáng tối, từ chối duyệt khi tab khác cập nhật số liệu và duyệt lại với báo cáo mới.

## 06 · Tư vấn bán hàng và khách tiềm năng

Nhánh `studio/06-sales` tiếp nối PR #7. Sau khi duyệt marketing, vào Quản lý khách hàng. Dùng bí danh, ghi nhu cầu, kênh tiếp nhận, trạng thái và ngày hẹn nếu có. Nhãn ngày hẹn tính theo ngày Việt Nam khi mở trang. Mở kịch bản tư vấn để kiểm tra sản phẩm, giá tham khảo và chiến dịch đã lưu. Chọn tình huống giá, độ phù hợp, đổi trả hoặc cần thời gian cân nhắc. Gợi ý theo mẫu chỉ điền ô trống. Kiểm tra rồi lưu. Khi ngừng liên hệ, ẩn nút soạn và nhãn hẹn. Không gửi tin hoặc tạo đơn.

Chọn **Thêm khách tiềm năng** để giữ hồ sơ và kịch bản đang lưu rồi mở phiếu trống. Trong **Khách khác của sản phẩm**, chọn hồ sơ để tiếp tục. Hồ sơ đang mở dùng chung cho cả nhiệm vụ. Lưu trước khi chuyển khách vì nội dung chưa lưu không đi theo. Đổi khách tăng phiên bản nhiệm vụ, ngăn tab cũ ghi nhầm. Chỉ quản lý được chuyển khách ở giai đoạn bán hàng đang hoạt động.

Trước khi triển khai, sao lưu PostgreSQL, chạy `npm run migrate` trong studio và dùng mã mới. Migration 010 giữ cặp customers và sales trong dossier, thêm other_leads mặc định rỗng cho các hồ sơ khác. Đã khôi phục bản sao 009 có khách, kịch bản và nội dung marketing rồi chạy migration hai lần, đối chiếu dữ liệu cũ. Khi quay lại phiên bản trước, giữ cột mới và sao lưu toàn bộ hồ sơ vì giao diện cũ chỉ thấy khách đang mở.

Đạt lint, typecheck, build, 73 kiểm thử và Chromium sáng tối ở 360, 390, 768 và 1440 px. Thử cô lập hai khách, mở lại kịch bản, giữ câu trả lời tự nhập, chặn sửa chéo và tab cũ.

### 06 · Điều hành bán hàng

Trong Tư vấn bán hàng hoặc Quản lý khách hàng, xem các hồ sơ khách của nhiệm vụ ở giai đoạn bán hàng. Bảng gồm khách đang mở và các khách khác của từng sản phẩm. Kịch bản chưa gắn hồ sơ không được tính. Tìm theo bí danh, kênh, sản phẩm hoặc nhiệm vụ và lọc theo nhóm hoặc lịch cần chăm sóc.

Quy tắc phân nhóm dựa trên trạng thái đã lưu. Quan tâm thuộc nhóm nóng, Đang tư vấn và Hẹn lại thuộc nhóm ấm, Mới thuộc nhóm lạnh. Hồ sơ chưa chọn trạng thái được giữ riêng. Nhóm không dự báo xác suất mua. Lịch quá hẹn đứng trước lịch hôm nay và lịch tương lai, tính theo ngày Việt Nam lúc mở trang. Khách ngừng liên hệ và nhiệm vụ tạm dừng không tạo nhắc hẹn. Gợi ý chỉ để tham khảo, không tự gửi tin.

Quản lý có thể chuyển khách từ kết quả đã lọc. Lưu trước khi chuyển vì hồ sơ đang mở dùng chung trong nhiệm vụ. Quyền và phiên bản vẫn được kiểm tra trên máy chủ. Không đổi schema.

Đạt lint, typecheck, build, 76 kiểm thử và Chromium sáng tối ở 360, 390, 768 và 1440 px. Đã thử lọc, tìm bí danh, chuyển khách và đối chiếu kịch bản, kiểm tra mốc đổi ngày Việt Nam.

### 06 · Lịch sử tư vấn theo khách

Trong Quản lý khách hàng hoặc Tư vấn bán hàng, lưu hồ sơ khách và kịch bản đang sửa trước khi chọn **Ghi nhận lần tư vấn**. Quản lý chọn kết quả và nhập ghi chú tối đa 800 ký tự, tránh thông tin cá nhân. Khi lưu, hệ thống ghi giờ máy chủ hiển thị theo giờ Việt Nam, cập nhật trạng thái khách và thêm bản ghi mới nhất lên đầu lịch sử. Không gửi tin hoặc gọi dịch vụ AI.

Gợi ý tính từ ngày Việt Nam lúc mở trang. Quan tâm sau 1 ngày, Đang tư vấn sau 3 ngày và Hẹn lại sau 7 ngày. Chọn **Dùng ngày gợi ý** hoặc tự nhập ngày từ hôm nay khi khách đồng ý. Để trống giữ lịch cũ, kể cả lịch quá hạn. Ngừng liên hệ xóa lịch nhắc hiện tại và không cho ghi thêm khi còn trạng thái này. Lịch sử cũ vẫn giữ ngày hẹn tại thời điểm ghi nhận.

Sao lưu PostgreSQL, chạy `npm run migrate` tại studio rồi triển khai ứng dụng mới. Migration 011 thêm contacts mặc định rỗng và cập nhật hàm chuyển khách để lịch sử đi cùng hồ sơ và kịch bản. Không ghép theo bí danh. Đã thử khôi phục bản sao 010 có khách đang mở và khách khác, chạy migration hai lần rồi đối chiếu dữ liệu. Nếu quay về ứng dụng 010, giữ hàm chuyển khách và cột mới để bảo toàn lịch sử. Sao lưu dữ liệu mới trước khi khôi phục bản cũ.

Đạt lint, typecheck, build, 79 kiểm thử và Chromium sáng tối ở 360, 390, 768 và 1440 px. Đã kiểm tra lịch sử hiện sau khi lưu và tải lại, chuyển khách, từ chối tab cũ, giữ lịch cũ và ngừng liên hệ trên dữ liệu thử cô lập.

### 06 · Đơn dự kiến và duyệt nội bộ

Ở Tư vấn bán hàng, chọn khách có hồ sơ đã lưu và chưa ngừng liên hệ. Mở **Lập đơn dự kiến**. Đối chiếu giá sản phẩm. Nếu có phương án khớp nguồn, kiểm tra lại giá vốn, phí hoặc hoa hồng, chi phí khác từ phương án đó. Chi quảng cáo phân bổ cho cả đơn mặc định 0 đồng, chỉnh theo thực tế. Bản bị trả lại điền sẵn số liệu cũ để sửa và trình bản mới.

Doanh thu bán trực tiếp bằng số lượng nhân đơn giá. Lợi nhuận trừ giá vốn, phí bán, chi phí khác và quảng cáo. Tiếp thị liên kết chỉ tính hoa hồng vào doanh thu rồi trừ chi phí khác và quảng cáo. Phí và hoa hồng làm tròn từng sản phẩm. Cả hai cách đều chỉ mô phỏng, không tạo đơn trên sàn, gửi tin, ghi doanh thu thật hoặc thay đổi báo cáo marketing.

Mỗi khách tối đa một đề xuất chờ duyệt. Tại Giám đốc, quản lý xem đề xuất của mọi khách trong nhiệm vụ, nhập nhận xét rồi duyệt hoặc trả lại. Nếu bí danh thay đổi hoặc khách ngừng liên hệ, chỉ có thể trả lại. Cùng quyền quản lý có thể trình và duyệt. Không thể hoàn thành nhiệm vụ khi còn đơn chờ. Chuyển khách vẫn giữ lịch sử đề xuất, kịch bản và lần tư vấn.

Sao lưu PostgreSQL, chạy `npm run migrate` tại studio trước khi triển khai. Migration 012 thêm quotes mặc định rỗng, cập nhật chuyển khách, bổ sung hàm xét duyệt và kiểm tra trước khi hoàn thành. Đã khôi phục bản sao 011 có dữ liệu tư vấn và khách khác, chạy migration hai lần và đối chiếu dữ liệu. Nếu cần quay lại ứng dụng 011, xử lý các đề xuất chờ trước, sao lưu dữ liệu và giữ hàm chuyển khách cùng cột mới.

Đạt lint, typecheck, build, 83 kiểm thử và Chromium sáng tối tại 360, 390, 768 và 1440 px. Thử trên dữ liệu cô lập, kiểm tra lợi nhuận, trình duyệt, trả lại, chuyển khách, chống duyệt lặp và chặn hoàn thành sớm.

### 06 · Điều hành kinh doanh cho Giám đốc

Mở Giám đốc để xem tổng dự kiến khi có nhiệm vụ bán hàng hoặc đã hoàn thành. Bao gồm cả nhiệm vụ tạm dừng. Trong **Chi tiết theo sản phẩm**, các sản phẩm có nhiều đơn chờ duyệt được đưa lên trước. Chọn nhiệm vụ để mở phần xét duyệt. Gộp nguồn khi cùng liên kết, mã sản phẩm và nhà cung cấp. Nếu thiếu liên kết thì giữ riêng theo nhiệm vụ.

Tỷ lệ chuyển đổi dự kiến là số hồ sơ khách có ít nhất một đơn dự kiến đã duyệt chia tổng hồ sơ khách. Mỗi hồ sơ chỉ được tính một lần dù có nhiều đơn. Bí danh không dùng để xác định một người giữa các hồ sơ. Kịch bản chưa gắn hồ sơ không tăng mẫu số. Khi chưa có khách, hiển thị —.

Số lượng, doanh thu, chi phí và lợi nhuận chỉ cộng các đơn dự kiến đã duyệt. Đếm riêng đề xuất chờ duyệt và bị trả lại. Không cộng báo cáo marketing. Bán trực tiếp tính doanh thu theo giá bán, tiếp thị liên kết chỉ tính hoa hồng. Bảng cảnh báo nếu tổng lợi nhuận dự kiến âm. Không ghi nhận giao dịch thật, không đổi schema.

Đạt lint, typecheck, build, 86 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Kiểm tra tỷ lệ trước và sau duyệt, mở chi tiết, đối chiếu tổng tiền, khách cùng bí danh, sản phẩm cùng tên và khoản lỗ trên dữ liệu thử cô lập.

## 07 · Dự báo tài chính theo nhiệm vụ

Nhánh `studio/07-finance` tiếp nối PR #8. Trong Tài chính, quản lý có thể lưu riêng ba khoản dự toán cố định như trước hoặc bật **Dự báo lợi nhuận và dòng tiền** ở giai đoạn marketing. Xem lại từ danh sách nhiệm vụ sau khi chuyển sang bán hàng hoặc hoàn thành. Giá ban đầu lấy từ nguồn đã chọn. Chỉ dùng phương án có thông tin khớp để gợi ý giá vốn, tỷ lệ, sản lượng và chi phí biến đổi. Đối chiếu các giá trị trước khi lưu. Bỏ chọn và lưu sẽ xóa riêng phần dự báo.

- Dự toán cố định gồm quảng cáo, sản xuất và chi phí khác cho cả kỳ. Không nhập trùng vào chi phí biến đổi mỗi sản phẩm. Tiền tính bằng đồng. Tỷ lệ phí hoặc hoa hồng tối đa hai chữ số thập phân, làm tròn tiền trên từng sản phẩm.
- Bán trực tiếp tính doanh thu theo giá bán, trừ giá vốn, phí bán và chi phí biến đổi khác. Tiếp thị liên kết chỉ tính hoa hồng, trừ chi phí biến đổi khác. Lợi nhuận bằng lãi góp mỗi sản phẩm nhân sản lượng rồi trừ dự toán cố định. Điểm hòa vốn làm tròn lên số sản phẩm cần bán.
- Dòng tiền giả định thu một lần và chi một lần, cùng ngày thì chi trước. Mức thiếu vốn là số tiền cần bổ sung để số dư dự kiến không âm ở bất kỳ mốc nào. Số dư đầu kỳ không tính vào lợi nhuận. Dữ liệu là mô phỏng, không tạo giao dịch, không cộng đơn dự kiến hay số liệu marketing vào dòng tiền.

Không đổi schema. Dự báo dùng các trường tùy chọn của phiếu JSON. Phiếu cũ ba khoản vẫn hợp lệ. Sao lưu trước khi quay về phiên bản cũ vì phiên bản đó cộng tất cả các trường khi tính tổng và có thể bỏ trường mới khi lưu.

Đạt lint, typecheck, build, 90 kiểm thử và Chromium sáng tối tại 360, 390, 768, 1440 px. Đã kiểm tra chuyển hình thức bán, lưu và tải lại, dự báo lỗ, số dư âm tạm thời, ngày thu trước hoặc trùng ngày chi, hòa vốn và tương thích phiếu cũ.

### 07 · Sổ thu chi và công nợ

Trong Tài chính, chọn nhiệm vụ ở giai đoạn marketing, bán hàng hoặc đã hoàn thành. Quản lý ghi sổ khi nhiệm vụ không tạm dừng. Dự toán chỉ sửa ở giai đoạn marketing. Lưu dự toán đang sửa trước khi ghi sổ. Kiểm tra chứng từ và xác nhận từng lần ghi. Sổ do người dùng nhập, không kết nối ngân hàng, không lấy đơn dự kiến hoặc số liệu marketing làm giao dịch thực tế.

- Ghi bán hàng đã thu hoặc chi phí đã trả nếu dòng tiền phát sinh ngay. Khi bán liên kết chỉ nhập phần hoa hồng. Nếu chưa thanh toán, ghi phải thu hoặc phải trả kèm hạn thanh toán.
- Thanh toán một phần hoặc toàn bộ tại khoản gốc. Không ghi thêm một khoản thu chi độc lập cho cùng giao dịch. Tiền đã thanh toán làm giảm số nợ còn lại. Đánh dấu quá hạn khi còn dư nợ sau ngày đến hạn theo giờ Việt Nam.
- Hủy bản ghi sai kèm lý do rồi nhập lại nếu cần. Hủy các lần thanh toán trước khi hủy nợ gốc. Giữ lịch sử và loại bản ghi hủy khỏi tổng.
- Dòng tiền ròng bằng đã thu trừ đã chi. Doanh thu gồm đã thu và còn phải thu. Chi phí gồm đã chi và còn phải trả. Lợi nhuận bằng doanh thu trừ chi phí. So sánh lũy kế từng nhiệm vụ với dự báo cả kỳ đang lưu, chênh lệch bằng thực tế trừ dự báo.

Sao lưu PostgreSQL trước khi chạy `npm run migrate` trong studio và triển khai mã mới. Migration 013 thêm bảng ledger có phân quyền theo văn phòng và hàm ghi sổ kiểm tra phiên bản nhiệm vụ. Đã thử khôi phục bản sao 012, chạy migration hai lần và xác nhận dữ liệu cũ nguyên vẹn, sổ mới trống. Khi quay lại ứng dụng cũ giữ nguyên bảng mới và sao lưu sổ trước khi phục hồi dữ liệu.

Đạt lint, typecheck, build, 93 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Dùng PostgreSQL tạm để thử thanh toán một phần, chặn trả vượt số còn nợ, hủy, cô lập văn phòng, tải lại và đối chiếu dự báo.

### 07 · Tài chính toàn văn phòng tại Giám đốc

Khi có bản ghi sổ còn hiệu lực, mở Giám đốc và chọn ngày trong kỳ, sau đó chọn ngày, tuần hoặc tháng. Tuần từ thứ Hai đến Chủ nhật. Kỳ hiện tại tính đến hôm nay theo giờ Việt Nam. Báo cáo dùng sổ nhập tay của văn phòng, bỏ các bản ghi đã hủy kể cả khi xem lại kỳ cũ. Đơn dự kiến và dữ liệu marketing không được cộng vào báo cáo.

Doanh thu và chi phí theo ngày phát sinh. Dòng tiền theo ngày thu hoặc chi, kể cả thanh toán nợ từ kỳ trước. Công nợ tính lũy kế đến ngày chốt. Thanh toán sau ngày chốt không làm giảm số nợ hiển thị ở kỳ trước. Chọn khoản nợ để mở sổ hiện tại của nhiệm vụ.

Vốn đầu kỳ tối thiểu dựa trên mức âm lớn nhất của dòng tiền ròng lũy kế cuối từng ngày trong kỳ. Nhập số dư đầu kỳ để kiểm tra số dư cuối kỳ, ngày và mức thiếu hụt lớn nhất nếu có. Không xét thứ tự thu chi trong ngày. Số dư kiểm tra không được lưu và được xóa khi đổi kỳ. Không thay đổi schema.

Đạt lint, typecheck, build, 96 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Đã kiểm tra chuyển kỳ, lịch qua năm, công nợ khác kỳ, ngày không có giao dịch và cảnh báo thiếu vốn trên dữ liệu thử cô lập.

### 07 · Trợ lý tài chính cho Giám đốc

Trong Tài chính toàn văn phòng, trợ lý dùng quy tắc trên sổ thực tế còn hiệu lực. So sánh chi phí phát sinh với khoảng liền trước có cùng số ngày, kể cả khi kỳ hiện tại chưa kết thúc. Mặc định cảnh báo khi chi phí tăng từ 30%, có thể chọn 10%, 20%, 30%, 50% hoặc 100%. Mức chi kỳ trước bằng 0 thì tách thành chi phí mới, không tính tỷ lệ tăng. Mở danh sách để kiểm tra các nhiệm vụ tăng chi hoặc có chi phí mới. Khoản thanh toán nợ không tính lại vào chi phí. Cảnh báo là gợi ý rà soát chứng từ, không kết luận có sai phạm.

Báo lỗ nếu chi phí vượt doanh thu. Khi có doanh thu và biên lợi nhuận từ 0 đến 10%, mô phỏng doanh thu giảm 10% với chi phí không đổi. Không suy đoán biên lợi nhuận nếu sổ chưa có doanh thu.

Phần chuẩn bị dòng tiền xét dư nợ tại ngày chốt, gồm khoản quá hạn và khoản đến hạn trong 7 ngày tiếp theo. Nhập số dư đầu kỳ để xem mức thiếu và ngày bắt đầu thiếu khi thanh toán nợ đến hạn. Giả định không phát sinh khoản mới và chưa thu thêm tiền. Không tự bù trừ công nợ phải thu. Khi xem kỳ cũ, đây là mô phỏng từ dữ liệu đến ngày chốt, không dùng giao dịch sau đó. Không ghi sổ, chuyển tiền hay gọi dịch vụ bên ngoài. Không thay đổi schema.

Đạt lint, typecheck, build, 99 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Thử đổi ngưỡng, rà soát nhiệm vụ, kỳ chưa có dữ liệu, biên lợi nhuận, công nợ trả một phần và thiếu tiền theo ngày trên dữ liệu thử cô lập.

### 08 · Giám đốc AI điều phối phòng ban

Tiếp nối PR #9 trên nhánh studio/08-director. Quản lý chọn nhiệm vụ tại Giám đốc, mở Phân công phòng ban, chỉnh yêu cầu, hạn nộp theo giờ Việt Nam và mức ưu tiên rồi xác nhận. Danh sách việc chờ ưu tiên việc quá hạn và bỏ qua nhiệm vụ tạm dừng. Mỗi phòng nhận yêu cầu tại phiếu tương ứng. Chỉ lần lưu phiếu sau lần giao gần nhất mới được tính. Duyệt hoặc trả lại sẽ khép vòng phân công và giữ lịch sử.

Gợi ý theo quy tắc tổng hợp hồ sơ thiếu, cảnh báo nguồn hàng, hiệu quả tiếp thị, rủi ro tài chính, lịch hẹn và đơn dự kiến chờ duyệt theo từng bước. Khi có Ollama cục bộ, quản lý có thể yêu cầu viết lại chỉ dẫn và chỉnh trước khi giao. Không tự duyệt hay liên hệ khách. Kiểm thử AI dùng phản hồi mô phỏng.

Sao lưu PostgreSQL trước khi chạy npm run migrate. Bản 014 thêm hàm studio.assign_room và dùng lịch sử hiện có, không chuyển đổi bản ghi cũ. Đã thử khôi phục bản sao 013 và chạy nâng cấp hai lần. Nếu quay lại ứng dụng 07, giữ hàm và lịch sử để bảo toàn dữ liệu phân công.

Đạt lint, typecheck, build, 103 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Đã thử giao việc, tải lại, mở phiếu từ danh sách chờ và xác nhận tiến độ sau khi nộp.

### 08 · Xem trước gợi ý giao việc

Trong Phân công phòng ban, chọn **Soạn gợi ý bằng AI cục bộ** khi đã cấu hình Ollama. Gợi ý dựa trên bước hiện tại, mục tiêu của phòng và tín hiệu từ hồ sơ đã lưu. Nội dung đang nhập không gửi cho mô hình. Chọn **Dùng gợi ý** để thay nội dung, hoặc **Bỏ qua** để giữ nguyên. Sau khi chỉnh sửa, quản lý vẫn phải xác nhận giao việc.

Đổi phòng đóng bản xem trước và giữ riêng nội dung từng phòng trong biểu mẫu đang mở. Phản hồi chưa hoàn tất hoặc bị cắt do giới hạn độ dài sẽ bị từ chối. Không đổi cơ sở dữ liệu. Kiểm thử dùng Ollama mô phỏng vì máy thử chưa chạy dịch vụ cục bộ.

Đạt lint, typecheck, build, 103 kiểm thử và Chromium ở bốn kích thước sáng tối. Đã kiểm tra dùng và bỏ gợi ý, đổi phòng, giữ nội dung khi lỗi và sửa lại trước khi giao.

### 08 · Báo cáo đầu ngày tại Giám đốc

Khi mở trang, hệ thống tổng hợp theo ngày Việt Nam từ dữ liệu văn phòng hiện tại. Mỗi nhiệm vụ xuất hiện một lần, kèm các lý do và liên kết đến phần xử lý ưu tiên nhất. Ba nhiệm vụ đầu hiển thị sẵn. Chọn Xem thêm để đọc phần còn lại.

Ưu tiên phiếu quá hạn hoặc lịch hẹn trễ, tiếp đến dự báo thiếu vốn, lỗ và đơn có nguy cơ lỗ, rồi phiếu và lịch hẹn hôm nay, phiếu ưu tiên cao còn hạn và đơn dự kiến chờ duyệt. Bỏ qua nhiệm vụ đã kết thúc hoặc tạm dừng, phiếu đã nộp và lịch hẹn của khách ngừng liên hệ. Báo cáo dùng quy tắc, không chạy nền hay tự gửi thông báo. Không đổi cơ sở dữ liệu.

Đạt lint, typecheck, build, 105 kiểm thử và Chromium sáng tối ở bốn kích thước từ 360 đến 1440 px. Đã thử mở hồ sơ từ báo cáo, kiểm tra hiển thị trên điện thoại và xác nhận bỏ cảnh báo sau khi nộp phiếu.

### 08 · Hiệu suất phòng ban tại Giám đốc

Mở **Hiệu suất phòng ban** dưới báo cáo đầu ngày để xem số phiếu đã nộp đúng hạn, nộp trễ, đang chờ và quá hạn theo từng phòng. Các phòng có việc quá hạn được xếp trước. Chọn **Xem phiếu ưu tiên** để xử lý việc đang chờ. Gợi ý cải thiện dựa trên quy tắc và phản ánh tiến độ nộp phiếu, không đánh giá chất lượng nội dung.

Tỷ lệ đúng hạn bằng số phiếu nộp đúng hạn chia cho tổng số phiếu đã nộp theo phân công trong toàn bộ lịch sử, làm tròn đến phần trăm. Chưa nộp phiếu nào thì chưa có tỷ lệ. Chỉ tính lần lưu đầu tiên sau khi giao theo ngày Việt Nam. Giao lại thay yêu cầu chưa nộp. Duyệt hoặc trả lại khép các yêu cầu còn mở và giữ kết quả đã nộp. Nhiệm vụ tạm dừng không tính vào việc chờ. Không đổi cơ sở dữ liệu.

Đạt lint, typecheck, build, 108 kiểm thử và Chromium sáng tối ở bốn kích thước từ 360 đến 1440 px. Đã kiểm tra số phiếu đang chờ và kết quả sau khi nộp.

### 08 · Đề xuất kế hoạch kinh doanh hằng ngày

Tại Giám đốc, quản lý mở **Kế hoạch hôm nay** để xem các phòng cần nộp phiếu hoặc rà soát cảnh báo theo từng nhiệm vụ. Đề xuất được tính bằng quy tắc khi mở trang. Ưu tiên cảnh báo về nguồn hàng, phân tích, tài chính và lịch hẹn khách. Không đề xuất lại phòng đã được giao trong vòng duyệt hiện tại, kể cả khi đã nộp. Bỏ qua nhiệm vụ tạm dừng và đã hoàn tất.

Không chọn sẵn phòng. Chọn một hoặc nhiều phòng trong cùng nhiệm vụ, sửa yêu cầu và mức ưu tiên rồi bấm **Duyệt và giao**. Hạn nộp là hôm nay theo giờ Việt Nam. Muốn chọn ngày khác, dùng Phân công phòng ban. Bản chỉnh chưa duyệt chỉ tồn tại trong biểu mẫu đang mở. Không chạy nền hoặc tự giao.

Máy chủ kiểm tra quyền quản lý, văn phòng, ngày, phiên bản và danh sách phòng hợp lệ. Cả nhóm phân công của một nhiệm vụ được lưu trong một giao dịch với hàm studio.assign_room hiện có. Nếu một yêu cầu thất bại, cả nhóm không được ghi. Không đổi cơ sở dữ liệu.

Đạt lint, typecheck, build, 111 kiểm thử và Chromium sáng tối ở bốn kích thước từ 360 đến 1440 px. Đã thử sửa yêu cầu, duyệt hai phòng, tải lại và kiểm tra các phòng còn lại.

### 08 · Tổng kết cuối ngày tại Giám đốc

Mở **Tổng kết cuối ngày** để xem các phiếu được nộp trong ngày Việt Nam, phòng phụ trách, nhiệm vụ, hạn gốc và kết quả đúng hạn hoặc trễ. Báo cáo dùng chung cách tính với hiệu suất phòng ban. Chỉ tính lần lưu đầu sau mỗi lần giao, giữ kết quả khi đã chuyển bước.

Phần đề xuất ngày mai liệt kê phiếu quá hạn, phiếu đến hạn hôm nay chưa nộp và phiếu đến hạn ngày mai. Chọn từng mục để mở phần điều phối của nhiệm vụ. Bỏ qua việc tạm dừng và phân công đã khép. Danh sách cập nhật khi mở lại trang, không tự đổi hạn, giao lại hay lưu bản chốt ngày. Không đổi cơ sở dữ liệu.

Đạt lint, typecheck, build, 113 kiểm thử và Chromium sáng tối ở bốn kích thước từ 360 đến 1440 px. Đã kiểm tra liên kết điều phối, việc tồn trước khi nộp và kết quả sau khi nộp.

### 09 · Kiểm tra Ollama trong Tích hợp công cụ

Tiếp nối PR #10 trên nhánh studio/09-tools. Quản lý mở **Tích hợp công cụ** và chọn **Kiểm tra Ollama**. Cấu hình OLLAMA_MODEL trên máy chủ Studio theo tên mô hình cục bộ trong ollama list rồi khởi động lại Studio nếu đổi biến môi trường.

Thao tác kiểm tra gọi /api/show tại 127.0.0.1 cổng 11434, từ chối mô hình khai báo chạy từ xa và không theo chuyển hướng. Khi nhận đúng thông tin mô hình, Studio dùng /api/generate với một câu thử cố định, không gửi hồ sơ hay dữ liệu khách. Không tự tải mô hình hoặc lưu kết quả. Tài khoản chỉ xem không được chạy kiểm tra. Không đổi cơ sở dữ liệu.

Máy thử không có Ollama lắng nghe tại cổng 11434. Đã xác nhận trạng thái mất kết nối bằng adapter thực với tên mô hình thử. Phản hồi thành công trong Chromium dùng mô phỏng. Chưa xác minh suy luận trên mô hình thật.

Đạt lint, typecheck, build, 117 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px, gồm màn hình Tích hợp công cụ.

### 09 · Kiểm tra ba nguồn hàng công khai

Tại **Tích hợp công cụ**, quản lý chọn **Kiểm tra ba sàn**. Máy chủ dùng cùng hàm verify với npm run check:markets -- "tai nghe", chạy riêng từng nguồn Shopee công khai, Lazada và Tiki. Mỗi sàn chỉ đối chiếu một kết quả. Khi thành công, hiển thị mã, giá, kích thước ảnh, tình trạng xác minh tồn kho và liên kết. Khi thất bại, hiển thị bước và lỗi. Không gọi Shopee Affiliate, không tạo nhiệm vụ, không ghi dữ liệu. Kết quả chỉ hiện trong lần mở trang này.

Đã chạy CLI và hàm checkMarkets với dữ liệu thật trên Node 24 có --use-env-proxy. Cả hai xác nhận Tiki TK-272420799-272420800, 434.000 đồng, ảnh 280×280. Trang chi tiết báo còn hàng khi kiểm tra. Shopee công khai không đọc được phản hồi tìm kiếm. Lazada từ chối truy cập ở bước tìm kiếm. Kết quả phụ thuộc mạng và thời điểm. Nếu máy chủ cần proxy môi trường, bật NODE_USE_ENV_PROXY=1 khi khởi động Node 24. Chromium dùng dữ liệu mô phỏng.

Đạt lint, typecheck, build, 118 kiểm thử và Chromium sáng tối ở 360, 390, 768, 1440 px. Đã kiểm tra ba kết quả riêng và thông báo giới hạn truy cập trên giao diện.

## 02C.1 · Chất lượng đề xuất và bàn giao

[Đánh giá đã khóa](reports/02C.1.md) gồm 20 mục tiêu phát triển và 40 mục tiêu độc lập. Migration 022, làm rõ cùng ID, lưu token lỗi, kiểm tra kế hoạch và bàn giao v1. Qwen 0.5B không gợi ý đạt 5/20, 10/40 gồm 6 ca dừng bằng quy tắc. Chưa đạt năng lực độc lập. Giữ điều kiện phát hành và phê duyệt thủ công. Chờ chủ dự án quyết định, chưa làm 02C.2.

## 02C.2 — Chờ nghiệm thu kỹ thuật

Đã thử 13 công cụ xác định và luồng sinh câu mở đầu bằng Qwen 1.5B trong lab. 562 kiểm thử tự động và 30 tổ hợp Chromium đạt. Kết quả AI thực tế bị loại vì trả hai câu. Chưa đủ cơ sở nghiệm thu năng lực tự chủ. Xem [báo cáo và ngoại lệ](reports/02C.2.md). Giữ các điều kiện trước production, chưa triển khai 02D.

## 03B · Phân tích thị trường Việt Nam

[Đề nghị nghiệm thu từng phần](reports/03B.md). Nhập tín hiệu có chứng cứ, so hai kỳ, gắn giá tương thích, sàng lọc và duyệt bàn giao trong luồng hiện có. Đã kiểm chứng 10 chủ đề lịch sử, bốn báo cáo lab sang Nguồn hàng. Chưa có chuỗi nhu cầu mua VN hiện hành, chưa được cấp API Google Trends hoặc sàn. Giữ 03A-006 và các ngoại lệ trước. Không bật lịch hoặc triển khai 03C.

## 03C · Điều chỉnh nghiệp vụ theo chỉ thị chủ dự án

Áp dụng [hai cách giao việc và tìm sản phẩm](market/03C_PRODUCT_DISCOVERY.md) từ 03C, không mở 03B.1. Ưu tiên kinh doanh Internet tại Việt Nam, tự bán và Affiliate. Chỉ 7, 30, 90 ngày gần nhất, có thể nghiên cứu sản phẩm mới, độc đáo, có nhu cầu ổn định hoặc có tiềm năng lợi nhuận. Giữ 03B và dữ liệu cũ để đối chiếu. PRD dòng 40–42 và ROADMAP dòng 10 phù hợp, không sửa baseline.

Đã bổ sung sàng lọc nội bộ theo quy tắc trong Giám đốc, Thị trường và Tổng quan, lưu, bỏ qua, duyệt chọn sang Nguồn hàng, công tắc tự tìm và quét tham chiếu qua worker hiện có. Chưa có API khám phá thị trường bên ngoài được cấp quyền, ảnh đủ quyền hay AI tự chủ. Chưa tự động hóa trọn chuỗi sau tìm nguồn. Giữ các điểm duyệt và giới hạn dữ liệu cũ. Chưa đề nghị nghiệm thu toàn bộ 03C.

Kiểm chứng local trên Node 24, pnpm 11.25.0 và PostgreSQL riêng. Cài frozen, lint, typecheck, build, Studio 199/199 (thêm 4), Vite 382/382, server 12/12, Chromium ba cổng × năm kích thước × hai chế độ đạt. Hai lệnh audit không báo lỗ hổng đã biết. Kiểm thử backup đạt 33 ca trước và 20 ca sau phục hồi. Kiểm thử worker đạt nâng cấp đến 028, lỗi DDL chủ đích, cách ly bản phục hồi và quay về thủ công. Chạy riêng --scout-lab ở 390px với dữ liệu mẫu, hai lần khởi động worker thật chỉ làm mới một lần, chọn hồ sơ và chuyển sang Nguồn hàng. Chạy --signals-lab với bốn nhóm lịch sử 03B, không nhóm nào được coi là nhu cầu hiện tại. Chưa đo độ bền lịch cập nhật qua nhiều ngày.
