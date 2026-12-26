// Công cụ cục bộ chỉ dành cho quản trị CSDL. Không nâng quyền tài khoản web.
import { Client } from "pg";
import { z } from "zod";
export async function provision(email, password) {
  const connectionString = process.env.ADMIN_DATABASE_URL;
  if (
    !connectionString ||
    !z.email().max(254).safeParse(email).success ||
    !z.string().min(16).max(128).safeParse(password).success
  )
    throw Error("Cần quyền quản trị, email mới và mật khẩu 16–128 ký tự");
  const db = new Client({ connectionString });
  await db.connect();
  try {
    await db.query(
      `insert into studio.accounts(email,password_hash,role) values(lower($1),public.crypt(encode(sha256(convert_to($2,'UTF8')),'hex'),public.gen_salt('bf',12)),'owner')`,
      [email, password],
    );
  } finally {
    await db.end();
  }
}
if (import.meta.main)
  await provision(
    process.env.STUDIO_OWNER_EMAIL,
    process.env.STUDIO_OWNER_PASSWORD,
  ).catch(() => {
    console.error(
      "Không tạo được chủ hệ thống. Kiểm tra quyền CSDL, email mới và mật khẩu 16–128 ký tự.",
    );
    process.exitCode = 1;
  });
