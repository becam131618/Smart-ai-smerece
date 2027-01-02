import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {Pool} from "pg";

test("Thu hồi đúng tài khoản và giới hạn đồng thời",async()=>{
  assert.equal(process.env.STUDIO_TEST_DB,"isolated");
  const pool=new Pool({connectionString:process.env.DATABASE_URL});
  const db=await pool.connect();
  const mail=randomUUID()+"@example.org",password=randomUUID();
  async function login(email,name){
    return (await db.query("select studio.authenticate($1,$2,$3) token",[email,password,name])).rows[0].token;
  }
  const selectSession=token=>db.query("select set_config('studio.token',$1,false)",[token]);
  const list=async()=> (await db.query("select * from studio.my_sessions()")).rows;
  try {
    const first=await login(mail,"A"), second=await login(mail,null);
    const other=await login(randomUUID()+"@example.org","B");
    await selectSession(other);
    const [{sid}]=await list();
    await selectSession(first);
    const rows=await list();
    assert.equal(rows.length,2);
    assert.equal((await db.query("select studio.end_sessions($1,false) n",[sid])).rows[0].n,0);
    await db.query("select studio.end_sessions($1,false)",[rows[1].sid]);
    await selectSession(second);
    assert.equal((await list()).length,0);
    await selectSession(first);
    await db.query("select studio.end_sessions(null,true)");
    assert.equal((await list()).length,0);
    await selectSession(other);
    assert.equal((await list()).length,1);
    const attempts=await Promise.all(Array.from({length:12},()=>pool.query("select studio.auth_gate($1,'recover') ok",[mail])));
    assert.equal(attempts.filter(r=>r.rows[0].ok).length,5);
    assert.ok((await db.query("select studio.auth_gate($1,'login') ok",[mail])).rows[0].ok);
  } finally {db.release(); await pool.end()}
});
