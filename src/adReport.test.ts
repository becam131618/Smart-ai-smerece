import { expect, test } from "vitest";
import { adReport, needsConfirmation } from "./adReport";
import { mergeAds, readAds } from "./adLedger";
import { seed } from "./seed";
const data = seed();
const line = "FB;2025-04-15;AD1;Tên;12000;15";
const csv =
  "Campaign ID;Day;Transaction ID;Campaign name;Amount spent (VND);Clicks\n" +
  line;
const generic = csv.replace("Amount spent (VND)", "Chi phí");
test("Tự nhận cột khác thứ tự, giữ mã và kiểm tra lại khi ghi", () => {
  const report = adReport(csv);
  expect(report.indices).toEqual([2, 1, 0, 3, 4, -1]);
  expect(needsConfirmation(report, report.indices)).toBe(false);
  const rows = readAds(csv, data);
  expect(rows[0].entry).toMatchObject({
    amount: 12000,
    date: "2025-04-15",
    campaignCode: "FB",
    label: "Tên",
  });
  expect(mergeAds(csv, data, rows)).toHaveLength(1);
  expect(
    readAds(csv, { ...data, expenses: mergeAds(csv, data, rows) })[0].issue,
  ).toContain("Đã có");
});
test("Không tự chọn cột mơ hồ hoặc bỏ qua bước xác nhận VND", () => {
  const text = generic.replace("Clicks", "Cost");
  const { indices } = adReport(text);
  expect(indices[4]).toBe(-1);
  expect(() => readAds(text, data)).toThrow(/Chọn đủ/);
  indices[4] = 4;
  expect(() =>
    readAds(text, data, undefined, { indices, confirmed: false }),
  ).toThrow(/Xác nhận/);
  const rows = readAds(text, data, undefined, { indices, confirmed: true });
  expect(rows[0].entry?.amount).toBe(12000);
  expect(() =>
    mergeAds(text, data, rows, {
      indices: [2, 1, 0, 3, 5, -1],
      confirmed: true,
    }),
  ).toThrow();
  indices[4] = 2;
  expect(() =>
    readAds(text, data, undefined, { indices, confirmed: true }),
  ).toThrow(/riêng/);
});
test("Kiểm tra mọi cột tiền tệ từng dòng kể cả khi chọn thủ công", () => {
  const text =
    csv.replace("Clicks", "Currency;Đơn vị tiền tệ").replace(";15", ";VND;₫") +
    "\n" +
    line.replace("AD1", "AD2").replace(";15", ";VND;USD") +
    "\n" +
    line.replace("AD1", "AD3").replace(";15", ";;VND");
  const rows = readAds(text, data, undefined, {
    indices: [2, 1, 0, 3, 4, -1],
    confirmed: true,
  });
  expect(rows[0].entry?.amount).toBe(12000);
  for (const row of rows.slice(1)) expect(row.issue).toContain("VND");
});
test("Chặn tiêu đề ngoại tệ, phần trăm, lượt nhấp và cột lặp", () => {
  for (const title of [
    "Amount spent (USD)",
    "Chi phí €",
    "Rate (%)",
    "Impressions",
    "Cost (JPY)",
  ]) {
    const text = csv.replace("Amount spent (VND)", title);
    expect(() =>
      readAds(text, data, undefined, {
        indices: [2, 1, 0, 3, 4, -1],
        confirmed: true,
      }),
    ).toThrow(/VND/);
  }
  expect(() => adReport(csv.replace("Clicks", "Campaign_ID"))).toThrow(/trùng/);
});
