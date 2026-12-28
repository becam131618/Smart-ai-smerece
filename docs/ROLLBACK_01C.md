# Khôi phục npm từ mốc 01B

Bản sao tham chiếu là cây Git tại `bdc2208a9dabebe88eea902fdde639f621529ced`. Hai package.json, hai package-lock.json, scripts, vite.config.ts, studio/next.config.ts, tsconfig, ESLint, PostCSS, hướng dẫn và workflow Studio đều nằm trong commit này. Không lưu node_modules, .env hoặc DB vào Git.

## Diễn tập độc lập trên Linux

Chạy từ gốc. Dùng Node 24, npm 11, Bash, PostgreSQL với initdb và pg_ctl trong PATH và Chromium như [hướng dẫn](PACKAGES.md). Dừng bộ thử khác trên 3210 và 54612. Chỉ dùng máy thử sạch, không nạp cấu hình production.

```bash
set -euo pipefail
base=bdc2208a9dabebe88eea902fdde639f621529ced
git cat-file -e "$base^{commit}"
dest=$(mktemp -d)
git archive "$base" | tar -x -C "$dest"
cd "$dest"
npm ci --no-audit --no-fund
npm run lint
npm test
npm run test:server
npm run build
test -s dist/sw.js
cd studio
npm ci --no-audit --no-fund
npm run lint
npm run typecheck
npm run build
```

Trong thư mục studio của bản khôi phục, dùng các bước khởi tạo PostgreSQL riêng và Chromium của `../.github/workflows/studio.yml` tại chính mốc 01B. Thay RUNNER_TEMP bằng thư mục tạm riêng, google-chrome bằng đường dẫn Chromium nếu cần. Khởi tạo cụm trống, chạy npm run migrate hai lần, npm test, chạy Next không cấp ADMIN_DATABASE_URL và npm run test:browser với fixture. Dừng Next và pg_ctl sau thử. Kỳ vọng 382 + 12 + 123 bài đạt, kiểm tra cả ba cổng. Không chạy migration trên DB đang dùng.

## Nếu phải quay lại sau phát hành

1. Dừng phát hành, ghi SHA hiện hành và lưu thay đổi chưa commit của chủ dự án riêng. Với cây bẩn, không áp dụng lệnh hoàn tác. Chạy diễn tập trên bản trích độc lập trước.
2. Tìm commit 01C bằng git log và kiểm tra git show. Nếu chưa có thay đổi phụ thuộc về sau, dùng `git revert --no-commit <SHA-01C>` trên cây sạch. Giữ báo cáo, ảnh và lịch sử tiến độ bằng cách phục hồi riêng các đường dẫn tài liệu bàn giao từ HEAD trước khi commit. Nếu có thay đổi sau 01C, đối chiếu từng hunk, giữ chức năng và phụ thuộc mới, giải quyết xung đột trước khi tiếp tục hoặc dùng git revert --abort khi đang xung đột.
3. Đối chiếu cả hai manifest, khóa npm, workflow, lệnh build, cấu hình Next và tài liệu vận hành. Không để khóa pnpm hoạt động đồng thời. Di chuyển thư mục phụ thuộc và cache cũ ra ngoài cây rồi cài sạch, dựng lại và chạy đầy đủ kiểm thử như trên. Không đổi schema hoặc thông tin xác thực.
4. Ghi kết quả vào PROGRESS, kiểm tra diff, commit hoàn tác và push bình thường trên nhánh được duyệt khi đạt. Không reset hay force push. Nếu lỗi, giữ bản chạy tốt gần nhất và dừng phát hành.
