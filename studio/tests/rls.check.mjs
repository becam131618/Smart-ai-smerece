import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";

test("PostgreSQL · RLS, vai trò, hạn mức, kiểm duyệt và thu hồi phiên", async (t) => {
  const db = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  await db.connect();
  const query = (sql, params) => db.query(sql, params);
  const one = async (sql, params) => (await query(sql, params)).rows[0];
  const setToken = (token) =>
    query("select set_config('studio.token',$1,true)", [token]);
  const deny = async (sql, params, code = "42501") => {
    await query("savepoint test");
    await assert.rejects(query(sql, params), { code });
    await query("rollback to test");
  };
  try {
    await query("begin");
    const pass = randomUUID();
    async function register() {
      const { token } = await one(
        "select studio.authenticate($1,$2,'Kiểm thử') token",
        [randomUUID() + "@example.org", pass],
      );
      await setToken(token);
      return { ...(await one("select * from studio.me()")), token };
    }
    const a = await register(),
      b = await register(),
      owner = await register();
    await query(
      "update studio.accounts set office_id=null,role='owner' where id=$1",
      [owner.id],
    );
    await query("update studio.sessions set active_office=null where account_id=$1",[owner.id]);
    await query("set local role studio_app");
    await t.test("Ẩn danh và mật khẩu sai", async () => {
      await setToken("");
      assert.equal(await one("select * from studio.me()"), undefined);
      assert.equal((await query("select * from studio.offices")).rowCount, 0);
      assert.equal(
        (
          await one("select studio.authenticate($1,$2) token", [
            a.email,
            randomUUID(),
          ])
        ).token,
        null,
      );
      await deny("select * from studio.sessions");
      await deny("select password_hash from studio.accounts");
    });
    let task;
    await t.test("Quản lý không tự cấp quyền hoặc ghi trực tiếp", async () => {
      await setToken(a.token);
      assert.equal((await one("select * from studio.offices")).id, a.office_id);
      await deny("update studio.accounts set role='owner'");
      await deny("select studio.configure($1,true,10,0)", [a.office_id]);
      await deny("insert into studio.tasks(office_id,title) values($1,'x')", [
        b.office_id,
      ]);
      task = (
        await one("select studio.task_action('create',null,null,'test') id")
      ).id;
    });
    await t.test("Phiên hết hạn mất quyền đọc và ghi", async () => {
      await query("savepoint expiry");
      await query("reset role");
      await query("update studio.sessions set expires=now()-interval '1 second' where account_id=$1", [a.id]);
      await query("set local role studio_app");
      await setToken(a.token);
      assert.equal(await one("select * from studio.me()"), undefined);
      assert.equal((await query("select * from studio.tasks")).rowCount, 0);
      await deny("select studio.task_action('pause',$1,0,'')", [task]);
      await query("rollback to expiry");
    });
    await t.test("A không đọc hoặc sửa nhiệm vụ B, viewer B chỉ đọc", async () => {
      await query("savepoint peer");
      await setToken(b.token);
      const peer = (await one("select studio.task_action('create',null,null,'peer') id")).id;
      await setToken(a.token);
      assert.equal(await one("select * from studio.tasks where id=$1",[peer]), undefined);
      await deny("select studio.task_action('pause',$1,0,'')",[peer],"P0002");
      await query("reset role");
      await query("update studio.office_memberships set role='viewer' where account_id=$1",[b.id]);
      await query("set local role studio_app");
      await setToken(b.token);
      assert.equal((await one("select title from studio.visible_tasks() where id=$1",[peer])).title,"peer");
      await deny("select studio.task_action('pause',$1,0,'')",[peer]);
      await deny("select studio.save_sheet($1,0,'market',$2)",[peer,{test:"x"}]);
      await query("rollback to peer");
    });
    const assign = "select studio.assign_room($1,0,'market','test',date '2099-01-01',true)";
    await t.test("Tách dữ liệu và chặn sửa chéo", async () => {
      await setToken(b.token);
      await deny(assign,[task],"P0002");
      assert.equal((await query("select * from studio.tasks")).rowCount, 0);
      assert.equal((await query("select id from studio.accounts")).rowCount, 1);
      await deny(
        "select studio.task_action('approve',$1,0,'test')",
        [task],
        "P0002",
      );
      await query("reset role");
      await query("update studio.office_memberships set role='viewer' where account_id=$1", [
        b.id,
      ]);
      await query("set local role studio_app");
      await deny("select studio.task_action('create',null,null,'test')");
      await deny(assign,[task]);
    });
    await t.test("Phân công đúng phòng, hạn và phiên bản", async () => {
      await query("savepoint assignment_test");
      await setToken(a.token);
      await deny(assign.replace("market","analysis"),[task],"P0002");
      await deny(assign.replace("2099","2000"),[task],"22023");
      await deny(assign.replace("test"," "),[task],"22023");
      await query(assign,[task]);
      const row = await one("select history,version from studio.tasks where id=$1",[task]);
      assert.equal(row.version,1);
      assert.equal(row.history.at(-1).room,"market");
      await deny(assign,[task],"P0002");
      await query("select studio.task_action('pause',$1,1,'')",[task]);
      await deny(assign.replace("$1,0","$1,2"),[task],"P0002");
      await query("rollback to assignment_test");
    });
    await t.test(
      "Kết quả săn hàng chỉ ghi tại bước tìm nguồn, đúng văn phòng và phiên bản",
      async () => {
        await query("savepoint report_test");
        const scan = "select studio.record_scan($1,0,$2)";
        const params = [task, { items: [] }];
        await deny(scan, params);
        await setToken(a.token);
        await deny(scan, [task, { items: Array(11).fill({}) }], "22023");
        await query(scan, params);
        await deny(scan, params, "P0002");
        assert.deepEqual(
          (await one("select discovery from studio.tasks where id=$1", [task]))
            .discovery,
          params[1],
        );
        await query("select studio.task_action('approve',$1,1,'x')", [task]);
        await deny("select studio.record_scan($1,2,$2)", params, "P0002");
        await setToken(owner.token);
        await deny(scan, params);
        await query("rollback to report_test");
      },
    );
    await t.test("Từ chối đúng bước, lưu phiếu cũ và chỉ trình sản phẩm thay thế", async () => {
      await query("savepoint rejection_test");
      const reject = "select studio.reject_product($1,$2,$3)";
      const approve = "select studio.task_action('approve',$1,$2,'trình')";
      const save = "select studio.save_sheet($1,$2,'source',$3)";
      const source = { code: "TK-37", link: "https://tiki.vn/x-p37.html" };
      const analysis = { risk: "Giá cao" };
      const args = [task, 3, "Tìm mẫu rẻ hơn"];
      await deny(reject, args);
      await setToken(a.token);
      await deny(reject, [task, 0, "test"], "P0002");
      await query(save, [task, 0, source]);
      await query(approve, [task, 1]);
      await query("select studio.save_sheet($1,2,'analysis',$2)", [task, analysis]);
      await deny(reject, [task, 3, "   "], "22023");
      await deny(reject, [task, 2, "cũ"], "P0002");
      await query(reject, args);
      await deny(reject, args, "P0002");
      const r = await one("select stage,dossier,history from studio.tasks where id=$1", [task]);
      assert.equal(r.stage, 0);
      assert.deepEqual(r.dossier, {});
      assert.deepEqual(r.history.at(-1).source, source);
      assert.deepEqual(r.history.at(-1).analysis, analysis);
      assert.equal(r.history.at(-1).note, args[2]);
      await deny(approve, [task, 4], "P0001");
      await query(save, [task, 4, source]);
      await deny(approve, [task, 5], "P0001");
      await query(save, [task, 5, { code: "TK-38", link: "https://tiki.vn/x-p38.html" }]);
      await query(approve, [task, 6]);
      await query("select studio.task_action('pause',$1,7,'')", [task]);
      await deny(reject, [task, 8, "test"], "P0002");
      await query("rollback to rejection_test");
    });
    await t.test("Lưu phương án đúng đề xuất, quyền và phiên bản", async () => {
      await query("savepoint plan_test");
      const plan = { affiliate: true, price: "300000", cost: "", rate: "10",
        other: "0", ads: "0", orders: "4" };
      const save = "select studio.save_plan($1,$2,$3,$4)";
      const args = [task, 1, "TK-37", plan];
      await deny(save, args);
      await setToken(a.token);
      const report = { market: "Tiki", items: [{ code: "TK-37" }] };
      await query("select studio.record_scan($1,0,$2)", [task, report]);
      await deny(save, [task, 1, "TK-99", plan], "P0002");
      await query(save, args);
      await deny(save, args, "P0002");
      await query(save, [task, 2, "TK-37", { ...plan, orders: "5" }]);
      await query("select studio.record_scan($1,3,$2)", [task, report]);
      const row = await one("select plans from studio.tasks where id=$1", [task]);
      assert.deepEqual(row.plans, { "Tiki:TK-37": { ...plan, orders: "5" } });
      await query("select studio.task_action('pause',$1,4,'')", [task]);
      await deny(save, [task, 5, "TK-37", plan], "P0002");
      await query("rollback to plan_test");
    });
    await t.test("Tiki giữ chặn sau lỗi và tìm lại, chỉ mở khi còn hàng", async () => {
      await query("savepoint stock_test");
      const code = "TK-37-38";
      const report = { market: "Tiki", items: [{ code, price: "300000" }] };
      const scan = "select studio.record_scan($1,$2,$3)";
      const check = "select studio.record_tiki_check($1,$2,$3,$4,'test')";
      const approve = "select studio.task_action('approve',$1,$2,'test')";
      await deny(check, [task, 1, code, "available"]);
      await setToken(a.token);
      await query(scan, [task, 0, report]);
      await deny(check, [task, 1, "TK-99", "sold"], "P0002");
      await query(check, [task, 1, code, "sold"]);
      await deny(check, [task, 1, code, "available"], "P0002");
      await query(scan, [task, 2, report]);
      await query(check, [task, 3, code, "unknown"]);
      await query("select studio.save_sheet($1,4,'source',$2)", [
        task, { link: "https://tiki.vn/test-p37.html?spid=38" },
      ]);
      await deny(approve, [task, 5], "P0001");
      const { history } = await one("select history from studio.tasks where id=$1", [task]);
      assert.deepEqual(history.filter(h => h.action === "tiki").map(h => [h.stock, h.price]),
        [["sold", "300000"], ["unknown", "300000"]]);
      await query(check, [task, 5, code, "available"]);
      await query(approve, [task, 6]);
      await deny(check, [task, 7, code, "sold"], "P0002");
      await query("rollback to stock_test");
    });
    await t.test("Hồ sơ chặn sửa chéo và người chỉ xem", async () => {
      const sql = "select studio.save_sheet($1,0,'source','{}')";
      const edit = "select studio.edit_content($1,0,0,'2027-01-01','approved',null)";
      const metrics = "select studio.save_metrics($1,0,0,0,'{}')";
      const change = "select studio.switch_lead($1,0,-1)";
      const log = "select studio.log_contact($1,0,'Quan tâm','test',null)";
      const quote = "select studio.review_quote($1,0,-1,'approved',null,'test')";
      const ledger = "select studio.post_ledger($1,0,'expense',50,current_date,null,null,'test')";
      await deny(ledger, [task]);
      await deny(quote, [task]);
      await deny(log, [task]);
      await deny(change, [task]);
      await deny(metrics, [task]);
      await deny(edit, [task]);
      await deny(sql, [task]);
      await query("reset role");
      await query("update studio.office_memberships set role='manager',permissions=array['finance.read','finance.write','tools.use'] where account_id=$1", [
        b.id,
      ]);
      await query("set local role studio_app");
      await deny(sql, [task], "P0002");
      await deny(ledger, [task], "P0002");
      await deny(quote, [task], "P0002");
      await deny(log, [task], "P0002");
      await deny(change, [task], "P0002");
      await deny(metrics, [task], "P0002");
      await deny(edit, [task], "P0002");
      await deny(
        "select studio.record_scan($1,0,$2)",
        [task, { items: [] }],
        "P0002",
      );
      await setToken(a.token);
      await deny(
        "select studio.save_sheet($1,0,'sales','{}')",
        [task],
        "P0002",
      );
      await deny(
        "select studio.save_sheet($1,0,'unknown','{}')",
        [task],
        "22023",
      );
    });
    await t.test("Tạm dừng, chống duyệt lặp, ghi lịch sử", async () => {
      await setToken(a.token);
      await query("select studio.task_action('pause',$1,0,'')", [task]);
      await deny(
        "select studio.task_action('approve',$1,1,'x')",
        [task],
        "22023",
      );
      await deny(
        "select studio.save_sheet($1,1,'source','{}')",
        [task],
        "P0002",
      );
      await query("select studio.task_action('resume',$1,1,'')", [task]);
      await query("select studio.task_action('approve',$1,2,'x')", [task]);
      await deny(
        "select studio.task_action('approve',$1,2,'x')",
        [task],
        "P0002",
      );
      assert.equal(
        (await one("select history from studio.tasks")).history.length,
        4,
      );
    });
    await t.test("Kho nội dung chặn ghi đè, duyệt lặp và ngày ngoài lịch", async () => {
      await query("savepoint library_test");
      await query("reset role");
      await query("update studio.tasks set stage=2,dossier=$2 where id=$1", [task, {
        source: { name: "A" }, campaign: { start: "2027-01-01", end: "2027-01-07" },
      }]);
      await query("set local role studio_app");
      const edit = "select studio.edit_content($1,3,$2,$3,$4,$5)";
      const draft = { headline: "A", body: "B", script: "C", cta: "D" };
      const date = "2027-01-01";
      await deny(edit, [task, 0, "2027-01-07", "pending", draft], "22023");
      await query(edit, [task, 0, date, "pending", draft]);
      await deny(edit, [task, 0, date, "pending", draft], "P0002");
      const post = "select studio.plan_post($1,3,$2,0,$3,$4,$5)";
      await deny(post, [task, 1, "scheduled", date, "09:30"], "22023");
      await query(edit, [task, 1, date, "approved", null]);
      await deny(edit, [task, 2, date, "revise", null], "22023");
      await deny(post, [task, 2, "scheduled", "2027-01-08", "09:30"], "22023");
      await deny(post, [task, 2, "scheduled", date, "24:00"], "22023");
      await query(post, [task, 2, "scheduled", date, "09:30"]);
      await deny(post, [task, 2, "done", null, null], "P0002");
      await query(post, [task, 3, "cancelled", null, null]);
      await deny(post, [task, 4, "done", null, null], "22023");
      await query(post, [task, 4, "scheduled", date, "10:30"]);
      const save = "select studio.save_metrics($1,3,$2,0,$3)";
      const sample = { views: "10", clicks: "5", orders: "1", ads: "2", other: "3", revenue: "8", adRevenue: "6" };
      await deny(save, [task, 5, sample], "22023");
      await query(post, [task, 5, "done", null, null]);
      await deny(post, [task, 6, "cancelled", null, null], "22023");
      await deny(save, [task, 6, { ...sample, adRevenue: "9" }], "22023");
      await query(save, [task, 6, sample]);
      await deny(save, [task, 6, sample], "P0002");
      await query(save, [task, 7, { ...sample, views: "15" }]);
      const result = await one("select library from studio.tasks where id=$1", [task]);
      assert.equal(result.library[0].metrics.views, "15");
      await query("rollback to library_test");
    });
    await t.test("Đổi khách giữ đúng kịch bản và chặn ghi từ tab cũ", async () => {
      await query("savepoint lead_test");
      const change = "select studio.switch_lead($1,$2,$3)";
      await deny(change, [task, 3, -1], "P0002");
      await query("reset role");
      const original = { customers: { alias: "A" }, sales: { answer: "A1" }, source: { name: "Tai nghe" } };
      await query("update studio.tasks set stage=3,dossier=$2 where id=$1", [task, original]);
      await query("set local role studio_app");
      await query(change, [task, 3, -1]);
      await deny(change, [task, 3, 0], "P0002");
      await deny(change, [task, 4, 1], "22023");
      await deny("select studio.save_sheet($1,3,'sales',$2)", [task, original.sales], "P0002");
      await query("select studio.save_sheet($1,4,'customers',$2)", [task, { alias: "B" }]);
      await query(change, [task, 5, 0]);
      const row = await one("select dossier,other_leads from studio.tasks where id=$1", [task]);
      assert.deepEqual(row.dossier, original);
      assert.deepEqual(row.other_leads, [{ customers: { alias: "B" } }]);
      await query("rollback to lead_test");
    });
    await t.test("Lịch sử theo từng khách, giữ lịch cũ và xóa lịch khi ngừng liên hệ", async () => {
      await query("savepoint contacts_test");
      const log = "select studio.log_contact($1,$2,$3,$4,$5)";
      const change = "select studio.switch_lead($1,$2,$3)";
      await deny(log, [task, 3, "Quan tâm", "Thử", null], "P0002");
      await query("reset role");
      await query("update studio.tasks set stage=3,dossier=$2 where id=$1", [task, { customers: { alias: "A" } }]);
      await query("set local role studio_app");
      await deny(log, [task, 3, "Quan tâm", "Thử", "2000-01-01"], "22023");
      await deny(log, [task, 3, "Khác", "Thử", null], "22023");
      await deny(log, [task, 3, "Quan tâm", " ", null], "22023");
      await query(log, [task, 3, "Quan tâm", "A1", "2099-01-01"]);
      await deny(log, [task, 3, "Quan tâm", "Trùng", null], "P0002");
      await query(log, [task, 4, "Đang tư vấn", "A2", null]);
      await query(change, [task, 5, -1]);
      await deny(log, [task, 6, "Hẹn lại", "Chưa có khách", null], "22023");
      await query("select studio.save_sheet($1,6,'customers',$2)", [task, { alias: "B" }]);
      await query(log, [task, 7, "Quan tâm", "B1", null]);
      await query(change, [task, 8, 0]);
      const read = () => one("select contacts,dossier,other_leads from studio.tasks where id=$1", [task]);
      const row = await read();
      assert.deepEqual(row.contacts.map(c => c.detail), ["A1", "A2"]);
      assert.equal(row.dossier.customers.next, "2099-01-01");
      assert.equal(row.other_leads[0].contacts[0].detail, "B1");
      await deny(log, [task, 9, "Ngừng liên hệ", "Dừng", "2099-01-01"], "22023");
      await query(log, [task, 9, "Ngừng liên hệ", "Dừng", null]);
      assert.equal((await read()).dossier.customers.next, undefined);
      await deny(log, [task, 10, "Quan tâm", "A3", null], "22023");
      await query("rollback to contacts_test");
    });
    await t.test("Đơn dự kiến đi theo khách, chặn duyệt lặp và hoàn thành sớm", async () => {
      await query("savepoint quotes_test");
      const sql = "select studio.review_quote($1,$2,$3,$4,$5,$6)";
      const values = { price: "100", cost: "30", other: "0", ads: "5", rate: "2,5", orders: "1", affiliate: false };
      const change = "select studio.switch_lead($1,$2,$3)";
      const finish = "select studio.task_action('approve',$1,$2,'test')";
      await deny(sql, [task, 3, -1, "pending", values, null], "P0002");
      await query("reset role");
      await query("update studio.tasks set stage=3,dossier=$2 where id=$1",
        [task, { customers: { alias: "A" }, source: { name: "B" } }]);
      await query("set local role studio_app");
      await deny(sql, [task, 3, -1, "pending", { ...values, orders: "0" }, null], "22023");
      await query(sql, [task, 3, -1, "pending", values, null]);
      await deny(sql, [task, 4, -1, "pending", values, null], "22023");
      await deny(finish, [task, 4], "22023");
      await query(change, [task, 4, -1]);
      await deny(finish, [task, 5], "22023");
      await deny(sql, [task, 4, -1, "approved", null, "test"], "P0002");
      await deny(sql, [task, 5, 0, "approved", null, " "], "22023");
      await query(sql, [task, 5, 0, "returned", null, "Sửa phí"]);
      await query(change, [task, 6, 0]);
      await query(sql, [task, 7, -1, "pending", { ...values, rate: "3" }, null]);
      await query(sql, [task, 8, -1, "approved", null, "Đã xem"]);
      await deny(sql, [task, 9, -1, "approved", null, "test"], "22023");
      const row = await one("select quotes from studio.tasks where id=$1", [task]);
      assert.deepEqual(row.quotes.map(q => q.status), ["returned", "approved"]);
      await query(finish, [task, 9]);
      await query("rollback to quotes_test");
    });
    await t.test("Sổ tài chính cô lập văn phòng, chống thanh toán vượt nợ và hủy trùng", async () => {
      await query("savepoint ledger_test");
      const post = "select studio.post_ledger($1,$2,$3,$4,'2025-05-02',$5,$6,'test')";
      await deny(post, [task, 3, "expense", 1, null, null], "P0002");
      await query("reset role");
      await query("update studio.tasks set stage=2 where id=$1", [task]);
      await query("set local role studio_app");
      await deny(post, [task, 3, "payable", 500, "2025-05-01", null], "22023");
      await query(post, [task, 3, "payable", 500, "2025-05-03", null]);
      const { id } = await one("select id from studio.ledger where task_id=$1", [task]);
      await deny(post, [task, 3, "expense", 1, null, null], "P0002");
      await deny("delete from studio.ledger where id=$1", [id]);
      await setToken(b.token);
      assert.equal((await query("select * from studio.ledger where task_id=$1", [task])).rowCount, 0);
      await setToken(a.token);
      await query(post, [task, 4, "payment", 200, null, id]);
      await deny(post, [task, 5, "payment", 301, null, id], "22023");
      await deny(post, [task, 5, "void", null, null, id], "22023");
      const part = await one("select id from studio.ledger where parent=$1", [id]);
      await query(post, [task, 5, "void", null, null, part.id]);
      await deny(post, [task, 6, "void", null, null, part.id], "P0002");
      await query(post, [task, 6, "void", null, null, id]);
      await deny(post, [task, 7, "payment", 1, null, id], "P0002");
      await query("rollback to ledger_test");
    });
    await t.test("Lưu đúng phiên bản và chặn ghi đè", async () => {
      const sql = "select studio.save_sheet($1,3,'analysis',$2)";
      await query(sql, [task, { fit: "3" }]);
      await deny(sql, [task, { fit: "2" }], "P0002");
      assert.equal(
        (await one("select dossier from studio.tasks")).dossier.analysis.fit,
        "3",
      );
    });
    await t.test(
      "Chủ hệ thống chỉ xem quản trị, hạn mức và thu hồi",
      async () => {
        await setToken(owner.token);
        assert.equal((await query("select * from studio.tasks")).rowCount, 0);
        await query("select studio.configure($1,true,1,0)", [a.office_id]);
        await setToken(a.token);
        await deny(
          "select studio.task_action('create',null,null,'x')",
          [],
          "P0001",
        );
        await setToken(owner.token);
        await query("select studio.configure($1,false,1,1)", [a.office_id]);
        await query("select studio.configure($1,true,1,2)", [a.office_id]);
        await setToken(a.token);
        assert.equal(await one("select * from studio.me()"), undefined);
        await setToken(b.token);
        await query("select studio.logout()");
        assert.equal(await one("select * from studio.me()"), undefined);
      },
    );
  } finally {
    await query("rollback");
    await db.end();
  }
});
