# Thành viên đa văn phòng · 01D.2

Áp dụng ở môi trường thử nghiệm với [migration 015](../../studio/db/015.sql). Đặc tả 01D.2 thay thế phần đề xuất về Viewer và đăng ký ở 01D.1. Dữ liệu của các tài liệu 001–014 là mốc lịch sử.

```text
accounts.id ──┬── sessions(account_id, active_office) → membership
              └── office_memberships(account_id, office_id) ← offices.id
                    ├── role, status, permissions
                    ├── tasks(assignee, office_id) → ledger(task_id, office_id)
                    └── ledger(actor hoặc void_actor, office_id)
audit.actor → accounts, audit.office_id → offices
```

ID nghiệp vụ, email và cách kiểm tra mật khẩu giữ nguyên. accounts.role = owner với office_id NULL là quyền nền tảng. Các giá trị manager, viewer và office_id cũ được giữ để tương thích. Không suy quyền văn phòng từ chúng. accounts.enabled kiểm soát khóa toàn hệ thống. Khóa tài khoản thường từ /owner thu hồi tất cả phiên của tài khoản, không đổi vai trò của người đó.

**Tư cách thành viên.** ID UUID, cặp account_id và office_id duy nhất, FK hai phía, invited_by, thời gian tạo và cập nhật, chỉ mục (office_id,status,role). active có thể dùng, disabled tạm dừng, revoked đã thu hồi. Hai trạng thái sau xóa phiên đang ở văn phòng đó. Kích hoạt lại đòi hỏi đăng nhập hoặc chọn lại từ phiên hợp lệ. Không xóa cứng. Chọn lại cùng ID trong biểu mẫu thêm sẽ cập nhật bản ghi hiện có, không tạo bản thứ hai.

**Cách dùng.** Tại Cài đặt, người dùng xem mã tài khoản của mình. Chủ văn phòng xác minh mã ngoài hệ thống trước khi thêm. Không tìm theo email, không gửi thư. Chủ chọn vai trò, trạng thái và quyền rồi lưu. Không cho đổi chính mình, gán chủ mới, thêm quản trị nền tảng hoặc chỉnh một chủ hiện có. Chưa có chuyển quyền sở hữu. Mọi thay đổi qua manage_member có nhật ký. Giữ quyền quản trị thành viên cho chủ văn phòng.

**Đăng ký.** authenticate tạo tài khoản, văn phòng, membership workspace_owner và phiên trong cùng giao dịch. Đăng nhập lại chọn membership đang hoạt động được tạo sớm nhất, dùng id để phân định khi trùng thời gian. Nếu không còn văn phòng hợp lệ, tài khoản thường không nhận phiên. Không đổi thuật toán mật khẩu, không tạo dự án Supabase.

**Chuyển văn phòng.** Header có bộ chọn khi có ít nhất hai văn phòng hợp lệ. switch_office kiểm tra văn phòng cũ, người đang đăng nhập, membership đích và trạng thái văn phòng. Thay đổi chỉ phiên hiện tại. Tab cùng cookie chia sẻ lựa chọn. Hai browser context có thể chọn khác nhau. Các form tạo việc, nhập nguồn, quét và quản lý gửi phạm vi lúc mở để đối chiếu máy chủ. ID nhiệm vụ hiện có còn bị kiểm tra theo tenant và version. Không lưu quyền trong localStorage.

**Thực hiện nhiệm vụ.** Trong Công việc, quản lý hoặc chủ dùng mã tài khoản thành viên đang hoạt động để phân công. Member chỉ thấy nhiệm vụ được giao, nhập kết quả gửi duyệt vào history. Xem lại kết quả trong lịch sử và dùng bước duyệt hiện có. Không thêm quy trình AI hay tự động duyệt.
