# Xác minh và bàn giao dữ liệu giá

## Luồng vận hành

1. Đăng nhập bằng chủ văn phòng hoặc quản lý có tools.use và finance.read. Giao mục tiêu kinh doanh có hình thức Affiliate hoặc Bán hàng ở Giám đốc, duyệt kế hoạch có hai bước đầu market và source. Giữ thủ công.
2. Mở Thị trường, đọc Open Prices theo từ khóa hoặc nhập từng báo giá HTTPS. Xem nguồn, giá, mã, quy cách, ngày, tiền tệ, mã kiểm tra và trường thiếu. Nguồn công bố không bảo đảm còn bán. Nếu không thấy hàng trong lô mới, không kết luận sản phẩm bị xóa.
3. Chọn phiên bản mới nhất, chọn mục tiêu và trình duyệt. Đối chiếu chi tiết với URL bằng chứng, kiểm tra nguồn gốc, giá có điều kiện, biến thể, quyền sử dụng, ngày và tiền tệ. Nếu thiếu dữ liệu quan trọng hãy từ chối, bổ sung hồ sơ và trình lại. Soát lại phiên bản nếu có quan sát mới trong lúc chờ duyệt.
4. Người duyệt chấp nhận tại Giám đốc. Nguồn hàng và Sản phẩm cho xem hồ sơ, trạng thái duyệt và liên kết mục tiêu. Chỉ nội dung tham chiếu được bàn giao, không sao chép giá sang nhật ký chung. Bổ sung điều kiện nhà cung cấp ở bước tiếp theo. Không tự khởi chạy Marketing hay biến ngoại tệ thành VND.

## Bằng chứng và giới hạn

Hai lần truy vấn tại 13:57:42 và 13:58:17 UTC ngày 2027-01-01 theo đồng hồ lab cùng khớp 12 mã trên 4 từ khóa. Xem [dữ liệu tối thiểu và ghi công ODbL](../reports/03A/open-prices.json). Cùng địa điểm 8312, ngày giá 2026-12-20, tiền tệ USD. Không phải hai thời điểm người bán thay đổi giá. Không suy diễn xu hướng. Trường detail=true khi đọc riêng /api/v1/prices/{ref} và tính lại cùng checksum từ bản chuẩn hóa. null khi chưa đọc chi tiết. Đây là so khớp nội bộ cùng nguồn, không xác minh tại cửa hàng.

| Mã lần công bố | Mã hàng | Tên rút gọn | Quy cách | USD |
|---|---|---|---|---:|
| 385660 | 0881334016413 | Original Blend | 16 oz | 17.99 |
| 385659 | 0881334016451 | French Vanilla Ground Coffee | 18 oz | 17.99 |
| 385635 | 0810063345037 | Organic Power Surge | 10 oz | 16.99 |
| 385629 | 0810063342999 | Vanilla Flavored Coffee | 10oz | 16.99 |
| 385679 | 0089686180657 | Mi goreng Fried Noodles | 75 g | 2.49 |

Năm dòng trên đối chiếu ID, tên, URL chi tiết theo ID, quy cách, điểm bán, tiền tệ, giá và ngày. Không có mã biến thể độc lập. Trong bảy hồ sơ còn lại, 385644 ghi quy cách “4” chưa rõ đơn vị. Không quy đổi giá trên đơn vị. Chưa có bằng chứng hoa hồng, tư cách, tồn kho, lượt bán hay đánh giá. Không dùng làm gợi ý mua hàng hoặc khẳng định nhu cầu.

## Kiểm thử âm

- observations.check.mjs dùng fixture cho 403, 404, 429, 503, redirect, lỗi đọc, timeout luồng, sai MIME/schema, quá sâu, quá lớn, dữ liệu thiếu, giá âm, mã sai, khuyến mãi, lặp bản ghi, IP riêng, metadata, URL và chỉ thị độc hại. Không cố ý gây quá tải hoặc lỗi trên dịch vụ thật. Không thử can thiệp DNS thật.
- PostgreSQL thật với dữ liệu thử kiểm tra đổi biến thể, nhiều phiên bản, gửi lại ticket, trước duyệt, mất quyền, khác văn phòng, dữ liệu không vào steps, duyệt và chặn draft khi thiếu đầu vào. Thử hạn mức, hủy và gián đoạn worker ở bộ điều phối chung. Không có thu thập nền. Không chứng minh mọi ca lỗi trên từng nguồn.
- Không kiểm tra CSV vì phiên bản này chỉ có biểu mẫu một dòng. Không đưa URL, dữ liệu thu thập hoặc bằng chứng vào lệnh thực thi, prompt hoặc HTML thô. API 404 không xóa quan sát đã có.

## 03B · Kiểm chứng tín hiệu

Đối chiếu [nguồn](DATA_SOURCES.md), tên bảng Cách làm, vùng VN, năm và hạng của từng từ khóa. SHA-256 trong [bằng chứng](../reports/03B/vn.json) xác định nội dung trang ở lần đọc, không chứng minh điều kiện thương mại. Nhóm chủ đề là phân loại nghiên cứu của lab. Ngày tải khác kỳ quan sát. Không dùng thứ hạng để thay số lượt tìm. Đã kiểm tra trên hai bảng năm, chưa xác minh nhu cầu mua hay liên hệ với SKU cụ thể.

Sau build, chạy `bash scripts/verify-studio.sh --signals-lab` trên lab cô lập. Chromium phát lại dữ kiện thực đã trích, kiểm tra từng báo cáo chờ duyệt, duyệt bằng tài khoản thử, so bằng PostgreSQL đầu ra market với đầu vào source. Không gọi mạng ngoài trong bài này. Bộ mặc định dùng dữ liệu mẫu riêng. Không cộng hai bộ vào số hồ sơ thị trường thật.
