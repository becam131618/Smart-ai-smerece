import test from "node:test";
import assert from "node:assert/strict";
import { marketingReview } from "../lib/marketing-review.ts";

const campaign = { channel: "TikTok", name: "A" };
const strategy = { channel: "TikTok", ads: "100" };
const metrics = { views: "100", clicks: "10", orders: "2", ads: "80", other: "20",
  revenue: "200", adRevenue: "160" };
const item = { date: "2027-01-01", campaign, status: "approved", publication: { status: "done" }, metrics };
const review = (library, plan = strategy) => marketingReview({ library, dossier: { campaign, strategy: plan } });

test("Chỉ đề xuất tiếp tục khi có lãi, đủ số liệu và trong ngân sách", () => {
  assert.equal(review([item]).decision, "Tiếp tục");
  assert.equal(review([item], { ...strategy, ads: "50" }).decision, "Điều chỉnh");
  assert.equal(review([item], { ...strategy, channel: "Zalo" }).decision, "Điều chỉnh");
  assert.equal(review([{ ...item, metrics: { ...metrics, adRevenue: "70" } }]).decision, "Điều chỉnh");
});

test("Thiếu dữ liệu không kết luận dừng chi", () => {
  const loss = { ...item, metrics: { ...metrics, other: "200" } };
  assert.equal(review([loss]).decision, "Tạm dừng chi quảng cáo");
  assert.equal(review([loss, { ...item, metrics: undefined }]).decision, "Điều chỉnh");
  assert.equal(review([]).report, undefined);
  assert.equal(marketingReview({ library: [], dossier: {} }), null);
});

test("Tách chiến dịch cũ và chỉ xét bản chờ duyệt mới nhất mỗi ngày", () => {
  const pending = { ...item, publication: undefined, status: "pending" };
  const old = { ...item, campaign: { ...campaign, name: "B" } };
  assert.equal(review([pending, item, old]).report.count, 1);
  assert.equal(review([pending, item, old]).decision, "Tiếp tục");
  assert.equal(review([item, pending]).decision, "Điều chỉnh");
  assert.equal(review([item, { ...old, publication: { status: "scheduled" } }]).decision, "Điều chỉnh");
});
