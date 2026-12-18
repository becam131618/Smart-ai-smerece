import { expect, test } from "vitest";
import { consult, interestOf, resume, saveConsultation } from "./consulting";
import { seed } from "./seed";
import { schema } from "./model";
import { readBudget } from "./services";

const { products } = seed();
const first = products[0];
const summary = {
  name: "Khách thử",
  need: "học online",
  interest: interestOf(first),
  follow: "2026-08-23",
  note: "Hỏi màu",
  budget: { limit: 500000, strict: true },
};

test("Đọc đơn vị tiền và ranh giới ngân sách", () => {
  expect(readBudget("ngân sách là 1,25 triệu")?.value).toEqual({
    limit: 1250000,
    strict: false,
  });
  expect(readBudget("dưới 500.000 đồng")?.value).toEqual(summary.budget);
  expect(readBudget("tối đa 0k")).toBeUndefined();
});

test("Giữ nhu cầu khi đổi mức giá và không trả link vượt ngân sách", () => {
  const start = consult(
    "Tôi cần tai nghe dưới 450k để học online",
    products,
    resume(products),
  );
  expect(start.matches).toEqual([]);
  expect(start.next.focus).toEqual(first);
  expect(start.next.need).toBe("học online");
  expect(consult("Gửi link", products, start.next).matches).toEqual([]);
  const raised = consult("Tối đa 450k", products, start.next);
  expect(raised.matches).toEqual([first]);
  expect(raised.next.need).toBe("học online");
  expect(consult("Gửi link", products, raised.next).matches).toEqual([first]);
  expect(consult("SP999", products, raised.next).matches).toEqual([]);
});

test("Tách nhu cầu khỏi từ khóa, giữ tên quạt để bàn", () => {
  const ask = (q: string) => consult(q, products, resume(products));
  expect(ask("tai nghe de hoc online duoi 500k").next).toMatchObject({
    need: "hoc online",
    focus: first,
    budget: summary.budget,
  });
  expect(ask("Quạt để bàn").next.need).toBe("");
  expect(ask("SP001 để liên hệ 0912345678").next.need).toBe("");
  expect(ask("tai nghe để đọc sách").matches).toEqual([first]);
});

test("Hồ sơ cũ chỉ có mã vẫn mở được, tên đổi phải đối chiếu lại", () => {
  const [c] = saveConsultation([], "", summary);
  expect(resume(products, { ...c, interest: "sp001" }).focus).toEqual(first);
  expect(
    resume([{ ...first, name: "Mặt hàng khác" }], c).focus,
  ).toBeUndefined();
  expect(resume([], c).focus).toBeUndefined();
});

test("Không lẫn mặt hàng mẫu với tư vấn theo bài thật", () => {
  const real = { ...first, origin: "Tự nhập" as const, code: "TH01" };
  const pool = [...products, real];
  const state = resume(pool, undefined, real);
  expect(consult("SP001", pool, state, real).matches).toEqual([]);
  expect(consult("Gửi link", pool, state, real).matches).toEqual([real]);
});

test("Giữ thông tin cũ và chỉ thêm tóm tắt vào đúng hồ sơ", () => {
  const [c] = saveConsultation([], "", summary);
  const prior = { ...c, contact: "Liên hệ cũ", phase: "Đã mua" as const };
  const [updated, other] = saveConsultation(
    [prior, { ...c, id: "other" }],
    c.id,
    { ...summary, name: "Đổi", note: "Hẹn lại", follow: "", budget: undefined },
  );
  expect(updated).toMatchObject({
    ...prior,
    notes: expect.any(Array),
    budget: undefined,
    follow: "",
  });
  expect(updated.notes).toHaveLength(2);
  expect(updated.notes[0].body).toContain("Tư vấn mô phỏng");
  expect(updated.notes[1]).toEqual(c.notes[0]);
  expect(other.id).toBe("other");
});

test("Không tự khôi phục khách đã xóa hay ngừng chăm sóc", () => {
  const [c] = saveConsultation([], "", summary);
  expect(() => saveConsultation([], c.id, summary)).toThrow(/không còn/);
  expect(() =>
    saveConsultation([{ ...c, phase: "Ngừng chăm sóc" }], c.id, summary),
  ).toThrow(/ngừng chăm sóc/);
});

test("Sao lưu phiên bản 1 đọc được hồ sơ có hoặc không có ngân sách", () => {
  const [c] = saveConsultation([], "", summary);
  const restore = (budget?: unknown) =>
    schema.parse(
      JSON.parse(JSON.stringify({ ...seed(), customers: [{ ...c, budget }] })),
    );
  expect(restore().customers[0].budget).toBeUndefined();
  expect(restore(c.budget).customers[0]).toEqual(c);
  expect(() => restore({ limit: -1, strict: true })).toThrow();
});
