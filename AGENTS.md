# Quy tắc phát triển

- Dùng bản checkout hiện tại. Không tạo worktree nếu người dùng chưa yêu cầu.
- Dùng Node 24, npm ci và giữ package-lock.json đồng bộ. Chạy npm run lint, npm test và npm run build trước khi bàn giao.
- Giữ tiếng Việt, hỗ trợ sáng/tối và thử màn hình 360 px. Chỉ hiển thị thao tác hoạt động. Ghi rõ phần mô phỏng.
- Tách giao diện, nghiệp vụ và adapter. Thêm kiểm thử cho thay đổi nghiệp vụ. Khi đổi schema phải có kế hoạch di chuyển dữ liệu và kiểm tra bản sao lưu cũ.
- Không đưa bí mật vào frontend, Git hoặc dữ liệu mẫu. Không gọi dịch vụ trả phí, đăng bài, tạo đơn, ghi nhận doanh thu hoặc gửi tin thật khi thử nghiệm.
