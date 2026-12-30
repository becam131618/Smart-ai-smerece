import test from "node:test";
import assert from "node:assert/strict";
import { classify, lanes, profile } from "../lib/operations.ts";
import { proposeSteps, validateSteps } from "../lib/director-ai.ts";

test("Phân loại tiếng Việt, không tự chọn khi mơ hồ", () => {
  assert.equal(
    classify("Tìm sản phẩm Affiliate và lập kế hoạch Marketing", ""),
    "business",
  );
  assert.equal(
    classify("Thiết kế website giới thiệu dịch vụ cho một doanh nghiệp", ""),
    "web",
  );
  assert.throws(() => classify("Website bán hàng", ""));
  assert.throws(() => classify("", "web"));
});
test("Đề xuất sai phòng, phụ thuộc vòng, trùng bước, thiếu dữ liệu, sai quyền", () => {
  const plan = lanes.business.map((kind, i) => ({
    kind,
    previous: lanes.business[i - 1] ?? null,
    tool: "internal",
    instruction: "Nháp",
    staff: profile(kind).id,
  }));
  assert.deepEqual(validateSteps("business", plan), plan);
  assert.throws(() => validateSteps("web", plan));
  for (const edit of [
    { previous: "report" },
    { staff: 55 },
    { kind: "source" },
    { instruction: " " },
    { tool: "publish" },
    { paid: true },
  ])
    assert.throws(() =>
      validateSteps("business", [{ ...plan[0], ...edit }, ...plan.slice(1)]),
    );
});
test("Adapter giới hạn đầu vào, phản hồi, lỗi mạng, timeout và nguồn số liệu", async () => {
  const input = { room: "web", remaining: 1, model: "lab" };
  const send = async (url, opts) => {
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    assert.ok(opts.signal);
    return Response.json({
      done: true,
      response: JSON.parse(opts.body).prompt,
    });
  };
  const result = await proposeSteps(input, send);
  assert.equal(result.provider, "fixture");
  assert.equal(result.tokensIn, null);
  for (const edit of [{ remaining: 0 }, { finance: 1 }, { model: "cloud" }])
    await assert.rejects(proposeSteps({ ...input, ...edit }, send));
  for (const response of [
    Response.error(),
    Response.json({ done: true, response: "{}" }),
    new Response("x".repeat(32769)),
  ])
    await assert.rejects(proposeSteps(input, async () => response));
  await assert.rejects(
    proposeSteps(input, async () => {
      throw new DOMException("timeout", "TimeoutError");
    }),
    { name: "TimeoutError" },
  );
});
