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
