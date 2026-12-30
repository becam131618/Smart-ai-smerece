import {provision} from "../db/owner.mjs";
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

test("JSONB lồng sâu, RLS và quyền theo văn phòng",async()=>{
  assert.equal(process.env.STUDIO_TEST_DB,"isolated");
  const admin=new Client({connectionString:process.env.ADMIN_DATABASE_URL});
  const app=new Client({connectionString:process.env.DATABASE_URL});
  await Promise.all([admin.connect(),app.connect()]);
  try {
    const marker=randomUUID();
    const {rows:[{token}]}=await app.query("select studio.authenticate($1,$2,'Test JSON') token",[randomUUID()+"@example.org",randomUUID()]);
    await app.query("select set_config('studio.token',$1,false)",[token]);
    const {rows:[u]}=await app.query("select * from studio.me()");
    await admin.query("insert into studio.tasks(office_id,title,assignee,dossier) values($1,'Test',$2,$3)",[u.office_id,u.id,{source:{name:"Sản phẩm",internalMargin:marker,nested:[{internalMargin:marker,finance:marker,quotes:[marker],strategy:{ads:marker}}]}}]);
    await admin.query("update studio.tasks set library=$2,contacts=$3,other_leads=$4 where office_id=$1",
      [u.office_id,JSON.stringify([{draft:{headline:"Bài",internalMargin:marker},metrics:{cost:marker}}]),
       JSON.stringify([{internalMargin:marker}]),JSON.stringify([{contacts:[{internalMargin:marker}],quotes:[marker]}])]);
    const read=async()=>JSON.stringify((await app.query("select * from studio.visible_tasks()")).rows).includes(marker);
    assert.ok(await read());
    for(const role of ["viewer","member","manager"]){
      await admin.query("update studio.office_memberships set role=$1,permissions='{finance.summary}' where account_id=$2",[role,u.id]);
      assert.equal(await read(),false);
      assert.deepEqual((await app.query("select dossier from studio.visible_tasks()")).rows[0].dossier,{source:{name:"Sản phẩm"}});
      assert.equal((await app.query("select * from studio.tasks")).rowCount,0);
      for(const cap of ["finance.read","finance.write","finance.void","finance.debt"])
        assert.equal((await app.query("select studio.can($1) allowed",[cap])).rows[0].allowed,false);
      await admin.query("update studio.office_memberships set permissions='{finance.read}' where account_id=$1",[u.id]);
      assert.ok(await read());
    }
    const mail=randomUUID()+"@example.org",password=randomUUID();
    await provision(mail,password);
    await admin.query("insert into studio.audit(actor,office_id,event) values($1,$2,$3)",[u.id,u.office_id,marker]);
    const {rows:[root]}=await app.query("select studio.authenticate($1,$2) token",[mail,password]);
    await app.query("select set_config('studio.token',$1,false)",[root.token]);
    assert.equal((await app.query("select role from studio.me()")).rows[0].role,"owner");
    assert.equal((await app.query("select * from studio.audit where event=$1",[marker])).rowCount,0);
    assert.equal((await app.query("select * from studio.visible_tasks()")).rowCount,0);
    assert.equal((await app.query("select * from studio.ledger")).rowCount,0);
  } finally {await Promise.all([admin.end(),app.end()])}
});

test("Cấp và rút tools.use trong phiên Manager không mở quyền tài chính",async()=>{
  assert.equal(process.env.STUDIO_TEST_DB,"isolated");
  const db=new Client({connectionString:process.env.DATABASE_URL});
  await db.connect();
  try {
    const activate=token=>db.query("select set_config('studio.token',$1,false)",[token]);
    const create=async name=>{
      const {rows:[{token}]}=await db.query("select studio.authenticate($1,$2,$3) token",[randomUUID()+"@example.org",randomUUID(),name]);
      await activate(token);
      const {rows:[user]}=await db.query("select id,office_id from studio.me()");
      return {...user,token};
    };
    const manager=await create("Nguồn"),owner=await create("Cộng tác");
    for(const enabled of [false,true,false]){
      await activate(owner.token);
      await db.query("select studio.manage_member($1,$2,'manager','active',$3)",[owner.office_id,manager.id,enabled?["tools.use"]:[]]);
      await activate(manager.token);
      const {rows:[current]}=await db.query("select office_id from studio.me()");
      if(current.office_id!==owner.office_id)
        await db.query("select studio.switch_office($1,$2)",[manager.office_id,owner.office_id]);
      const {rows:[caps]}=await db.query("select studio.can('tools.use') tools,studio.can('finance.read') ledger");
      assert.deepEqual(caps,{tools:enabled,ledger:false});
    }
  } finally {await db.end()}
});
