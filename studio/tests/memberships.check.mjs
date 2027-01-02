import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { provision } from "../db/owner.mjs";

test("Quyền theo phiên và thành viên của ba văn phòng", async (t) => {
  assert.equal(process.env.STUDIO_TEST_DB,"isolated");
  const {DATABASE_URL,ADMIN_DATABASE_URL} = process.env;
  for (const url of [DATABASE_URL,ADMIN_DATABASE_URL]) assert.equal(new URL(url).hostname,"127.0.0.1");
  const db = new Client({connectionString:DATABASE_URL});
  const admin = new Client({connectionString:ADMIN_DATABASE_URL});
  await Promise.all([db.connect(),admin.connect()]);
  const password=randomUUID(), email=()=>randomUUID()+"@example.org";
  async function run(token,sql,args=[]) {
    await db.query("begin");
    try {
      await db.query("select set_config('studio.token',$1,true)",[token??""]);
      const {rows}=await db.query(sql,args);
      await db.query("commit");
      return rows;
    } catch(error) {
      await db.query("rollback");
      throw error;
    }
  }
  const deny=(op,code="42501")=>assert.rejects(op,{code});
  const login=async(address,office=null)=>(await run("","select studio.authenticate($1,$2,$3) as token",[address,password,office]))[0].token;
  const who=async token=>(await run(token,"select * from studio.me()"))[0];
  async function register(name,address=email()){
    const token=await login(address,name);
    return {...await who(token),token};
  }
  try {
    assert.deepEqual((await run("","select current_user,rolsuper,rolbypassrls from pg_roles where rolname=current_user"))[0],{current_user:"studio_app",rolsuper:false,rolbypassrls:false});
    const mail=email();
    await provision(mail,password);
    const root=await register(null,mail);
    const a=await register("01D2-A"), b=await register("01D2-B"), c=await register("01D2-C");
    const A=a.office_id,B=b.office_id,C=c.office_id;
    const manage=(by,office,account,role,caps=[],state="active")=>run(by,"select studio.manage_member($1,$2,$3,$4,$5)",[office,account,role,state,caps]);
    const change=(token,from,to)=>run(token,"select studio.switch_office($1,$2)",[from,to]);
    const task=async token=>(await run(token,"select studio.task_action('create',null,null,'Thử quyền') id"))[0].id;
    const id=await task(a.token),other=await task(a.token);
    const money=(token,v)=>run(token,"select studio.post_ledger($1,$2,'income',200,(now() at time zone 'Asia/Ho_Chi_Minh')::date,null,null,'Thử nghiệm')",[id,v]);
    for(const v of [0,1]) await run(a.token,"select studio.task_action('approve',$1,$2,'Duyệt')",[id,v]);
    await run(a.token,"select studio.save_sheet($1,2,'finance',$2)",[id,{cost:"100"}]);
    await money(a.token,3);
    const second=await login(b.email);
    await t.test("Chủ nền tảng tách biệt, không thay chủ cuối, không tạo quyền chéo",async()=>{
      assert.equal(root.role,"owner");
      for(const user of [a,b,c]) assert.equal(user.role,"workspace_owner");
      for(const source of ["studio.ledger","studio.visible_tasks()","studio.month_totals()","studio.office_memberships"]) assert.equal((await run(root.token,"select * from "+source)).length,0);
      await deny(manage(a.token,B,c.id,"viewer"));
      await deny(manage(a.token,A,a.id,"manager"));
      await deny(manage(a.token,A,root.id,"member"));
      await deny(manage(a.token,A,b.id,"owner"));
      await deny(manage(a.token,A,b.id,"workspace_owner"));
      await deny(change(b.token,B,A));
      await deny(run(a.token,"select studio.confirm_first_owner($1,$2,$3)",[A,b.id,root.id]));
      await deny(run(a.token,"delete from studio.office_memberships"));
      await deny(admin.query("update studio.ledger set office_id=$1 where task_id=$2",[C,id]),"23503");
    });
    await t.test("Hai phiên cùng tài khoản, Viewer và quyền tài chính riêng",async()=>{
      for(let i=0;i<2;i++) await manage(a.token,A,b.id,"viewer");
      assert.equal((await run(a.token,"select id from studio.office_memberships where account_id=$1",[b.id])).length,1);
      await change(second,B,A);
      assert.equal((await who(b.token)).office_id,B);
      assert.equal((await who(second)).role,"viewer");
      const [identity]=await run(second,"select * from studio.me() where office_id=$1",[A]);
      assert.equal(identity.id,b.id);
      await deny(task(second));
      await deny(money(second,4));
      await deny(manage(a.token,A,b.id,"viewer",["finance.read","finance.write"]),"23514");
      assert.equal((await run(second,"select * from studio.ledger")).length,0);
      assert.equal((await run(second,"select * from studio.month_totals()")).length,0);
      assert.equal((await run(second,"select dossier from studio.visible_tasks() where id=$1",[id]))[0].dossier.finance,undefined);
      await manage(a.token,A,b.id,"viewer",["finance.summary"]);
      assert.equal((await run(second,"select * from studio.month_totals()"))[0].revenue,"200");
      assert.equal((await run(second,"select * from studio.ledger")).length,0);
      await manage(a.token,A,b.id,"viewer",["finance.read"]);
      assert.equal((await run(second,"select * from studio.ledger")).length,1);
      await deny(money(second,4));
    });
    await t.test("Thành viên chỉ nộp bài được giao, quản lý không tự nâng quyền",async()=>{
      await manage(a.token,A,b.id,"member");
      assert.equal((await run(second,"select * from studio.visible_tasks()")).length,0);
      assert.equal((await run(second,"select * from studio.ledger")).length,0);
      await run(a.token,"select studio.member_task($1,0,$2,null)",[other,b.id]);
      assert.deepEqual(await run(second,"select id from studio.visible_tasks()"),[{id:other}]);
      await run(second,"select studio.member_task($1,1,null,'Đã kiểm tra')",[other]);
      await deny(run(second,"select studio.task_action('approve',$1,2,'Tự duyệt')",[other]));
      await deny(money(second,4));
      await manage(a.token,A,b.id,"manager");
      await deny(manage(second,A,b.id,"manager",["finance.read"]));
      await deny(money(second,4));
      await manage(a.token,A,b.id,"manager",["finance.read","finance.write"]);
      await money(second,4);
      await deny(run(second,"select studio.post_ledger($1,5,'payable',10,current_date,current_date,null,'Nợ')",[id]));
      await manage(a.token,A,b.id,"manager");
      await deny(money(second,5));
    });
    await t.test("Thu hồi, khóa và mở lại không phục sinh phiên",async()=>{
      await manage(a.token,A,b.id,"manager",[],"disabled");
      assert.equal(await who(second),undefined);
      await deny(change(b.token,B,A));
      await manage(a.token,A,b.id,"manager");
      assert.equal(await who(second),undefined);
      const third=await login(b.email);
      await change(third,B,A);
      await manage(a.token,A,b.id,"manager",[],"revoked");
      assert.equal(await who(third),undefined);
      assert.equal((await who(b.token)).office_id,B);
      await manage(a.token,A,b.id,"manager");
      const fourth=await login(b.email);
      await change(fourth,B,A);
      await run(root.token,"select studio.configure($1,false,0,0)",[A]);
      assert.equal(await who(fourth),undefined);
      assert.equal((await who(b.token)).office_id,B);
      assert.equal(await login(a.email),null);
      assert.equal((await admin.query("select 1 from studio.sessions where account_id=$1",[a.id])).rowCount,0);
      await run(root.token,"select studio.configure($1,true,1,1)",[A]);
      assert.equal(await who(a.token),undefined);
      await run(root.token,"select studio.set_account($1,false)",[b.id]);
      assert.equal(await who(b.token),undefined);
      assert.equal(await login(b.email),null);
      await run(root.token,"select studio.set_account($1,true)",[b.id]);
      assert.equal(await who(b.token),undefined);
    });
  }finally {await Promise.all([db.end(),admin.end()]);}
});
