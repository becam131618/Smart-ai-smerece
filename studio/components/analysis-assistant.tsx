"use client";

import { useState } from "react";
import type { Facts, Insight } from "@/lib/product-analysis";
import { analyzeProduct } from "@/lib/hunt";

const dong = (value: string) => BigInt(value).toLocaleString("vi-VN") + " ₫";

export function AnalysisAssistant({ id, version, facts, enabled }: {
  id: string; version: number; facts: Facts; enabled: boolean;
}) {
  const [insight, setInsight] = useState<Insight | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const plan = facts.scenario;
  async function analyze() {
    setBusy(true);
    setInsight(null);
    setMessage("");
    const result = await analyzeProduct(id, version).catch(() => null);
    setBusy(false);
    setInsight(result);
    if (!result) setMessage("Chưa có kết quả AI hợp lệ. Kiểm tra Ollama và phiên bản nhiệm vụ. Bạn vẫn có thể tự đánh giá.");
  }
  return (
    <section className="recommendation stack" aria-label="Hỗ trợ phân tích sản phẩm">
      <div>
        <small>Dữ liệu đã lưu · {facts.market ?? "Chưa đối chiếu với báo cáo tìm kiếm"}</small>
        <h3>Phân tích trước khi duyệt</h3>
        <p>{facts.sold == null ? "Chưa rõ lượt bán" : facts.sold.toLocaleString("vi-VN") + " đã bán"}
          {" · "}{facts.rating == null ? "Chưa có đánh giá" : facts.rating + "/5 sao"}</p>
        <p>{facts.stock} {facts.checkedAt && facts.stock === "Còn hàng" &&
          " · " + new Date(facts.checkedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>
      </div>
      {plan ? (
        <div>
          <b>{plan.mode} · Giá tính {dong(plan.priceVND)}</b>
          <div className="reportMetrics">
            <div><small>Dự kiến · {plan.orders} đơn</small><strong>{dong(plan.profitVND)}</strong></div>
            <div><small>Giảm 20% · {plan.reducedOrders} đơn</small><strong>{dong(plan.reducedProfitVND)}</strong></div>
          </div>
          <small>Lãi mô phỏng theo phương án đã lưu. Giữ nguyên tổng quảng cáo và làm tròn số đơn xuống.</small>
        </div>
      ) : <p>Chưa có phương án lợi nhuận khớp với sản phẩm.</p>}
      <div>
        <b>Việc cần kiểm tra theo quy tắc</b>
        <ul className="list-disc pl-5">{facts.checks.map(check => <li key={check}>{check}</li>)}</ul>
      </div>
      {enabled ? (
        <>
          <small>Ollama trên máy chủ sẽ nhận tên, nhà bán, giá, số liệu nguồn, kết quả mô phỏng và danh sách kiểm tra.</small>
          <button type="button" className="outlineBtn" disabled={busy} onClick={analyze}>
            {busy ? "Đang phân tích…" : "Phân tích bằng AI cục bộ"}
          </button>
        </>
      ) : <small>Chưa cấu hình AI cục bộ. Phần trên được tính theo quy tắc.</small>}
      {insight && (
        <div className="stack">
          <b>Nhận xét AI · Cần kiểm chứng</b>
          <p>Nhu cầu · {insight.demand}</p>
          <p>Nhà bán · {insight.supplier}</p>
          <p>Rủi ro · {insight.risk}</p>
          <p>Bước tiếp theo · {insight.next}</p>
        </div>
      )}
      <button type="button" className="outlineBtn" disabled={busy} onClick={e => {
        const risk = e.currentTarget.form?.elements.namedItem("risk");
        if (!(risk instanceof HTMLTextAreaElement)) return;
        if (risk.value.trim()) return setMessage("Đã giữ nguyên nội dung bạn nhập.");
        risk.value = [...facts.checks, ...(insight ? ["Gợi ý AI cần kiểm chứng", insight.risk, insight.next] : [])].join("\n");
        setMessage("Đã điền điểm cần kiểm tra. Hãy xem lại và lưu hồ sơ.");
      }}>Điền điểm cần kiểm tra vào ô trống</button>
      {message && <small role="status">{message}</small>}
    </section>
  );
}
