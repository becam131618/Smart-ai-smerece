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

## Ollama lab

Chỉ áp dụng cho máy thử dùng dữ liệu giả có sẵn Ollama và model đã được phê duyệt. Không bật dịch vụ trên IP công khai. Phiên bản đã thử là Ollama 0.40.26, model qwen2.5:0.5b, CPU x86-64, 2 CPU và 8 GiB RAM. Không cần GPU. Kiểm tra dung lượng và giấy phép trước khi tải trên môi trường khác. Không dùng API key.

1. Đặt môi trường trong cửa sổ chạy Ollama. Nếu đã chạy dịch vụ, kiểm tra cấu hình, tránh khởi động hai bản cùng cổng.

~~~bash
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_LOADED_MODELS=1 ollama serve
~~~

2. Trong cửa sổ khác ở gốc repository, kiểm tra model có sẵn. Tên và digest phải khớp model cục bộ đã duyệt. Lệnh đánh giá gọi tối đa bảy lần với bộ dữ liệu mẫu hiện tại.

~~~bash
curl -fsS http://127.0.0.1:11434/api/tags
export OLLAMA_MODEL=qwen2.5:0.5b
EVALUATE_LOCAL=yes node studio/tests/evaluate-local.mjs
pnpm --dir studio run build
EVALUATE_LOCAL=yes bash scripts/verify-planner.sh
~~~

Script cần PostgreSQL trong PATH, Chromium, Git có commit nền 02A và các cổng loopback 54624, 3213 trống. Script tạo cụm riêng, không dùng DB production. Có thể đặt CHROME_PATH nếu Chromium ở vị trí khác. Bộ CI thông thường không cần model.

3. Đối với Studio lab tương tác, dùng DB thử đã sao lưu và chạy migration bằng pnpm --dir studio run migrate. Gỡ ADMIN_DATABASE_URL khỏi tiến trình web. Giữ DATABASE_URL cho studio_app và OLLAMA_MODEL ở máy chủ. Khởi động lại Studio theo hướng dẫn triển khai. Dùng Workspace Owner hoặc Manager có tools.use. Tạo mục tiêu tại Giám đốc AI, chọn Phân tích bằng Ollama, xem kết quả, chọn bản nháp rồi duyệt riêng. Lượt đang chạy có thể hủy từ tab khác sau khi tải lại. Nếu không có đề xuất hợp lệ, kiểm tra lý do, chỉnh lại yêu cầu bằng mục tiêu mới hoặc chủ động dùng phương án quy tắc.

4. Khi tắt tính năng, ngừng nhận yêu cầu mới và chờ hoặc hủy lượt còn chạy. Gỡ OLLAMA_MODEL, khởi động lại Studio. Nếu cần khóa cả việc áp dụng bản nháp, thu hồi EXECUTE trên studio.planning như trong scripts/verify-planner.sh. Giữ schema 021. Không hạ schema hoặc phục hồi đè dữ liệu. Dừng Ollama nếu đây là tiến trình riêng của lab.

## 02D · Cập nhật đến migration 024

Từ thư mục gốc, sau khi đặt biến lab theo hướng dẫn trên, chạy `pnpm --dir studio run migrate` đến 024. Chạy web bằng `pnpm --dir studio run build` và `pnpm --dir studio run start --hostname 127.0.0.1` với credential web. Nếu cần tự động, cấp login riêng và chạy `pnpm --dir studio run worker` ở tiến trình khác theo [hướng dẫn khởi động, dừng và phục hồi](ai/WORKER_RUNTIME.md). Không cần worker cho thao tác thủ công.

## 02E · Chạy lab sạch và mở worker

Dùng Linux, Node 24, pnpm theo packageManager (11.25.0), PostgreSQL với pgcrypto, initdb, pg_ctl, pg_dump, pg_restore và psql cùng phiên bản trong PATH. Chạy dưới tài khoản hệ điều hành thường, có đủ dung lượng tạm, đặt CHROME_PATH trỏ tới Chromium. Từ gốc repo trên checkout sạch, giữ lịch sử Git cho ca nâng cấp.

```bash
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm run verify:legacy
pnpm --dir studio run lint
pnpm --dir studio run typecheck
pnpm --dir studio run build
pnpm run verify:studio
pnpm audit
pnpm audit --prod
bash scripts/verify-backup.sh
bash scripts/verify-worker.sh
bash scripts/verify-soak.sh
```

verify:studio tự dựng database tạm, áp dụng migration hai lần, tạo vai trò thử, khởi động bản build Next trên loopback cổng 3210, thử Chromium và dọn cụm. Không dùng tên role lab trùng vai trò bên ngoài. Muốn vận hành lâu hơn trên cụm lab riêng, đặt ADMIN_DATABASE_URL và DATABASE_URL cho migration theo hướng dẫn đầu tài liệu rồi chạy `pnpm --dir studio run migrate`. Từ 025 phải làm theo [xác nhận môi trường](ai/WORKER_RUNTIME.md) trước khi bật worker. Không chia sẻ biến quản trị với dịch vụ web hoặc worker. Không chạy lại migration để tự mở khóa. Mở hai terminal riêng cho hai tiến trình Node nếu cần. Chế độ thủ công không cần kích hoạt worker.
