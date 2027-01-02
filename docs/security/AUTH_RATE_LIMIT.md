# Giới hạn xác thực 017

Server Actions sign và lifecycle gọi auth_gate trong giao dịch riêng trước thao tác. Trong cửa sổ 15 phút, tổng tối đa 1.000, mỗi luồng 500, mỗi email chuẩn hóa và luồng 5 (đăng nhập 10). UPSERT theo thứ tự cố định. Dọn bucket cũ khi gọi. Đăng nhập và recovery tách nhau để giảm khóa nhầm. Hàm allow_auth cũ còn để tương thích.

Đã thử 12 lượt recovery đồng thời trên pool, 5 lượt được phép và login vẫn được phép. Chưa xác minh tải trên nhiều nguồn. Header IP không tham gia quyết định. Không công khai cổng GoTrue. Trước phát hành cần proxy ghi đè forwarded headers, giới hạn theo nguồn thực và kiểm chứng đường gọi trực tiếp, nghẽn bộ đếm tổng và dọn bucket khi lưu lượng cao.
