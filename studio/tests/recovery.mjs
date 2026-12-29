// Ephemeral, isolated fixtures only. Never log cookies, credentials or responses.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import pg from "pg";
import {chromium} from "playwright-core";
import {authRequest,exchange,verifiedSubject,labMode} from "../lib/auth-provider.ts";

const stage=process.argv[2];
assert.equal(process.env.STUDIO_TEST_DB,"isolated");
assert.equal(labMode(),stage!=="local");
const dir=process.env.LAB_TMP;
const load=name=>JSON.parse(readFileSync(dir+"/"+name,"utf8"));
const save=(name,value)=>writeFileSync(dir+"/"+name,JSON.stringify(value),{mode:0o600});
const {id,email,password,changed,next,subject}=load("fixture");
const admin=new pg.Client({connectionString:process.env.ADMIN_DATABASE_URL});
const app=new pg.Client({connectionString:process.env.DATABASE_URL});
const query=(sql,args)=>admin.query(sql,args);
const base="http://127.0.0.1:3211";
async function identify(token,valid){
  await app.query("select set_config('studio.token',$1,false)",[token]);
  const {rows}=await app.query("select id,role from studio.me()");
  assert.deepEqual(rows,valid?[{id,role:"workspace_owner"}]:[]);
}
async function issue(){
  const response=await authRequest("token?grant_type=password",{email:changed,password:next});
  assert.ok(response.ok);
  const {access_token,refresh_token}=await response.json();
  const claims=JSON.parse(Buffer.from(access_token.split(".")[1],"base64url"));
  assert.equal(claims.sub,subject);
  assert.equal(claims.iss,"http://127.0.0.1:59999");
  assert.ok(claims.exp>Date.now()/1000);
  const session=await exchange(access_token);
  assert.ok(session);
  await identify(session.token,true);
  save("tokens",{access_token,refresh_token,token:session.token});
}
async function browserCheck(local){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || "/usr/bin/chromium"});
  try{
    const page=await browser.newPage();
    await page.goto(base+"/storefront?auth=login&next=https%3A%2F%2Fexample.invalid&provider="+(local?"supabase-lab":"local"));
    assert.equal(await page.locator(".auth details").count(),local?0:1);
    const form=page.locator("form").first();
    await form.locator("[name=email]").fill(local?email:changed);
    await form.locator("[name=password]").fill(local?password:next);
    await form.locator("button").click();
    await page.waitForURL(base+"/office");
    const cookies=await page.context().cookies();
    await identify(cookies.find(c=>c.name==="studio_session").value,true);
    if(!local) save("cookies",cookies);
    const amount=await app.query("select sum(amount) total from studio.ledger");
    assert.equal(Number(amount.rows[0].total),local?223:100);
    const tasks=await app.query("select title from studio.visible_tasks()");
    for(const title of local?["Snapshot B","Sau snapshot","Sau phục hồi"]:["Snapshot B"])
      assert.ok(tasks.rows.some(t=>t.title===title));
    const title=local?"Sau rollback":"Sau phục hồi";
    await page.locator(".goal textarea").fill(title);
    await page.locator(".goal button").click();
    await page.locator("#task-review").waitFor();
    assert.equal((await app.query("select id from studio.visible_tasks() where title=$1",[title])).rowCount,1);
    if(!local){
      await query("update studio.office_memberships set role='viewer' where account_id=$1 and status='active'",[id]);
      const response=await page.goto(base+"/office");
      assert.equal(page.url(),base+"/office");
      assert.ok(response.headers()["cache-control"].includes("no-store"));
      assert.ok(!(await response.text()).includes("PRIVATE_MARKER"));
      assert.equal((await app.query("select * from studio.ledger")).rowCount,0);
      await query("update studio.office_memberships set role='workspace_owner' where account_id=$1 and status='active'",[id]);
    }
  } finally {await browser.close()}
}
await Promise.all([admin.connect(),app.connect()]);
try{
  if(stage==="prepare"){
    await query("select studio.authenticate($1,$2,'Unlinked')",[randomUUID()+"@example.org",randomUUID()]);
    await query("update studio.office_memberships set role='viewer',status='revoked' where office_id=(select id from studio.offices where name='Early B')");
    await query("update studio.auth_links set revoked_at=now() where subject<>$1",[subject]);
    await issue();
    const {rows:[task]}=await query("insert into studio.tasks(office_id,title,dossier) select office_id,'Snapshot B',$2 from studio.office_memberships where account_id=$1 and status='active' returning id,office_id",[id,{source:[{finance:"PRIVATE_MARKER"}]}]);
    await query("insert into studio.ledger(task_id,office_id,actor,kind,amount,day,note) values($1,$2,$3,'income',100,current_date,'PRIVATE_MARKER')",[task.id,task.office_id,id]);
    await query("insert into studio.audit(actor,office_id,event) values($1,$2,'Snapshot B')",[id,task.office_id]);
  } else if(stage==="local"){
    await browserCheck(true);
  } else {
    const {token,refresh_token,access_token}=load("tokens");
    if(stage==="revoke"){
      await assert.rejects(verifiedSubject(access_token));
      await identify(token,true);
      await app.query("select studio.end_sessions(null,true)");
    }
    await identify(token,false);
    if(stage==="live"){
      assert.ok(JSON.parse(Buffer.from(access_token.split(".")[1],"base64url")).exp>Date.now()/1000);
      assert.equal(await verifiedSubject(access_token),null);
      assert.ok(!(await authRequest("token?grant_type=refresh_token",{refresh_token})).ok);
      await browserCheck(false);
      await issue();
    } else if(stage==="reconnect"){
      assert.equal(await verifiedSubject(access_token),subject);
      const res=await authRequest("token?grant_type=refresh_token",{refresh_token});
      assert.ok(res.ok);
      assert.equal(await verifiedSubject((await res.json()).access_token),subject);
      await identify(token,false);
      const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || "/usr/bin/chromium"});
      try{
        const page=await browser.newPage();
        await page.context().addCookies(load("cookies"));
        await page.goto(base+"/office");
        await page.waitForURL(base+"/storefront?auth=login&error=access");
        assert.equal(await page.locator(".goal").count(),0);
      } finally {await browser.close()}
    } else assert.equal(stage,"revoke");
  }
  console.log("Recovery OK",stage);
} finally {await Promise.all([app.end(),admin.end()])}
