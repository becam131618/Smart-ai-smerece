# Chuyển 014 → 015 trên dữ liệu thử nghiệm

Không chạy trên production. 001–014 giữ nguyên. migrate.mjs kiểm SHA-256 từng SQL, chạy tuần tự trong transaction có advisory lock. [verify-upgrade.sh](../../scripts/verify-upgrade.sh) cần commit c8a2bda33c16c68b2111548c3ff213e11884547a trong Git local, Node 24, gói đã cài và bộ công cụ PostgreSQL 19. Chạy từ gốc bằng `bash scripts/verify-upgrade.sh`. Không chạy trong checkout nông thiếu commit nền.

1. Khởi tạo cụm loopback 54615. Trích xuất trình chạy và bài kiểm thử cũ bằng git archive. Dùng fixture gồm tài khoản nền tảng, ba văn phòng có nghiệp vụ và văn phòng Legacy với thông tin đăng nhập ngẫu nhiên.
2. Chụp ID, email, thông tin xác thực, office_id và role cũ, các trường văn phòng cũ, toàn bộ task trừ assignee mới, toàn bộ ledger, audit và tổng sổ. Giữ trong thư mục tạm quyền riêng, không in nội dung. Sao lưu trước 015.
3. Kiểm tra lỗi ở bản sao failed. Tạo JSON lịch sử sai kiểu. Xác minh lỗi constraint dossier_shapes, 14 phiên bản còn nguyên và không tồn tại bảng thành viên sau rollback.
4. Chạy migration hợp lệ hai lần. Đối chiếu bản chụp theo ID bằng cmp, kiểm tra ánh xạ không có quyền thêm và đăng nhập lại. Thử chỉ định chủ đầu tiên và kiểm tra audit, từ chối chỉ định lần hai, sau đó rollback thử nghiệm chỉ định.
5. Kiểm tra bản sao fallback với trình chạy và RLS cũ. Xem [phục hồi](MIGRATION_ROLLBACK.md).

|Trước|Sau trên bản sao|Chênh lệch cần thông báo|
|---|---|---|
|owner không thuộc văn phòng|Platform Owner, không tạo membership|Không mặc định xem sổ hoặc nhiệm vụ khách hàng|
|manager|manager active ở văn phòng cũ|Mất quyền tài chính và sử dụng công cụ mặc định. Chủ phải cấp lại từng quyền sau xác minh|
|viewer|viewer active ở văn phòng cũ|Không còn quyền đọc tài chính mặc định|
|Đăng ký mới sau 015|workspace_owner của văn phòng vừa tạo|Không thay vai trò nền tảng|

Bản sao 014 có ba Manager và một Viewer. Bốn văn phòng thử A, B, C, Legacy cần xác nhận chủ. Không dùng người tạo nhiệm vụ hay thành viên duy nhất để suy ra chủ. Chưa tiếp cận dữ liệu thật, chưa thể liệt kê tài khoản thật. Trước triển khai phải lập danh sách hạn chế truy cập gồm ID văn phòng, ID tài khoản, vai trò hiện tại và quyền mất đi. Chốt chủ, thông báo, xác nhận cấp lại và kế hoạch hỗ trợ trước thời điểm chuyển.

## Kiểm tra chỉ đọc cho người quản trị sau nâng cấp thử

```sql
select o.id, m.account_id, m.role
from studio.offices o
left join studio.office_memberships m on m.office_id=o.id
where not exists (
  select 1 from studio.office_memberships x
  where x.office_id=o.id and x.role='workspace_owner' and x.status='active'
);
```

Sau khi kiểm tra chứng từ và danh tính, người vận hành được ủy quyền xác thực riêng người phê duyệt Platform Owner. Trong giao dịch quản trị, gọi confirm_first_owner với ID văn phòng, Manager đã xác minh và ID quản trị phê duyệt. Kiểm tra audit và chỉ commit nếu trùng hồ sơ. Hàm khóa dòng văn phòng, không cấp EXECUTE cho studio_app. Không có giao diện chuyển quyền. Trường hợp không có Manager phù hợp cần phê duyệt riêng.

Nếu phát hiện FK sai, thành viên không hợp lệ, lịch sử hoặc cấu trúc JSON sai, dừng và giữ bản gốc. Lập danh sách ID chịu ảnh hưởng, xác minh với chủ rồi thử lại từ bản sao sạch. Không sửa checksum, bỏ constraint hoặc tự xóa bản ghi.
