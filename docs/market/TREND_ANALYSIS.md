# Cửa sổ 03C

Cắt theo ngày UTC từ hôm nay trừ N−1 đến hôm nay, N bằng 7, 30 hoặc 90. Không yêu cầu 180 ngày. Khi đủ giá trị, so trung bình 3 ngày đầu với 3 ngày cuối trong 7 ngày, 15 với 15 trong 30 ngày, 45 với 45 trong 90 ngày. Ngày giữa kỳ 7 ngày chỉ tham gia trung bình toàn kỳ. Dữ liệu thiếu chỉ hiện thống kê các mốc có thật. Ứng viên không cần đủ kỳ. So chênh lệch hai phần chỉ là chỉ báo, chưa chứng minh ổn định hay nhu cầu mua. Báo cáo cũ hiện theo thời điểm lập, không dùng chiều biến động cũ cho danh sách hôm nay.

Xem [quy trình hiện hành](03C_PRODUCT_DISCOVERY.md). Phần v1 dưới đây chỉ để đối chiếu lịch sử.

# Phân tích v1 · studio/lib/research.ts

Mỗi chuỗi có một từ khóa, chỉ tiêu, nguồn và tham chiếu bản xuất. Trùng bốn trường sau chuẩn hóa NFC, chữ thường với cùng ngày đầu và dãy giá trị thì chỉ tính một lần. Khác nội dung với cùng định danh gây mâu thuẫn. Hai chuỗi cùng từ khóa, chỉ tiêu và ngày cuối nhưng khác chiều cũng chặn đề xuất. Không cộng nguồn hoặc coi hai lần đọc là hai xác nhận. Chưa tự phát hiện mọi khác biệt về địa bàn, sai số đo hoặc dữ liệu khai gian.

## Hai kỳ

Với N bằng 7, 30, 90 hoặc 365, lấy 2N ngày cuối trong cùng chuỗi. Thiếu ngày hoặc có dấu ? trong cửa sổ thì không so sánh và không vẽ đồ thị. A bằng tổng N ngày trước chia N, B bằng tổng N ngày sau chia N. B lớn hơn A là tăng, nhỏ hơn là giảm, bằng nhau là ổn định theo trung bình. Không chia cho mốc 0, không suy ra ý nghĩa thống kê. Đồ thị từng chuỗi có gốc 0, trục ngang theo ngày, mức cao nhất theo mẫu với sàn 1. Với N đến 90, nếu đủ dữ liệu còn đối chiếu chiều thay đổi của hai kỳ lùi đúng 365 ngày. Cùng tăng hoặc cùng giảm chỉ là dấu hiệu cần xem lại mùa vụ, chưa hiệu chỉnh ngày lễ hoặc năm nhuận.

Không so cường độ 0–100 giữa các bản xuất. Không phân tích hạng năm như dữ liệu ngày. Chuỗi kết thúc trước ngày lập trừ 7 ngày hoặc thuộc bảng năm bị gắn cũ. Kết luận đóng theo ngày lập. Khi tái sử dụng phải kiểm tra lại độ mới.

## Giá cộng đồng

Giới hạn 50 quan sát trong trang hoặc tối đa 50 phiên bản đến mốc đã ghim trong báo cáo. Tách từng hồ sơ Open Prices theo mã sản phẩm, điểm bán, quy cách, đơn vị, biến thể, tiền tệ, khu vực và phiên bản adapter. 03A loại giá giảm, chỉ nhận sản phẩm có mã, dùng mã đóng gói làm căn cứ khi không có nhãn biến thể. Không suy rộng ra biến thể khác. Loại báo giá khai báo, hồ sơ thiếu điểm bán hoặc đơn vị. Không quy đổi tiền, không coi giá bán là giá vốn.

Một điểm bán mỗi nhóm. Lặp giá trong ngày tính một lần, khác giá cùng ngày yêu cầu xác minh. Tính min, max, hiệu max − min, trung bình cộng theo ngày quan sát và trung vị (trung bình hai số giữa khi chẵn). Cần ít nhất hai ngày mới tính giá cuối trừ đầu. Không nội suy ngày trống. Dữ liệu giá đơn lẻ không chứng minh nhu cầu.
