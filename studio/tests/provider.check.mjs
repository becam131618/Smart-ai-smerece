import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { labMode } from "../lib/auth-provider.ts";

test("Cấu hình sai không chuyển về đăng nhập cũ",()=>{
  assert.equal(labMode(),false);
  process.env.STUDIO_AUTH="supabase-lab";
  try {assert.throws(()=>labMode())} finally {delete process.env.STUDIO_AUTH}
});

test("Giới hạn dùng chung và tách quyền liên kết khỏi Studio",async()=>{
  assert.equal(process.env.STUDIO_TEST_DB,"isolated");
  const db=new Client({connectionString:process.env.DATABASE_URL});
  await db.connect();
  try {
    const mail=randomUUID()+"@example.org";
    for(let i=0;i<11;i++){
      const {rows:[{ok}]}=await db.query("select studio.allow_auth($1) ok",[i%2?mail:mail.toUpperCase()]);
      assert.equal(ok,i<10);
    }
    await assert.rejects(db.query("select studio.exchange_identity($1)",[randomUUID()]),{code:"42501"});
    await assert.rejects(db.query("select * from studio.auth_links"),{code:"42501"});
  } finally {await db.end()}
});
