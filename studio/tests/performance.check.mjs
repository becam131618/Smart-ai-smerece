import test from "node:test";
import assert from "node:assert/strict";
import { parseMetrics, channelReports } from "../lib/performance.ts";

const values = { views: "20", clicks: "7", orders: "2", ads: "100", other: "200", revenue: "600", adRevenue: "400" };
const post = (metrics, channel = "TikTok") => ({
  metrics, campaign: { channel }, status: "approved", publication: { status: "done" },
});

test("Chặn thiếu số liệu, số âm, số lẻ và doanh thu quảng cáo vượt tổng", () => {
  for (const ads of [undefined, "-1", "1.2", "1e3", "", "1000000000000"])
    assert.equal(parseMetrics({ ...values, ads }), null);
  assert.equal(parseMetrics({ ...values, adRevenue: "601" }), null);
});

test("Cộng theo kênh trước khi tính tỷ lệ và bỏ qua bài chưa đăng", () => {
  const [a, b] = channelReports([post(values), post(), post({ ...values, ads: "300" }),
    post(values, "Zalo"), { ...post(values), publication: { status: "scheduled" } }]);
  assert.deepEqual([a.count, a.reported, a.profit, a.roi, a.roas], [3, 2, 400n, "50,00%", "2,00×"]);
  assert.equal(b.totals.orders, 2n);
});

test("Phân biệt lỗ, không có chi phí và mẫu số bằng 0", () => {
  const [a, b] = channelReports([post({ ...values, revenue: "0", adRevenue: "0" }),
    post({ ...values, ads: "0", other: "0", adRevenue: "0" }, "Zalo")]);
  assert.deepEqual([a.roi, a.roas, b.roi, b.roas], ["−100,00%", "0,00×", "—", "—"]);
});
