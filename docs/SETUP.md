# Cài sạch và kiểm tra nền móng

Dùng Linux x64, Node 24, PostgreSQL 19 có pgcrypto và các lệnh máy khách lẫn máy chủ trên PATH, Chromium, curl, OpenSSL và certutil của NSS. Dùng tài khoản hệ điều hành thường để initdb. Các script cần Bash, GNU coreutils và thư mục tạm có quyền thực thi. Kiểm tra dung lượng trước khi build.

1. Từ thư mục Git của dự án, kiểm tra `git status -sb` và `git rev-parse HEAD`. Giữ lại checkout đầy đủ cho bài thử cần lịch sử Git. Có thể xuất riêng bản sạch để xác nhận build.

```bash
clean=$(mktemp -d)
git archive HEAD | tar -x -C "$clean"
cd "$clean"
node -v
# Chỉ cài công cụ nếu thiếu phiên bản quy định
npm install --global pnpm@11.25.0
pnpm -v
pnpm install --frozen-lockfile
pnpm audit
pnpm audit --prod
pnpm run verify:legacy
pnpm --dir studio run lint
pnpm --dir studio run typecheck
pnpm --dir studio run build
```

2. Xuất CHROME_PATH trỏ tới Chromium thực tế, ví dụ `export CHROME_PATH="$(command -v chromium)"`. Dừng dịch vụ đang chiếm các cổng thử, không trỏ tới dữ liệu thật.

```bash
pnpm run verify:studio
bash scripts/verify-backup.sh
bash scripts/verify-foundation.sh
```

Các lệnh tự tạo cụm PostgreSQL riêng, sinh mật khẩu tạm, chạy migration, tạo tài khoản thử rồi dọn cụm. Đặt STUDIO_SHOTS thành đường dẫn tuyệt đối riêng trước verify:studio nếu cần ảnh. Chỉ chọn ảnh chứa dữ liệu giả sau khi kiểm tra. Xem [triển khai lab](DEPLOYMENT.md) để giữ dữ liệu sau khi chạy.

3. Trên checkout Git đầy đủ có commit 22750c8, chạy `bash scripts/verify-identity-upgrade.sh`. Lệnh dùng git archive mốc cũ. Với lab xác thực, cài pyotp trong Python riêng, trỏ AUTH_BIN và MAIL_BIN tới binary đã xác minh theo [hướng dẫn phục hồi](security/BACKUP_RESTORE.md) và [digest](reports/01D.4.md). Chạy `bash scripts/verify-auth.sh`. Không công khai các cổng này. Bài thử chờ hơn hai phút để làm mới phiên.

Xem thêm [quản lý package](PACKAGES.md) và [quyền dữ liệu](DATABASE.md). Không dùng chung node_modules hay .next từ bản cũ.
