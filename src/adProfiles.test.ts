import { expect, test } from "vitest";
import { adReport, needsConfirmation } from "./adReport";
import { readAds } from "./adLedger";
import { makeProfile, matchingProfiles } from "./adProfiles";
import { seed } from "./seed";
import { schema } from "./model";
const csv =
  "Transaction ID,Date,Campaign ID,Description,Cost,Amount\nTEST-001,2025-02-28,FB,Cửa hàng,25000,80000";
const report = adReport(csv);
const mapping = { indices: [0, 1, 2, 3, 4, -1], confirmed: true };
const saved = makeProfile("Nguồn A", report, mapping);
test("Mẫu trong sao lưu không lưu giao dịch hay xác nhận tiền tệ", () => {
  const data = schema.parse(
    JSON.parse(JSON.stringify({ ...seed(), adProfiles: [saved] })),
  );
  expect(data.adProfiles).toEqual([saved]);
  const raw = JSON.stringify(data.adProfiles);
  for (const value of ["TEST-001", "Cửa hàng", "25000", "confirmed"])
    expect(raw).not.toContain(value);
  expect(schema.parse({ ...data, adProfiles: undefined }).adProfiles).toEqual(
    [],
  );
});
test("Đổi vị trí vẫn chọn đúng số tiền và phải xác nhận lại VND", () => {
  const next = csv
    .split("\n")
    .map((line) => line.split(",").reverse().join(","))
    .join("\n");
  const r = adReport(next);
  const [{ indices }] = matchingProfiles([saved], r);
  expect(needsConfirmation(r, indices)).toBe(true);
  expect(() =>
    readAds(next, seed(), undefined, { indices, confirmed: false }),
  ).toThrow(/Xác nhận/);
  expect(
    readAds(next, seed(), undefined, { indices, confirmed: true })[0].entry
      ?.amount,
  ).toBe(25000);
});
test("Không tự nhận mẫu khi tiêu đề đổi hoặc thiếu cột", () => {
  for (const text of [
    csv.replace("Cost", "Cost (USD)"),
    csv.replace(",Amount", "").replace(",80000", ""),
    csv.replace("Amount", "Amount,Currency").replace("80000", "80000,USD"),
  ]) {
    expect(matchingProfiles([saved], adReport(text))).toEqual([]);
  }
});
test("Nhiều nguồn có cùng cấu trúc và cách ghép riêng", () => {
  const other = makeProfile("Nguồn B", report, {
    indices: [0, 1, 2, 3, 5, -1],
    confirmed: true,
  });
  expect(
    matchingProfiles([saved, other], report).map((p) => p.indices[4]),
  ).toEqual([4, 5]);
  expect(
    schema.safeParse({ ...seed(), adProfiles: [saved, saved] }).success,
  ).toBe(false);
  expect(() =>
    makeProfile("X", report, { indices: [0, 1, 2, 3, 3, -1], confirmed: true }),
  ).toThrow();
});
test("Mẫu không bỏ qua kiểm tra ngoại tệ khi nhập lại", () => {
  const text = csv.replace("Amount", "Currency").replace("80000", "USD");
  const r = adReport(text);
  const p = makeProfile("Nguồn", r, { indices: r.indices, confirmed: false });
  const [{ indices }] = matchingProfiles([p], r);
  expect(
    readAds(text, seed(), undefined, { indices, confirmed: false })[0].issue,
  ).toContain("VND");
});
