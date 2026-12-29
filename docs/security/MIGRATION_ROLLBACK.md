# Khôi phục 01D.2

015 thay đổi hợp đồng configure, nguồn role và quyền, định dạng phiên, quyền truy vấn tasks và các bảng. Code cũ không tương thích đầy đủ với schema mới. Git revert riêng lẻ không phục hồi hệ thống.

- Lỗi trước commit SQL được transaction của migrate.mjs hoàn tác. Thử nghiệm trên bản sao sai cấu trúc JSON xác nhận dừng tại 014. Chỉ chạy lại sau khi tìm nguyên nhân và có dữ liệu phù hợp.
- Sau khi chuyển, nếu sai ID, số tiền hoặc quyền, ngừng ghi, cô lập dịch vụ và thu hồi phiên. Sao lưu cả trạng thái hiện tại. Khôi phục bản trước thay đổi vào database mới có role tương thích. Không ghi đè nguồn và không phát lại token từ dump.
- Đối soát dữ liệu sau mốc sao lưu. Mô hình 014 không biểu diễn được mọi membership. Giữ bản 015 và lịch sử riêng, lập danh sách xung đột để chủ duyệt. Không tự quy về một văn phòng. Chỉ mở lại nếu có thể bảo toàn dữ liệu và quyền. Đặc biệt 014 cho Viewer đọc sổ, không mở lại quyền cũ nếu chưa có biện pháp bảo vệ được duyệt.
- Dùng phiên bản ứng dụng tương ứng, yêu cầu đăng nhập mới, kiểm lại migration, quyền, khóa ngoại, tổng sổ, nhiệm vụ và web trước chuyển lưu lượng. Ghi nhận thao tác quản trị.

Đã kiểm chứng cục bộ bằng git archive mã quản trị và bộ test 014, pg_restore sang fallback, đối chiếu bản ghi chính, loại phiên cũ trên bản sao, xác thực lại và chạy 20 ca PostgreSQL/RLS. Chưa diễn tập chuyển lưu lượng, phục hồi khác máy, web 014 sau phục hồi hoặc hợp nhất dữ liệu thật phát sinh sau 015. Không có migration hạ cấp xóa cột.
