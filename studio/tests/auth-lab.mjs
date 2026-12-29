import {writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {chromium} from "playwright-core";
import {authRequest as api, labLogin, verifiedSubject} from "../lib/auth-provider.ts";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
import {setTimeout as wait} from "node:timers/promises";
const email=randomUUID()+"@example.org",password=randomUUID(),next=randomUUID();
const seen=new Set();
async function mail(address=email,link=false){
  const base="http://127.0.0.1:58025/api/v1/";
  for(let i=0;i<30;i++){
    const {messages}=await (await fetch(base+"messages")).json();
    const item=messages.find(m=>!seen.has(m.ID) && m.To.some(t=>t.Address===address));
    if(item){
      const msg=await (await fetch(base+"message/"+item.ID)).json();
      const match=msg.HTML.match(/[?#&]token=([^&" ]+)/);
      if(link){
        const href=msg.HTML.match(/href="(http:\/\/127\.0\.0\.1:3211\/storefront\?auth=login#token=[\w-]+)"/);
        assert.ok(href);
        seen.add(item.ID);
        return href[1];
      }
      assert.ok(match);
      seen.add(item.ID);
      return match[1];
    }
    await wait(200);
  }
  throw Error("Mail timeout");
}
async function ok(response){
 const r=await response;
 assert.ok(r.ok,"GoTrue "+r.status);
 return r.json();
}
if(process.argv[2]==="seed"){
  await ok(api("signup",{email,password}));
  const {user}=await ok(api("verify",{type:"signup",token_hash:await mail()}));
  const db=new pg.Client({connectionString:process.env.ADMIN_DATABASE_URL});
  await db.connect();
  await db.query("select studio.authenticate($1,$2,'Early')",[email,password]);
  await db.query("insert into studio.auth_links(subject,account_id) select $1,id from studio.accounts where email=$2",[user.id,email]);
  await db.query("insert into studio.offices(name) values('Early B')");
  await db.query("insert into studio.office_memberships(account_id,office_id,role) select id,(select id from studio.offices where name='Early B'),'manager' from studio.accounts where email=$1",[email]);
  await db.end();
  process.exit(0);
}
await ok(api("signup",{email,password}));
assert.ok(!(await labLogin(email,password)));
const old=await mail();
const authDb=new pg.Client({connectionString:process.env.ADMIN_DATABASE_URL.replace(/postgres$/, "authlab")});
await authDb.connect();
try {
  await authDb.query("update auth.users set confirmation_sent_at=now()-interval '2 days' where email=$1",[email]);
  assert.ok(!(await api("verify",{type:"signup", token_hash:old})).ok);
  await ok(api("resend",{type:"signup",email}));
} finally {await authDb.end()}
const token_hash=await mail();
const signup=await ok(api("verify",{type:"signup",token_hash}));
assert.ok(!(await api("verify",{type:"signup",token_hash})).ok);
assert.ok(!(await api("verify",{type:"signup",token_hash:randomUUID()})).ok);
const duplicate=await api("signup",{email,password:randomUUID()});
assert.ok(!duplicate.ok || !(await duplicate.json()).access_token);
const refreshed=await ok(api("token?grant_type=refresh_token",{refresh_token:signup.refresh_token}));
assert.ok(await verifiedSubject(refreshed.access_token));
assert.equal(await verifiedSubject(randomUUID()),null);
const subject=await verifiedSubject(signup.access_token);
assert.ok(subject);
assert.ok(!(await labLogin(email,password)));
console.log("verified signup, replay denied, unmapped denied");
const admin=new pg.Client({connectionString:process.env.ADMIN_DATABASE_URL});
await admin.connect();
try {
 const {rows:[a]}=await admin.query("select studio.authenticate($1,$2,'Lab') token",[email,password]);
 await admin.query("select set_config('studio.token',$1,false)",[a.token]);
 const {rows:[{id}]}=await admin.query("select id from studio.me()");
 await admin.query("insert into studio.auth_links(subject,account_id) values($1,$2)",[subject,id]);
 await assert.rejects(admin.query("insert into studio.auth_links(subject,account_id) values($1,$2)",[randomUUID(),id]),{code:"23505"});
 const session=await labLogin(email,password);
 assert.ok(session);
 await admin.query("select set_config('studio.token',$1,false)",[session.token]);
 assert.equal((await admin.query("select id from studio.me()")).rows[0].id,id);
 const app=new pg.Client({connectionString:process.env.DATABASE_URL});
 await app.connect();
 try {
   await app.query("select set_config('studio.token',$1,false)",[session.token]);
   const {rows:[{office_id:a}]}=await app.query("select office_id from studio.me()");
   const {rows:[b,c]}=await admin.query("insert into studio.offices(name) values('B'),('C') returning id");
   await admin.query("insert into studio.office_memberships(account_id,office_id,role) values($1,$2,'viewer')",[id,b.id]);
   await assert.rejects(app.query("select studio.switch_office($1,$2)",[a,c.id]),{code:"42501"});
   await app.query("select studio.switch_office($1,$2)",[a,b.id]);
   for(const role of ["viewer","member","manager"]){
     await admin.query("update studio.office_memberships set role=$1 where office_id=$2",[role,b.id]);
     const {rows:[u]}=await app.query("select role,studio.can('finance.read') can_read,studio.can('finance.write') can_write from studio.me()");
     assert.deepEqual(u,{role,can_read:false,can_write:false});
   }
   await admin.query("update studio.office_memberships set status='revoked' where office_id=$1",[b.id]);
   assert.equal((await app.query("select * from studio.me()")).rowCount,0);
 } finally {await app.end()}
 await admin.query("update studio.accounts set enabled=false where id=$1",[id]);
 assert.ok(!(await labLogin(email,password)));
 await admin.query("update studio.accounts set enabled=true where id=$1",[id]);
 await wait(2200);
 await ok(api("recover",{email}));
 const expired=await mail();
 const fixture=new pg.Client({connectionString:process.env.ADMIN_DATABASE_URL.replace(/postgres$/, "authlab")});
 await fixture.connect();
 try {
   await fixture.query("update auth.users set recovery_sent_at=now()-interval '2 days' where email=$1",[email]);
   assert.ok(!(await api("verify",{type:"recovery",token_hash:expired})).ok);
 } finally {await fixture.end()}
 await ok(api("recover",{email}));
 const recovery={type:"recovery",token_hash:await mail()};
 const reset=await ok(api("verify",recovery));
 assert.ok(!(await api("verify",recovery)).ok);
 await ok(api("user",{password:next},reset.access_token,"PUT"));
 assert.ok(!(await labLogin(email,password)));
 assert.ok(await labLogin(email,next));
 const active=await labLogin(email,next);
 assert.ok((await api("logout?scope=local",{},active.access)).ok);
 assert.ok(!(await verifiedSubject(active.access)));
 console.log("mapped, recovery, password change");
 await admin.query("select set_config('studio.token',$1,false)",[active.token]);
 assert.equal((await admin.query("select * from studio.me()")).rowCount,1);
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || "/usr/bin/chromium"});
 try {
   const context=await browser.newContext();
   const page=await context.newPage();
   const base="http://127.0.0.1:3211";
   const testEmail=randomUUID()+"@example.org";
   await ok(api("signup",{email:testEmail,password}));
   for(const flow of ["confirm","reset"]){
     if(flow==="reset"){
       await wait(2200);
       await ok(api("recover",{email:testEmail}));
     }
     await page.goto(await mail(testEmail,true));
     const panel=page.locator(".auth details");
     await panel.locator("[name=email]").fill(testEmail);
     if(flow==="reset") await panel.locator("[name=password]").fill(next);
     await panel.locator("button[value="+flow+"]").click();
     await page.waitForURL("**/storefront?auth=login&notice=ok");
   }
   console.log("Browser confirmation and recovery OK");
   const fixtureLogin=await ok(api("token?grant_type=password",{email:testEmail,password:next}));
   const access=fixtureLogin.access_token;
   const level=t=>JSON.parse(Buffer.from(t.split(".")[1],"base64url").toString()).aal;
   assert.equal(level(access),"aal1");
   const factor=await ok(api("factors",{factor_type:"totp",friendly_name:"Lab"},access));
   const endpoint="factors/"+factor.id;
   const challenge=await ok(api(endpoint+"/challenge",{},access));
   const code=execFileSync("python3",["-c","import pyotp,sys;print(pyotp.TOTP(sys.stdin.read()).now())"],{input:factor.totp.secret,encoding:"utf8"}).trim();
   const elevated=await ok(api(endpoint+"/verify",{challenge_id:challenge.id,code},access));
   assert.equal(level(elevated.access_token),"aal2");
   assert.ok((await api(endpoint,undefined,elevated.access_token,"DELETE")).ok);
   console.log("TOTP AAL1 -> AAL2 and unenroll OK");
   await page.goto(base+"/storefront?auth=login");
   await page.locator(".auth summary").click();
   if(process.env.LAB_SHOT) await page.screenshot({path:process.env.LAB_SHOT,fullPage:true});
   await page.locator("form").first().locator("[name=email]").fill(email);
   await page.locator("form").first().locator("[name=password]").fill(next);
   await page.locator("form").first().locator("button").click();
   await page.waitForURL(base+"/office");
   const cookies=await page.context().cookies();
   for(const key of ["studio_session","studio_access"])
     assert.ok(cookies.some(c=>c.name===key && c.httpOnly && c.sameSite==="Lax" && c.path==="/"));
   await wait(125000);
   const peer=await page.context().newPage();
   await Promise.all([peer.goto(base+"/office"),page.goto(base+"/office?m=settings")]);
   assert.equal(peer.url(),base+"/office");
   assert.ok((await page.context().cookies()).some(c=>c.name==="studio_access" && c.value!==cookies.find(x=>x.name===c.name).value));
   console.log("Two-tab refresh OK");
   await page.getByText("Phiên đăng nhập",{exact:true}).waitFor();
   if(process.env.SESSION_SHOT) await page.screenshot({path:process.env.SESSION_SHOT,fullPage:true});
   await admin.query("update studio.auth_links set revoked_at=now()");
   await page.reload();
   await page.waitForURL("**/storefront?auth=login&error=access");
   console.log("Next SSR login, cookies, revoke OK");
 } finally {await browser.close()}
 assert.equal((await admin.query("select * from studio.me()")).rowCount,0);
 assert.ok(!(await labLogin(email,next)));
 await admin.query("update studio.auth_links set revoked_at=null where subject=$1",[subject]);
 assert.equal((await admin.query("select * from studio.me()")).rowCount,0);
 assert.ok(await labLogin(email,next));
 assert.ok((await admin.query("select studio.authenticate($1,$2) is not null ok",[email,password])).rows[0].ok);
 console.log("Relink, old provider and stable business account OK");
 const beforeChange=await labLogin(email,next);
 const changed=randomUUID()+"@example.org";
 await ok(api("user",{email:changed},beforeChange.access,"PUT"));
 assert.ok(!(await labLogin(changed,next)));
 const verification=await ok(api("verify",{type:"email_change",token_hash:await mail(changed)}));
 if(!verification.access_token)
   await ok(api("verify",{type:"email_change",token_hash:await mail()}));
 const afterChange=await labLogin(changed,next);
 assert.ok(afterChange);
 assert.equal(await verifiedSubject(afterChange.access),subject);
 assert.equal((await admin.query("select id from studio.accounts where email=$1",[email])).rows[0].id,id);
 assert.ok((await api("logout",{},afterChange.access)).ok);
 assert.ok(!(await verifiedSubject(beforeChange.access)));
 assert.ok(!(await verifiedSubject(afterChange.access)));
 if(process.env.LAB_TMP) writeFileSync(process.env.LAB_TMP+"/fixture",JSON.stringify({email,password,changed,next,id,subject}),{mode:0o600});
 console.log("Verified email change, stable account and global signout OK");
} finally {await admin.end()}
