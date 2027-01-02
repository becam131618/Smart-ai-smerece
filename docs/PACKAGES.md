# Cài đặt và khởi chạy AI Business Studio

Từ gốc nhánh `studio/09-tools`, dùng Node 24 và pnpm 11.25.0 theo packageManager. Gốc là Vite và server Smart AI Commerce. `studio/` là Next.js. Giữ cả hai thư mục khi cài và dựng Studio vì liên kết phụ thuộc trỏ về gốc.

## Cài sạch

Trong thư mục nguồn sạch, nếu chưa có đúng phiên bản pnpm, dùng npm đi cùng Node để cài công cụ một lần.

```sh
npm install --global pnpm@11.25.0
pnpm --version
pnpm install --frozen-lockfile
```

Khi chuyển từ npm, dừng máy chủ và di chuyển hai node_modules cũ cùng bộ đệm studio/.next ra ngoài thư mục làm việc trước khi cài. Giữ riêng tệp cấu hình và dữ liệu, không commit chúng. Nếu frozen báo lệch, kiểm tra manifest và lockfile trong cùng commit. Không sinh package-lock.json.

- Thêm phụ thuộc theo đúng phạm vi bằng `pnpm add -w -E tên-gói@phiên-bản` hoặc `pnpm --dir studio add -E tên-gói@phiên-bản`. Dùng -D cho công cụ phát triển. Kiểm tra nguồn, giấy phép, peer, script cài và diff trước khi nhận thay đổi.
- Chỉ chạy `pnpm install` để cập nhật khóa khi thực sự thay đổi phụ thuộc. Commit pnpm-lock.yaml cùng manifest. Kiểm tra `pnpm audit`, `pnpm why -r tên-gói` và `pnpm ignored-builds`. Không tự động ép bản vá lớn.
- Gốc dùng `pnpm run dev`, `pnpm run build`, `pnpm run preview`. Bản dựng nằm trong dist, cần có dist/sw.js do postbuild tạo. Các lệnh ai, ai:phone và gateway giữ tên cũ. Máy chủ local dùng Vite nên cần cả devDependencies. Nếu chỉ chạy gateway, xem [hướng dẫn](../GATEWAY.md).
- Studio dùng `pnpm --dir studio run dev` hoặc `pnpm --dir studio run build` rồi `pnpm --dir studio run start`. Mở /storefront, /office hoặc /owner. Máy chủ dùng DATABASE_URL của studio_app. Chỉ dùng ADMIN_DATABASE_URL cho khởi tạo riêng và kiểm thử. Xem [dữ liệu](DATABASE.md). Không đưa bí mật vào NEXT_PUBLIC_*.

## Kiểm thử từ gốc

```sh
pnpm run verify:legacy
pnpm --dir studio run lint
pnpm --dir studio run typecheck
pnpm --dir studio run build
STUDIO_SHOTS=/tmp/studio-shots CHROME_PATH=/usr/bin/chromium pnpm run verify:studio
```

Lệnh cuối dùng Bash trên Linux, chạy bằng tài khoản thường. Cần initdb và pg_ctl trong PATH, openssl, curl, Chromium và cổng 54612, 3210 còn trống. Script tạo cụm PostgreSQL tạm, chạy migration hiện có hai lần, kiểm tra RLS và nghiệp vụ, khởi chạy Next với phản hồi mô phỏng và chạy Chromium. Cụm tạm được dừng và dọn khi thoát. Không chạy script trong môi trường production. Các kiểm thử dùng tài khoản ngẫu nhiên. Biến STUDIO_SHOTS là tùy chọn.

Nếu gặp sự cố chuyển đổi, xem [khôi phục npm](ROLLBACK_01C.md).
