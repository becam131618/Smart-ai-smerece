import test from "node:test";
import assert from "node:assert/strict";
import { budgetAdvice } from "../lib/budget-advice.ts";

const campaign = { channel: "TikTok", name: "A" };
const strategy = { channel: "TikTok", ads: "10000" };
const metrics = { views: "100", clicks: "10", orders: "1", ads: "5000",
  other: "7000", revenue: "11000", adRevenue: "9000" };
const item = { status: "approved", publication: { status: "done" }, campaign, metrics };
const review = (library, plan = strategy) => budgetAdvice({ library, dossier: { campaign, strategy: plan } });

test("Lỗ chỉ đề xuất phần đã chi, tách chiến dịch cũ và bài chưa đăng", () => {
  const result = review([item, { ...item, campaign: { ...campaign, name: "B" } },
    { ...item, publication: { status: "scheduled" } }]);
  assert.equal(result.proposed, "5000");
  assert.match(result.notes[0], /Lỗ/);
  assert.equal(strategy.ads, "10000");
});

test("Thiếu dữ liệu, sai kênh, hết hoặc vượt ngân sách không tự đề xuất", () => {
  assert.equal(review([]), null);
  assert.equal(review([item, { ...item, metrics: undefined }]).proposed, null);
  for (const plan of [{ ...strategy, channel: "Zalo" }, { ...strategy, ads: "" },
    { ...strategy, ads: "5000" }, { ...strategy, ads: "4000" }])
    assert.equal(review([item], plan).proposed, null);
});

test("Cảnh báo khi chi quảng cáo bằng doanh thu quy cho quảng cáo dù tổng có lãi", () => {
  const profitable = { ...metrics, revenue: "20000" };
  assert.equal(review([{ ...item, metrics: profitable }]).proposed, null);
  const high = review([{ ...item, metrics: { ...profitable, adRevenue: "5000" } }]);
  assert.match(high.notes[0], /Chi quảng cáo cao/);
  assert.equal(high.proposed, "5000");
  assert.equal(review([{ ...item, metrics: { ...profitable, orders: "0" } }]).proposed, "5000");
});
