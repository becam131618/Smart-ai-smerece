import { Client } from "pg";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const admin = process.env.ADMIN_DATABASE_URL;
const url = new URL(process.env.DATABASE_URL);
if (!admin || url.username !== "studio_app" || url.password.length < 16)
  throw Error("Cần URL quản trị và URL studio_app với mật khẩu mạnh");
const db = new Client({ connectionString: admin });
await db.connect();
try {
  await db.query("begin");
  await db.query("select pg_advisory_xact_lock(260102)");
  await db.query(
    "create table if not exists public.studio_migrations(version int primary key,checksum text not null)",
  );
  for (const version of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]) {
    const sql = await readFile(
      new URL("./" + String(version).padStart(3, "0") + ".sql", import.meta.url),
      "utf8",
    );
    const hash = createHash("sha256").update(sql).digest("hex");
    const done = (
      await db.query(
        "select checksum from public.studio_migrations where version=$1",
        [version],
      )
    ).rows[0];
    if (done && done.checksum !== hash)
      throw Error("Migration đã đổi " + version);
    if (!done) {
      if (version === 1) {
        const { rows } = await db.query(
          "select format('create role studio_app login nosuperuser nobypassrls password %L',$1::text) as ddl",
          [decodeURIComponent(url.password)],
        );
        await db.query(rows[0].ddl);
      }
      await db.query(sql);
      await db.query("insert into public.studio_migrations values($1,$2)", [
        version,
        hash,
      ]);
    }
  }
  await db.query("commit");
  console.log("Đã kiểm tra migration 001, 002, 003, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015, 016, 017, 018, 019, 020, 021, 022, 023, 024, 025, 026, 027 và 028");
} finally {
  await db.end();
}
