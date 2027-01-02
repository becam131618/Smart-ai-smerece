import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { provision } from "../db/owner.mjs";
import { Client, Pool } from "pg";

test("Ba văn phòng, tái sử dụng kết nối và ghi đồng thời", async () => {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  for (const key of ["DATABASE_URL", "ADMIN_DATABASE_URL"]) {
    assert.equal(new URL(process.env[key]).hostname, "127.0.0.1");
  }
  const admin = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  await admin.connect();
  async function as(token, sql, args = []) {
    const db = await pool.connect();
    try {
      await db.query("begin");
      await db.query("select set_config('studio.token',$1,true)", [token]);
      const { rows } = await db.query(sql, args);
      await db.query("commit");
      return rows;
    } catch (err) {
      await db.query("rollback");
      throw err;
    } finally {
      db.release();
    }
  }
  async function account(name) {
    const [{ token }] = await as("", "select studio.authenticate($1,$2,$3) token",
      [randomUUID()+"@example.org", randomUUID(), name]);
    const [me] = await as(token, "select * from studio.me()");
    return { ...me, token };
  }
  const create = token => as(token, "select studio.task_action('create',null,null,'Kiểm tra') id");
  async function once(fn, reason) {
    const results = await Promise.allSettled([fn(), fn()]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    const failure = results.find(r => r.status === "rejected").reason;
    if (reason === "quota") assert.equal(failure.message, reason);
    else assert.equal(failure.code, reason);
  }
  try {
    const [a,b,c] = await Promise.all(["A","B","C"].map(account));
    const mail = randomUUID()+"@example.org", password = randomUUID();
    await provision(mail,password);
    const [owner] = await as("", "select studio.authenticate($1,$2) token",[mail,password]);
    const config = (n,revision=0) => as(owner.token,"select studio.configure($1,true,$2,$3)",[a.office_id,n,revision]);
    await once(() => config(2),"P0002");
    assert.equal((await as(owner.token,"select id from studio.audit where office_id=$1",[a.office_id])).length,1);
    await config(1,1);
    await once(() => create(a.token),"quota");
    await create(b.token);
    await create(c.token);
    const tasks = [];
    for (const u of [a,b,c]) {
      const rows = await as(u.token,"select id,office_id from studio.tasks");
      assert.deepEqual(rows.map(r => r.office_id),[u.office_id]);
      tasks.push(rows[0].id);
    }
    assert.equal(new Set(tasks).size,3);
    for (const sql of [
      "insert into studio.tasks(title,office_id) values('Khác',$1)",
      "update studio.tasks set paused=true where office_id=$1",
      "delete from studio.tasks where office_id=$1",
    ]) await assert.rejects(as(a.token,sql,[b.office_id]),{code:"42501"});
    const act = (id,v,op) => as(a.token,"select studio.task_action($1,$2,$3,'Đã xem')",[op,id,v]);
    await assert.rejects(act(tasks[1],0,"pause"),{code:"P0002"});
    await assert.rejects(act(tasks[2],0,"approve"),{code:"P0002"});
    const clients = await Promise.all([pool.connect(),pool.connect()]);
    try {
      for (const db of clients) {
        assert.equal((await db.query("select * from studio.me()")).rowCount,0);
        assert.equal((await db.query("select id from studio.tasks")).rowCount,0);
      }
    } finally { clients.forEach(db => db.release()); }
    const id = tasks[0];
    const sheet = (v,room) => as(a.token,"select studio.save_sheet($1,$2,$3,$4)",[id,v,room,{name:"Mẫu"}]);
    await sheet(0,"source");
    await once(() => act(id,1,"pause"),"P0002");
    await act(id,2,"resume");
    await once(() => act(id,3,"approve"),"P0002");
    await act(id,4,"approve");
    const post = () => as(a.token,"select studio.post_ledger($1,5,'income',100,date '2025-01-01',null,null,'Mẫu')",[id]);
    await once(post,"P0002");
    assert.equal((await as(a.token,"select id from studio.ledger")).length,1);
    assert.equal((await as(b.token,"select id from studio.ledger")).length,0);
    await act(id,6,"approve");
    await sheet(7,"customers");
    await admin.query("update studio.office_memberships set role='viewer' where account_id=$1",[a.id]);
    await assert.rejects(act(id,8,"pause"),{code:"42501"});
    await as(a.token,"select studio.logout()");
    assert.equal((await as(a.token,"select * from studio.me()")).length,0);
  } finally {
    await pool.end();
    await admin.end();
  }
});
