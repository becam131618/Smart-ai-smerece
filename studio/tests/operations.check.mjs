import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";

async function scenario(run) {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  const clients = [];
  async function connect(admin = false) {
    const c = new Client({
      connectionString: admin
        ? process.env.ADMIN_DATABASE_URL
        : process.env.DATABASE_URL,
    });
    clients.push(c);
    await c.connect();
    return c;
  }
  try {
    const app = await connect(),
      peer = await connect(),
      admin = await connect(true);
    const login = async (c) => {
      const {
        rows: [{ token }],
      } = await c.query("select studio.authenticate($1,$2,'Lab') token", [
        randomUUID() + "@example.org",
        randomUUID(),
      ]);
      await c.query("select set_config('studio.token',$1,false)", [token]);
      return (await c.query("select * from studio.me()")).rows[0];
    };
    const user = await login(app),
      tenant = user.office_id;
    const create = async (
      room = "business",
      key = randomUUID(),
      request = "Tìm sản phẩm Affiliate",
      opts = {},
    ) =>
      (
        await app.query("select studio.create_objective($1,$2,$3,$4,$5) id", [
          tenant,
          key,
          request,
          room,
          opts,
        ])
      ).rows[0].id;
    const read = async (id, c = app) =>
      (await c.query("select * from studio.objectives where id=$1", [id]))
        .rows[0];
    const act = (id, v, op, note = null, c = app, office = tenant) =>
      c.query("select studio.advance_objective($1,$2,$3,$4,$5)", [
        office,
        id,
        v,
        op,
        note,
      ]);
    await run({ app, peer, admin, user, tenant, create, read, act, login });
  } finally {
    await Promise.all(clients.map((c) => c.end()));
  }
}

test("Kinh doanh · phiên bản, hạn mức, duyệt và chuyển giao 8 bước", () =>
  scenario(async ({ app, admin, tenant, create, read, act }) => {
    await admin.query("update studio.offices set task_limit=1 where id=$1", [
      tenant,
    ]);
    const key = randomUUID(),
      id = await create("business", key);
    assert.equal(await create("business", key), id);
    await assert.rejects(create("web"), /quota/);
    await assert.rejects(act(id, 0, "start"));
    await assert.rejects(
      app.query("select studio.task_action('approve',$1,0,'Sai luồng')", [id]),
    );
    await act(id, 0, "approve");
    let v = 1;
    for (let i = 0; i < 8; i++) {
      await act(id, v++, "start");
      await assert.rejects(act(id, v, "submit", " "));
      await act(id, v++, "fixture");
      await assert.rejects(act(id, v - 1, "accept"));
      await assert.rejects(act(id, v, "start"));
      await act(id, v++, "accept");
      const g = await read(id),
        step = g.steps[i];
      assert.equal(step.output.sample, true);
      assert.equal(step.usage.actualCost, null);
      assert.equal(step.usage.provider, "fixture");
      assert.ok(step.elapsedMs >= 0);
      assert.equal(step.staff, [1, 2, 2, 4, 3, 4, 5, 6][i]);
      assert.equal(step.output.approvedVersion, v - 1);
      assert.equal(step.output.verified, false);
      if (i < 7) {
        assert.equal(g.steps[i + 1].depends, step.id);
        assert.deepEqual(g.steps[i + 1].input, step.output);
      } else assert.equal(g.state, "done");
    }
    await assert.rejects(act(id, v, "resume"));
    assert.ok(await create("web"));
  }));

test("Website · đồng thời, tạm dừng, thử lại hữu hạn, hủy và lịch sử", () =>
  scenario(async ({ app, peer, create, read, act }) => {
    const id = await create("web", randomUUID(), "Thiết kế website");
    const g = await read(id);
    assert.deepEqual(
      g.steps.map((s) => s.kind),
      [
        "intake",
        "spec",
        "design",
        "code",
        "test",
        "deploy",
        "handoff",
        "maintain",
      ],
    );
    const token = (await app.query("select current_setting('studio.token') t"))
      .rows[0].t;
    await peer.query("select set_config('studio.token',$1,false)", [token]);
    await act(id, 0, "approve");
    const race = await Promise.allSettled([
      act(id, 1, "start"),
      act(id, 1, "start", null, peer),
    ]);
    assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
    await act(id, 2, "pause");
    await assert.rejects(act(id, 3, "submit", "Nháp"));
    await act(id, 3, "resume");
    await act(id, 4, "submit", "Yêu cầu cũ");
    await act(id, 5, "reject");
    for (const v of [6, 9]) {
      await act(id, v, "retry");
      await act(id, v + 1, "start");
      await act(id, v + 2, "fail", "Thiếu thông tin");
    }
    await assert.rejects(act(id, 12, "retry"));
    await act(id, 12, "cancel");
    await assert.rejects(act(id, 13, "resume"));
    assert.equal(
      (await read(id, peer)).journal[5].step.output.text,
      "Yêu cầu cũ",
    );
  }));

test("RLS · chéo văn phòng, hạn chế công cụ, ngân sách, hạ quyền và thu hồi", () =>
  scenario(
    async ({ app, admin, peer, user, tenant, create, read, act, login }) => {
      const other = await login(peer),
        id = await create();
      assert.equal(await read(id, peer), undefined);
      for (const t of [other.office_id, tenant])
        await assert.rejects(act(id, 0, "approve", null, peer, t), {
          code: "42501",
        });
      await assert.rejects(
        app.query("update studio.objectives set state=$1", ["done"]),
        { code: "42501" },
      );
      await assert.rejects(
        create("web", randomUUID(), "x", { tool: "external" }),
      );
      const role = (role, perms = [], status = "active") =>
        admin.query(
          "update studio.office_memberships set role=$2,permissions=$3,status=$4 where account_id=$1",
          [user.id, role, perms, status],
        );
      await role("manager");
      await assert.rejects(create("web", randomUUID(), "x", { budget: "120" }));
      await act(id, 0, "approve");
      await assert.rejects(act(id, 1, "start"), { code: "42501" });
      await role("manager", ["tools.use"]);
      await act(id, 1, "start");
      for (const r of ["viewer", "member", "manager"]) {
        await role(r, [], r === "manager" ? "revoked" : "active");
        assert.equal(await read(id), undefined);
        await assert.rejects(act(id, 2, "fixture"), { code: "42501" });
      }
    },
  ));

test("Ngân sách riêng, không tự tạo bút toán, dữ liệu mẫu truyền qua bản thủ công", () =>
  scenario(async ({ app, admin, tenant, create, read, act, user }) => {
    const id = await create("business", randomUUID(), "Tiếp thị liên kết", {
      mode: "Affiliate",
      budget: "123456",
    });
    assert.equal((await read(id)).budget, "123456");
    await assert.rejects(
      create("business", randomUUID(), "Tiếp thị liên kết"),
      { code: "23505" },
    );
    for (const [v, op] of [
      "approve",
      "start",
      "fixture",
      "accept",
      "start",
      "submit",
      "accept",
    ].entries()) {
      await act(id, v, op, op === "submit" ? "Nháp có nguồn từ mẫu" : null);
    }
    const step = (await read(id)).steps[2];
    assert.ok(step.input.sample);
    assert.equal(step.input.provider, "manual");
    assert.equal(step.input.approvedVersion, 6);
    assert.equal(
      (
        await app.query("select * from studio.ledger where office_id=$1", [
          tenant,
        ])
      ).rowCount,
      0,
    );
    await admin.query(
      "update studio.office_memberships set role='manager',permissions=array['tools.use'] where account_id=$1",
      [user.id],
    );
    assert.equal(await read(id), undefined);
    await assert.rejects(act(id, 7, "start"), { code: "42501" });
  }));

test("021 · phiên bản, kết quả muộn, thu hồi, cách ly và duyệt kế hoạch rút gọn", () =>
  scenario(
    async ({ app, admin, user, tenant, peer, login, create, read, act }) => {
      const id = await create(
        "business",
        randomUUID(),
        "Tôi đã có sản phẩm, chỉ cần Marketing",
      );
      const other = await login(peer);
      const call = (ticket, op, data = {}, c = app, scope = tenant) =>
        c.query("select studio.planning($1,$2,0,$3,$4,$5)", [
          scope,
          id,
          ticket,
          op,
          data,
        ]);
      const model = "test-local";
      const payload = {
        provider: "ollama",
        usage: { model },
        plan: {
          room: "business",
          steps: [
            {
              kind: "strategy",
              staff: 4,
              tool: "internal",
              previous: null,
              approval: true,
            },
          ],
        },
      };
      const a = randomUUID(),
        b = randomUUID(),
        d = randomUUID();
      await assert.rejects(call(a, "begin", { model }, peer, other.office_id));
      await assert.rejects(call(a, "begin", { model }, peer));
      await assert.rejects(
        app.query("update studio.planning_runs set status='applied'"),
        { code: "42501" },
      );
      await call(a, "begin", { model });
      await assert.rejects(call(a, "begin", { model }));
      await assert.rejects(call(b, "begin", { model }));
      await call(a, "cancel");
      await assert.rejects(call(a, "save", payload));
      await call(b, "begin", { model });
      await admin.query(
        "update studio.office_memberships set status='revoked' where account_id=$1",
        [user.id],
      );
      await assert.rejects(call(b, "save", payload));
      await admin.query(
        "update studio.office_memberships set status='active' where account_id=$1",
        [user.id],
      );
      await assert.rejects(call(b, "save", payload));
      await call(d, "begin", { model });
      for (const edit of [
        { previous: "strategy" },
        { kind: "design" },
        { tool: "external" },
        { approval: false },
        { staff: 0 },
      ]) {
        await assert.rejects(
          call(d, "save", {
            ...payload,
            plan: {
              room: "business",
              steps: [{ ...payload.plan.steps[0], ...edit }],
            },
          }),
        );
      }
      await call(d, "save", payload);
      await assert.rejects(call(randomUUID(), "begin", { model }), /quota/);
      assert.equal(
        (
          await peer.query("select * from studio.planning_runs where goal=$1", [
            id,
          ])
        ).rowCount,
        0,
      );
      await call(d, "apply");
      const draft = await read(id);
      assert.equal(draft.state, "plan");
      assert.equal(draft.approved_by, null);
      assert.equal(draft.steps.length, 1);
      assert.equal(draft.journal.at(-1).previousSteps.length, 8);
      await assert.rejects(act(id, 0, "approve"));
      await assert.rejects(act(id, 1, "start"));
      for (const [i, op] of ["approve", "start", "fixture", "accept"].entries())
        await act(id, i + 1, op);
      assert.equal((await read(id)).state, "done");
      assert.equal(
        (
          await app.query("select * from studio.ledger where office_id=$1", [
            tenant,
          ])
        ).rowCount,
        0,
      );
    },
  ));

test("021 · hết hạn sau sự cố, kết quả đến sau tạm dừng", () =>
  scenario(async ({ app, tenant, admin, create, act }) => {
    const id = await create();
    const begin = (t) =>
      app.query("select studio.planning($1,$2,0,$3,'begin',$4)", [
        tenant,
        id,
        t,
        { model: "lab" },
      ]);
    const a = randomUUID(),
      b = randomUUID();
    await begin(a);
    await admin.query(
      "update studio.planning_runs set started=now()-interval '2 minutes' where id=$1",
      [a],
    );
    await begin(b);
    await act(id, 0, "pause");
    assert.deepEqual(
      (
        await app.query(
          "select status from studio.planning_runs where goal=$1 order by started",
          [id],
        )
      ).rows.map((r) => r.status),
      ["expired", "cancelled"],
    );
    await assert.rejects(
      app.query("select studio.planning($1,$2,0,$3,'save','{}')", [
        tenant,
        id,
        b,
      ]),
    );
  }));

test("021 · giới hạn giờ theo văn phòng và tranh chấp từ hai kết nối", () =>
  scenario(async ({ app, peer, create, tenant, admin, user }) => {
    const token = (await app.query("select current_setting('studio.token') t"))
      .rows[0].t;
    await peer.query("select set_config('studio.token',$1,false)", [token]);
    const model = { model: "lab" };
    const invoke = (c, id, nonce, op) =>
      c.query("select studio.planning($1,$2,0,$3,$4,$5)", [
        tenant,
        id,
        nonce,
        op,
        model,
      ]);
    for (let i = 0; i < 4; i++) {
      const id = await create("business", randomUUID(), "Marketing " + i);
      for (let j = 0; j < 3; j++) {
        const nonce = randomUUID();
        if (i === 0 && j === 0) {
          const race = await Promise.allSettled(
            [app, peer].map((c) => invoke(c, id, nonce, "begin")),
          );
          assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
        } else await invoke(app, id, nonce, "begin");
        await invoke(app, id, nonce, "cancel");
      }
    }
    const id = await create("business", randomUUID(), "Marketing 5");
    await assert.rejects(invoke(app, id, randomUUID(), "begin"), /quota/);
    await admin.query(
      "update studio.office_memberships set role='manager',permissions='{}' where account_id=$1",
      [user.id],
    );
    await assert.rejects(invoke(app, id, randomUUID(), "begin"), {
      code: "42501",
    });
    assert.equal(
      (
        await app.query(
          "select * from studio.planning_runs where office_id=$1",
          [tenant],
        )
      ).rowCount,
      0,
    );
  }));

test("022 · làm rõ giữ ID và lịch sử, chặn kết quả cũ, giữ token lỗi", () =>
  scenario(async ({ app, tenant, create, read, act, peer }) => {
    const id = await create(),
      ticket = randomUUID();
    const call = (op, data, ver = 0, c = app) =>
      c.query("select studio.planning($1,$2,$3,$4,$5,$6)", [
        tenant,
        id,
        ver,
        ticket,
        op,
        data,
      ]);
    await call("begin", { model: "lab" });
    await call("fail", {
      error: "incomplete",
      usage: { model: "lab", tokensIn: 37, tokensOut: 22 },
    });
    const request = "Tìm nguồn hàng Affiliate đồ len";
    await assert.rejects(call("clarify", { request }, 0, peer));
    await call("clarify", { request });
    const g = await read(id);
    assert.equal(g.request, request);
    assert.equal(g.journal.at(-1).previousRequest, "Tìm sản phẩm Affiliate");
    assert.equal(g.version, 1);
    await assert.rejects(call("clarify", { request: "Ghi cũ" }));
    await assert.rejects(act(id, 0, "approve"));
    assert.deepEqual(
      (
        await app.query("select usage from studio.planning_runs where id=$1", [
          ticket,
        ])
      ).rows[0].usage,
      { model: "lab", tokensIn: 37, tokensOut: 22 },
    );
    await act(id, 1, "approve");
    await assert.rejects(call("clarify", { request: "Đổi sau duyệt" }, 2));
  }));
test("022 · hợp đồng bàn giao giữ nguồn, không nâng fixture thành dữ liệu thật", () =>
  scenario(async ({ tenant, create, read, act }) => {
    const { readHandoff } = await import("../lib/capabilities.ts");
    const id = await create();
    for (const [v, op] of ["approve", "start", "fixture", "accept"].entries())
      await act(id, v, op);
    const [first, next] = (await read(id)).steps;
    const packet = readHandoff(next.input, id, tenant, first.id);
    assert.equal(packet.verified, false);
    assert.equal(packet.restriction, "draft");
    for (const change of [
      { verified: true },
      { office: randomUUID() },
      { approvedVersion: 0 },
      { sample: false },
      { goal: randomUUID() },
      { tool: "shell" },
    ])
      assert.throws(() =>
        readHandoff({ ...packet, ...change }, id, tenant, first.id),
      );
  }));
