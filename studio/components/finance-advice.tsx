"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { compareCosts, costSpike, financeAdvice } from "@/lib/finance-advice";
import type { Movement, financialReport } from "@/lib/financial-report";

const money = (amount: bigint) => amount.toLocaleString("vi-VN") + " đ";

export function FinanceAdvice({ entries, titles, data, start, end, opening }: {
  entries: Movement[]; titles: Record<string, string>; data: ReturnType<typeof financialReport>;
  start: string; end: string; opening: bigint | null;
}) {
  const [limit, setLimit] = useState(30);
  const comparison = useMemo(() => compareCosts(entries, start, end), [entries, start, end]);
  const advice = financeAdvice(data, end, opening);
  const spike = costSpike(data.costs, comparison.before, limit);
  const flagged = comparison.increases.filter(row => !row.before || costSpike(row.current, row.before, limit));
  return (
    <section className="recommendation stack" aria-label="Trợ lý tài chính">
      <h4>Trợ lý tài chính</h4>
      <small>Phân tích theo quy tắc từ sổ đã nhập. Kiểm tra chứng từ trước khi quyết định.</small>
      {advice.risk === "loss" && <strong>Lỗ trong kỳ {money(-data.profit)}. Đối chiếu doanh thu còn thiếu và rà soát các khoản chi lớn.</strong>}
      {advice.risk === "thin" && <strong>Biên lợi nhuận không quá 10%. Nếu doanh thu giảm 10% và chi phí giữ nguyên, kết quả sẽ hòa vốn hoặc lỗ.</strong>}
      {!data.count && <p>Chưa có giao dịch trong kỳ để đánh giá lợi nhuận.</p>}
      <label>Ngưỡng tăng chi phí
        <select value={limit} onChange={event => setLimit(Number(event.target.value))}>
          {[10, 20, 30, 50, 100].map(value => <option value={value} key={value}>{value}%</option>)}
        </select>
      </label>
      <small>So với {comparison.from} – {comparison.to}, cùng số ngày liền trước. Không tính lại tiền trả nợ.</small>
      <p>Chi phí kỳ đối chiếu {money(comparison.before)} · Kỳ chọn {money(data.costs)}</p>
      {spike && <strong>Chi phí tăng ít nhất {limit}% · Tăng {money(data.costs - comparison.before)}. Kiểm tra khoản bất thường hoặc ghi trùng.</strong>}
      {!comparison.before && data.costs > 0n && <p>Chi phí mới. Chưa có mức chi kỳ trước để tính tỷ lệ tăng.</p>}
      {!!flagged.length && <details>
        <summary>Nhiệm vụ tăng chi đến ngưỡng hoặc có chi phí mới ({flagged.length})</summary>
        {flagged.map(row => <Link className="entry stack" key={row.task} href={"?m=finance&id=" + row.task + "#ledger"}>
          <b>{titles[row.task]}</b>
          <span>{row.before ? "Tăng " : "Chi phí mới "}{money(row.change)} · Tổng {money(row.current)}</span>
        </Link>)}
      </details>}
      <strong>Chuẩn bị dòng tiền đến {advice.horizon}</strong>
      <small>Gồm dư nợ quá hạn và đến hạn trong 7 ngày sau ngày chốt. Giả định chưa thu thêm tiền và không phát sinh khoản mới.</small>
      <p>Cần trả {money(advice.due)} · Có thể thu {money(advice.collect)}</p>
      {advice.collect > 0n && <p>Đối chiếu khoản phải thu, ưu tiên các khoản quá hạn và xác nhận ngày nhận tiền.</p>}
      {advice.gap === null ? <p>Nhập số dư đầu kỳ ở trên để kiểm tra khả năng thanh toán.</p> :
        advice.gap > 0n ? <strong>Cần bổ sung {money(advice.gap)} đến cuối khoảng kiểm tra. Thiếu tiền từ {advice.firstGap || end}. Xem xét hoãn chi chưa cần thiết hoặc thương lượng lại hạn trả.</strong>
          : <p>Số dư mô phỏng cuối kỳ đủ trả các khoản đã biết trong khoảng kiểm tra.</p>}
    </section>
  );
}
