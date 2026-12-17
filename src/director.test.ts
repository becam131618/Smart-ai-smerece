import { expect, test } from "vitest";
import { execute, localDirector } from "./director";
import { seed } from "./seed";
import { schema } from "./model";
import { advise } from "./services";
test("Tạo chiến dịch có đủ vai trò, không tự duyệt hoặc đăng", async () => {
  const data = seed();
  const plan = await localDirector.plan(
    "Lập chiến dịch Facebook và TikTok cho SP001",
    data.products,
  );
  expect(data.drafts).toHaveLength(0);
  const saved = schema.parse({ ...data, ...execute(plan, data) });
  expect(saved.commands[0].tasks).toHaveLength(7);
  expect(saved.agents.every((a) => a.history.length === 1)).toBe(true);
  expect(saved.drafts).toHaveLength(2);
  expect(saved.drafts.every((d) => !d.approved)).toBe(true);
  expect(saved.posts).toHaveLength(0);
  expect(schema.parse({ ...saved, commands: undefined }).commands).toEqual([]);
});
test("Tiếp nối khi có ngữ cảnh, từ chối mã sai hoặc nhiều mã", async () => {
  const { products } = seed();
  expect(
    (await localDirector.plan("Viết quảng cáo cho mẫu này", products, "SP002"))
      .product.code,
  ).toBe("SP002");
  for (const q of [
    "Viết bài cho SP999",
    "Lập chiến dịch SP001 SP002",
    "Viết cho mẫu này",
  ]) {
    await expect(localDirector.plan(q, products)).rejects.toThrow();
  }
});
test("Chặn khi kho thay đổi hoặc nhân viên tạm dừng", async () => {
  const data = seed();
  const plan = await localDirector.plan("Chiến dịch loa mini", data.products);
  data.agents[4].active = false;
  expect(() => execute(plan, data)).toThrow();
  data.agents[4].active = true;
  expect(() => execute(plan, seedWithChange(data))).toThrow();
  function seedWithChange(d: typeof data) {
    return { ...d, products: [] };
  }
});
test("Ngân sách, cận dưới nghiêm ngặt và ngữ cảnh", () => {
  const { products } = seed();
  expect(advise("Tai nghe dưới 450k", products).matches).toHaveLength(0);
  expect(advise("Tai nghe tối đa 450.000đ", products).matches[0]?.code).toBe(
    "SP001",
  );
  expect(
    advise("Ngân sách 1,5 triệu", products, [products[5]]).matches[0]?.code,
  ).toBe("SP006");
  expect(
    advise("Công nghệ dưới 300k", products).matches.every(
      (p) => p.price < 300000,
    ),
  ).toBe(true);
});
