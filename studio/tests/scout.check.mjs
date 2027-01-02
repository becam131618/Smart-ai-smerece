import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { manual } from "../lib/observations.ts";
import {
  shortlist,
  marketIntent,
  scout,
  matches,
} from "../lib/market-scout.ts";
import {
  importSeries,
  describe,
  currentStudy,
  analyse,
  windowOf,
} from "../lib/research.ts";

const today = "2026-06-30";
const sample = (n, metric = "search", points = Array(n).fill(42)) =>
  importSeries(
    "Phụ kiện",
    90,
    "",
    "Giá đỡ;" +
      metric +
      ";Nguồn thử;VN 1;" +
      new Date(Date.parse(today) - (n - 1) * 86400000)
        .toISOString()
        .slice(0, 10) +
      ";" +
      points.join(","),
    today,
  );
test("03C · 90 ngày không lấy mốc 91, không cần 180 ngày", () => {
  const x = currentStudy(
    sample(
      90,
      "search",
      Array.from({ length: 90 }, (_, i) => i),
    ),
  );
  for (const n of [7, 30, 90]) {
    const w = windowOf(x.series[0], today, n);
    assert.equal(w.count, n);
    assert.equal(w.trend.direction, "tăng");
  }
  assert.equal(analyse(x, "Affiliate").rows[0].trend.previous, 22);
  assert.throws(() => currentStudy(sample(91)));
  assert.throws(() => currentStudy({ ...x, days: 365 }));
  const stale = { ...x.series[0], start: "2026-04-01", values: [99] };
  assert.equal(windowOf(stale, today, 90), null);
  assert.equal(windowOf({ ...stale, start: "2026-04-02" }, today, 90).count, 1);
  assert.equal(windowOf({ ...stale, metric: "rank" }, today, 90), null);
});
test("03C · ổn định theo ngưỡng, mới và độc đáo không cần đơn", () => {
  const stable = currentStudy(sample(30), { benchmark: 40 });
  assert.ok(describe(stable.series[0], today, 30).tags.includes("demand"));
  assert.ok(!describe(stable.series[0], today, 90).tags.includes("demand"));
  const idea = currentStudy(sample(1, "idea", ["?"]), {
    distinction: "Gập gọn",
    use: "Giữ máy",
    problem: "Thiếu chỗ",
    contentIdea: "Quay dùng thử",
  });
  const [c] = shortlist(
    today,
    90,
    [{ id: randomUUID(), doc: idea, mode: "Affiliate" }],
    [],
  );
  assert.ok(matches(c, { intent: "unique", productQuery: "gia do" }));
  assert.ok(matches(c, { intent: "affiliate" }));
  assert.ok(!matches(c, { sale: "Bán hàng" }));
  assert.ok(!matches(c, { intent: "demand" }));
  assert.equal(windowOf(c.doc.series[0], today, 7).mean, null);
  assert.deepEqual(
    shortlist(
      "2027-01-01",
      90,
      [{ id: randomUUID(), doc: idea, mode: "Affiliate" }],
      [],
    ),
    [],
  );
});
test("03C · tách nhu cầu, lượt xem, chỉ thị và tuyến website", () => {
  const views = currentStudy(sample(7, "views"), { benchmark: 5 });
  assert.ok(!describe(views.series[0], today, 7).tags.includes("demand"));
  assert.match(
    marketIntent("Tìm mặt hàng độc đáo cho Affiliate trong 7 ngày"),
    /intent=unique.*span=7.*sale=Affiliate/,
  );
  assert.equal(marketIntent("Tìm mặt hàng và thiết kế website"), null);
  assert.equal(
    marketIntent("Tìm sản phẩm Affiliate và lập kế hoạch Marketing"),
    null,
  );
  assert.throws(() => currentStudy(sample(5), { commission: 101 }));
});
test("03C · PostgreSQL danh sách VN, RLS, lưu, bỏ qua, thu hồi và khóa worker", async () => {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  const db = new Client({ connectionString: process.env.DATABASE_URL }),
    admin = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  await db.connect();
  await admin.connect();
  const one = async (sql, args) => (await db.query(sql, args)).rows[0];
  const login = async () => {
    const { token } = await one(
      "select studio.authenticate($1,$2,'Lab') token",
      [randomUUID() + "@example.org", randomUUID()],
    );
    await one("select set_config('studio.token',$1,false)", [token]);
    return { ...(await one("select * from studio.me()")), token };
  };
  try {
    const other = await login(),
      u = await login(),
      o = u.office_id;
    const stamp = new Date().toISOString().slice(0, 10);
    const input = manual({
      product: "A01",
      name: "Giá đỡ",
      supplier: "Nơi thử",
      price: "120000",
      currency: "VND",
      pack: "1 chiếc",
      proof: "Mẫu lab",
      observed: stamp,
      url: "https://example.org/test",
      region: "VN",
    });
    const { id } = await one("select studio.begin_market($1,'user') id", [o]);
    await one("select studio.finish_market($1,$2,$3,'ok')", [
      o,
      id,
      JSON.stringify([input]),
    ]);
    const list = await scout(db, o, stamp, 90);
    assert.equal(list.length, 1);
    const item = list[0].key;
    const choice = (op) =>
      one("select studio.market_choice($1,$2,$3)", [o, op, item]);
    await choice("on");
    await choice("saved");
    assert.equal(
      (await one("select state from studio.market_picks")).state,
      "saved",
    );
    await assert.rejects(choice("selected"));
    await assert.rejects(one("select studio.refresh_market(null)"));
    await admin.query("begin");
    await admin.query(
      "insert into studio.dispatch_gate(epoch) values(studio.runtime_epoch()) on conflict do nothing",
    );
    const wid = randomUUID();
    await admin.query(
      "insert into studio.worker_pulse values(1,$1,now(),studio.queue_cluster()) on conflict(slot) do update set worker=$1,beat=now()",
      [wid],
    );
    await admin.query("set local role studio_worker");
    const run = async () =>
      (await admin.query("select studio.refresh_market($1) ok", [wid])).rows[0]
        .ok;
    assert.equal(await run(), true);
    assert.equal(await run(), false);
    await admin.query("reset role");
    assert.deepEqual(
      (
        await admin.query(
          "select refs from studio.market_watch where office_id=$1",
          [o],
        )
      ).rows[0].refs,
      [item],
    );
    await admin.query("rollback");
    await choice("off");
    await choice("ignored");
    await one("select set_config('studio.token',$1,false)", [other.token]);
    assert.deepEqual(await scout(db, o, stamp, 90), []);
    assert.equal(await one("select * from studio.market_picks"), undefined);
    await assert.rejects(choice("saved"));
    await one("select set_config('studio.token',$1,false)", [u.token]);
    await choice("on");
    await admin.query(
      "update studio.office_memberships set role='manager',permissions=array['tools.use'] where office_id=$1 and account_id=$2",
      [o, u.id],
    );
    await assert.rejects(choice("on"));
    assert.equal(
      (
        await admin.query(
          "select enabled from studio.market_watch where office_id=$1",
          [o],
        )
      ).rows[0].enabled,
      false,
    );
    assert.deepEqual(await scout(db, o, stamp, 90), []);
  } finally {
    await db.end();
    await admin.end();
  }
});
