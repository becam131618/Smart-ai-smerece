import { fromPrice } from "../lib/observations.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { readHandoff } from "../lib/capabilities.ts";
import {
  importSeries,
  analyse,
  comparePrices,
  reportTool,
} from "../lib/research.ts";
const values = [...Array(7).fill(10), ...Array(7).fill(20)];
const line = (nums = values, k = "index", ref = "VN 01") =>
  "Ốp lưng;" + k + ";Mẫu thử;" + ref + ";2025-01-01;" + nums.join(",");
const study = (lines, asOf = "2025-01-14") =>
  importSeries("Phụ kiện điện thoại", 7, "", lines, asOf);
test("03B · tách hai hình thức, chỉ ra tín hiệu, chặn quyền tự động", () => {
  assert.equal(reportTool.automatic, false);
  assert.deepEqual(reportTool.permissions, ["tools.use", "finance.read"]);
  const r = analyse(study(line()), "Bán hàng");
  assert.deepEqual(r.rows[0].trend, {
    direction: "tăng",
    previous: 10,
    current: 20,
  });
  assert.deepEqual(r.leads, ["Ốp lưng"]);
  const a = analyse(
    study(line(values, "content").replace("Ốp lưng", "Máy xay")),
    "Affiliate",
  );
  assert.match(a.next, /hoa hồng/);
  assert.deepEqual(a.leads, ["Máy xay"]);
  assert.deepEqual(
    analyse(study(line(values, "content")), "Bán hàng").leads,
    [],
  );
});
test("03B · không lấp ngày trống, sai thang, thiếu quyền, giới hạn nhập", () => {
  for (const v of [
    line([101]),
    line([-1]),
    line([1], "click"),
    line(["?"]),
    line().replace("Mẫu thử", "api key"),
    line().repeat(1000),
  ])
    assert.throws(() => study(v));
  for (const v of [line([1, 2]), line(["?", ...values.slice(1)])])
    assert.equal(analyse(study(v), "Affiliate").rows[0].trend, null);
  assert.deepEqual(analyse(study(line(), "2025-02-01"), "Affiliate").leads, []);
  const rank = analyse(
    study("Dưỡng da;rank;Nguồn thử;VN năm;2024;1"),
    "Bán hàng",
  );
  assert.equal(rank.rows[0].trend, null);
  assert.deepEqual(rank.leads, []);
});
test("03B · trùng, mâu thuẫn, hai bản xuất khác thang", () => {
  const check = (v) => analyse(study(line() + "\n" + v), "Affiliate");
  assert.equal(check(line()).rows.length, 1);
  for (const key of ["VN 01", "VN 02"]) {
    const r = check(line(values.toReversed(), "index", key));
    assert.equal(r.conflict, true);
    assert.deepEqual(r.leads, []);
  }
  assert.equal(check(line(values, "index", "VN 02")).rows.length, 2);
});
test("03B · đủ hai kỳ, dài hạn và lặp 365 ngày", () => {
  for (const days of [7, 30, 90, 365]) {
    const nums = Array.from({ length: 730 }, (_, i) => (i % 365 < 275 ? 1 : 2));
    nums[729] = 5;
    const doc = importSeries("Gia dụng", days, "", line(nums), "2027-01-01");
    const row = analyse(doc, "Affiliate").rows[0];
    assert.ok(row.trend);
    if (days === 90) assert.ok(row.repeat);
  }
});
test("03B · bảng giá không phải nhu cầu, cùng mốc, tiền tệ, quy cách, biến thể", () => {
  const a = {
    source: "open-prices",
    store: "1",
    unit: "unit",
    pack: "50g",
    product: "123",
    observed: "2024-01-01",
    currency: "USD",
    price: 1,
  };
  const b = { ...a, observed: "2024-01-02", price: 2 };
  assert.equal(comparePrices([a, a]).delta, null);
  const p = comparePrices([b, a, b]);
  assert.deepEqual(
    [p.n, p.mean, p.median, p.spread, p.delta],
    [2, 1.5, 1.5, 1, 1],
  );
  assert.equal(comparePrices([a, { ...a, price: 2 }]).conflict, true);
  for (const diff of [
    { unit: null },
    { source: "user" },
    { store: "3" },
    { pack: "60g" },
    { currency: "VND" },
    { variant: "Đỏ" },
  ])
    assert.equal(comparePrices([a, { ...b, ...diff }]), null);
});
test("03B · RLS, duyệt bản hiện hành, bàn giao, chặn tự động và thu hồi", async () => {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  const app = new Client({ connectionString: process.env.DATABASE_URL });
  const admin = new Client({
    connectionString: process.env.ADMIN_DATABASE_URL,
  });
  await app.connect();
  await admin.connect();
  const one = async (sql, args) => (await app.query(sql, args)).rows[0];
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
      user = await login(),
      o = user.office_id;
    const doc = study(line(), new Date().toISOString().slice(0, 10));
    const submit = (g, price = null) =>
      one("select studio.submit_research($1,$2,1,$3,$4,$5) id", [
        o,
        g,
        doc,
        analyse(doc, "Affiliate").text,
        price,
      ]);
    const create = async (title) =>
      (
        await one("select studio.create_objective($1,$2,$3,'business',$4) g", [
          o,
          randomUUID(),
          title,
          { mode: "Affiliate" },
        ])
      ).g;
    const approve = (g) =>
      one("select studio.advance_objective($1,$2,0,'approve',null)", [o, g]);
    const mixed = await create("Làm website và bán hàng");
    await approve(mixed);
    await assert.rejects(submit(mixed), /stale/);
    const g = await create("Khảo sát phụ kiện");
    await assert.rejects(submit(g), /stale/);
    await approve(g);
    // Lab fixture under a distinct office. One batch, two geographical scopes.
    const item = {
      id: 1,
      product_code: "12345678",
      type: "PRODUCT",
      duplicate_of: null,
      price_is_discounted: false,
      price: 12000,
      date: "2025-01-01",
      currency: "VND",
      product_id: 1,
      location_id: 1,
      price_per: "UNIT",
      product: {
        id: 1,
        code: "12345678",
        product_name: "Ốp lưng mẫu",
        quantity: "1 chiếc",
        brands: null,
        categories_tags: [],
      },
      location: { id: 1, osm_name: "Điểm thử", osm_address_country_code: "VN" },
    };
    const { batch } = await one(
      "select studio.begin_market($1,'open-prices') batch",
      [o],
    );
    const records = [
      fromPrice(item),
      fromPrice({
        ...item,
        id: 2,
        location_id: 2,
        location: { ...item.location, id: 2, osm_address_country_code: "FR" },
      }),
    ];
    await one("select studio.finish_market($1,$2,$3,'ok')", [
      o,
      batch,
      JSON.stringify(records),
    ]);
    const {
      rows: [local, foreign],
    } = await app.query(
      "select id from studio.market_observations where batch=$1 order by record->>'ref'",
      [batch],
    );
    await assert.rejects(submit(g, foreign.id), /stale/);
    const { id } = await submit(g, local.id);
    await assert.rejects(submit(g), /stale/);
    const read = () =>
      one("select * from studio.execution_runs where id=$1", [id]);
    assert.equal((await read()).observation, local.id);
    assert.equal((await read()).status, "review");
    await one("select studio.advance_objective($1,$2,3,'accept',null)", [o, g]);
    const { steps } = await one(
      "select steps from studio.objectives where id=$1",
      [g],
    );
    assert.equal(
      readHandoff(steps[1].input, g, o, steps[0].id).verified,
      false,
    );
    assert.ok(!JSON.stringify(steps).includes("Ốp lưng"));
    assert.equal((await read()).status, "approved");
    await assert.rejects(
      one("select studio.execute_step($1,$2,4,$3,'run','{}')", [
        o,
        g,
        randomUUID(),
      ]),
      /missing/,
    );
    // Isolated, uncommitted gate for the backup suite, which runs without queue.check.
    await admin.query("begin");
    if (!(await one("select studio.dispatch_ready() ok")).ok)
      await admin.query(
        "insert into studio.dispatch_gate(epoch) values(studio.runtime_epoch()) on conflict do nothing",
      );
    await admin.query("set local role studio_app");
    await admin.query("select set_config('studio.token',$1,true)", [
      user.token,
    ]);
    await assert.rejects(
      admin.query("select studio.set_auto($1,$2,4,true,'{}','user')", [o, g]),
      /missing/,
    );
    await admin.query("rollback");
    await one("select set_config('studio.token',$1,false)", [other.token]);
    assert.equal(await read(), undefined);
    await assert.rejects(submit(g));
    await one("select set_config('studio.token',$1,false)", [user.token]);
    await admin.query(
      "update studio.office_memberships set role='manager',permissions=array['tools.use'] where office_id=$1 and account_id=$2",
      [o, user.id],
    );
    assert.equal(await read(), undefined);
    await assert.rejects(submit(g));
  } finally {
    await app.end();
    await admin.end();
  }
});
