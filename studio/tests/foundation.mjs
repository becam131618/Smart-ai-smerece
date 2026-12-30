import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {chromium} from "playwright-core";
import {Client} from "pg";
const origin="https://127.0.0.1:54443",file=process.env.LAB_DIR+"/fixture";
const first=process.argv[2]==="cold";
assert.equal(new URL(process.env.ADMIN_DATABASE_URL).host,"127.0.0.1:54620");
const db=new Client({connectionString:process.env.ADMIN_DATABASE_URL});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium"});
const account=first?{email:randomUUID()+"@example.org",password:randomUUID()}:JSON.parse(readFileSync(file,"utf8"));
if(first)writeFileSync(file,JSON.stringify(account),{mode:0o600});
const title="Nhiệm vụ kiểm tra đồng bộ";
const session=async p=>(await p.context().cookies()).find(x=>x.name==="studio_session");
async function measure(label,fn){
  const t=performance.now();
  await fn();
  console.log(label,Math.round(performance.now()-t),"ms");
}
async function login(p,register=false){
  await p.goto(origin+"/storefront?auth="+(register?"register":"login"));
  if(register)await p.fill("[name=name]","Văn phòng một");
  await p.fill("[name=email]",account.email);
  await p.fill("[name=password]",account.password);
  await measure(register?"register":"login",async()=>{
    await p.click("form button");
    await p.waitForURL(origin+"/office");
  });
  const cookie=await session(p);
  assert.ok(cookie?.httpOnly && cookie.secure && cookie.sameSite==="Lax" && cookie.path==="/");
}
async function denied(p){
  await p.goto(origin+"/office");
  await p.waitForURL("**/storefront?auth=login&error=access");
}
try {
  await db.connect();
  const a=await browser.newPage({viewport:{width:1440,height:900}});
  const b=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const csrf=await a.request.post(origin+"/office",{headers:{Origin:"https://example.invalid"}});
  assert.equal(csrf.status(),403);
  await login(a,first);
  if(first){
    await login(b);
    for(const m of ["home","tasks","finance"]){
      await measure(m,async()=>{
        const r=await a.goto(origin+"/office?m="+m);
        assert.ok(r.ok() && r.headers()["cache-control"].includes("no-store"));
        await a.locator("main.center").waitFor({state:"detached"});
        await a.locator("main.stack").waitFor();
      });
    }
    await a.goto(origin+"/office");
    await a.fill(".goal textarea",title);
    await measure("create",async()=>{
      await a.click(".goal button");
      await a.locator("#task-review").waitFor();
    });
    await b.goto(origin+"/office?m=director");
    await b.locator("#task-review h3",{hasText:title}).waitFor();
    await b.click("[value=pause]");
    await b.locator("[value=resume]").waitFor();
    await a.reload();
    await a.locator("[value=resume]").waitFor();
    const {rows:[task]}=await db.query("select id,office_id,paused,history from studio.tasks where title=$1",[title]);
    assert.ok(task.paused && task.history.length>=2);
    const {rows:[other]}=await db.query("insert into studio.offices(name) values('Văn phòng hai') returning id");
    await db.query("insert into studio.office_memberships(account_id,office_id,role) select id,$1,'viewer' from studio.accounts where email=$2",[other.id,account.email]);
    const marker=randomUUID();
    await b.goto(origin+"/office?m=director");
    await b.fill("#objectives [name=objective]","Tìm sản phẩm Affiliate "+marker);
    await b.click("#objectives [value=planGoal]");
    await b.locator("#objectives [value=approve]").waitFor();
    await a.goto(origin+"/office?m=director");
    await a.locator("#objectives h3",{hasText:marker}).waitFor();
    await a.click("#objectives [value=approve]");
    await a.locator("#objectives [value=start]").waitFor();
    await b.reload();
    await b.locator("#objectives [value=start]").waitFor();
    await db.query("update studio.tasks set dossier=$1 where id=$2",[{source:{name:"Mẫu",internalMargin:marker},finance:{cost:marker}},task.id]);
    await a.goto(origin+"/office");
    for(const target of [other.id,task.office_id]){
      await a.selectOption("header select[name=target]",target);
      await measure("switch",async()=>{
        await Promise.all([a.waitForResponse(r=>r.request().method()==="POST"),a.click("header [value=switch]")]);
        await a.waitForFunction(id=>document.querySelector("header select[name=target]")?.value===id && location.search.includes("status=saved"),target);
        await a.reload();
        assert.equal(await a.inputValue("header select[name=target]"),target);
      });
      if(target===other.id)assert.equal(await a.getByText(title).count(),0);
    }
    await db.query("update studio.office_memberships set role='viewer' where office_id=$1",[task.office_id]);
    await b.click("#objectives [value=start]");
    await b.waitForURL("**/office?m=director&status=error#objectives");
    assert.equal((await db.query("select count(*)::int n from studio.objectives where state='ready' and version=1")).rows[0].n,1);
    for(const p of [a,b]){
      const res=await p.request.get(origin+"/office?m=director",{headers:{RSC:"1"}});
      assert.ok(res.ok() && res.headers()["content-type"].includes("text/x-component"));
      assert.ok(!(await res.text()).includes(marker));
      await p.goto(origin+"/office?m=finance");
      await p.getByText("Bạn chưa được cấp quyền xem sổ tài chính.").waitFor();
    }
    await a.goto(origin+"/office?m=settings");
    await a.getByText("Thu hồi phiên Studio",{exact:true}).click();
    await a.getByText("Thu hồi phiên Studio",{exact:true}).waitFor({state:"detached"});
    await denied(b);
    console.log("revoked cookie present, no access",!!await session(b));
    await a.reload();
    await a.locator("button[value=all]").waitFor();
    await login(b);
    await a.click("button[value=all]");
    await a.waitForURL(origin+"/storefront");
    assert.ok(!await session(a));
    await denied(b);
  } else {
    await a.goto(origin+"/office?m=director");
    await a.locator("#task-review h3",{hasText:title}).waitFor();
    assert.equal(await a.locator("[value=resume]").count(),0);
    assert.equal(await a.locator("#objectives").count(),0);
    assert.equal((await db.query("select count(*)::int n from studio.objectives where department='business' and state='ready' and version=1")).rows[0].n,1);
    await a.getByTitle("Đăng xuất").first().click();
    await a.waitForURL(origin+"/storefront");
    assert.ok(!await session(a));
  }
  console.log("HTTPS OK",process.argv[2]);
}finally{await browser.close();await db.end()}
