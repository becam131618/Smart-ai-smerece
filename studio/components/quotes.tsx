import Link from "next/link";
import { reviewQuote } from "@/lib/actions";
import type { Task } from "@/lib/db";
import { matchedOffer } from "@/lib/product-analysis";
import { projection, quoteRows } from "@/lib/quotes";
import { QuoteForm } from "./quote-form";

const labels = { pending: "Chờ duyệt", approved: "Đã duyệt dự kiến", returned: "Trả lại" };
const money = (n: bigint | string) => BigInt(n).toLocaleString("vi-VN") + " đ";

export function Quotes({ t, edit, director = false }: { t: Task; edit: boolean; director?: boolean }) {
  const rows = quoteRows(t).filter(row => director || row.lead === -1);
  const { source, customers } = t.dossier;
  const active = edit && !t.paused && t.stage === 3;
  const canSubmit = !director && active && source && customers && customers.status !== "Ngừng liên hệ";
  if (!rows.length && !canSubmit) return null;
  const pending = rows.some(row => row.quote.status === "pending");
  const { plan } = matchedOffer(t);
  const last = t.quotes.at(-1);
  return (
    <section className="recommendation stack" id="quotes" aria-label="Đơn dự kiến">
      <h3>Đơn dự kiến</h3>
      <small>Mô phỏng nội bộ. Không đặt hàng, gửi tin hoặc ghi nhận doanh thu thật.</small>
      {canSubmit && !pending && <QuoteForm key={t.id + ":" + t.version} id={t.id} version={t.version}
        initial={last?.status === "returned" ? last.inputs : {
          affiliate: plan?.affiliate ?? false, orders: "1", price: source.price,
          cost: plan?.cost ?? "", rate: plan?.rate ?? "", other: plan?.other ?? "0", ads: "0",
        }} />}
      {pending && (director ? <p>Duyệt hoặc trả lại các đơn đang chờ trước khi hoàn thành nhiệm vụ.</p>
        : <Link href={"?m=director&id=" + t.id + "#quotes"}>Xem đề xuất tại Giám đốc</Link>)}
      {rows.map(({ quote, lead, canApprove }) => {
        const p = quote.inputs;
        const result = projection(p);
        if (!result) return null;
        return <div className="entry stack" key={quote.at + ":" + lead}>
          <strong>{quote.alias} · {labels[quote.status]}</strong>
          <small>{new Date(quote.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} · Giờ Việt Nam</small>
          <p>{quote.product} · {p.orders} × {money(p.price)} = {money(result.gross)}</p>
          <p>{p.affiliate ? "Hoa hồng" : "Phí bán hàng"} {p.rate}% · Giá vốn mỗi sản phẩm {money(p.cost)} · Chi phí khác mỗi sản phẩm {money(p.other)} · Quảng cáo cả đơn {money(p.ads)}</p>
          <p>Doanh thu dự kiến {money(result.revenue)} · Chi phí {money(result.costs)}</p>
          <strong>{result.profit < 0n ? "Cảnh báo lỗ" : "Lợi nhuận dự kiến"} {money(result.profit)}</strong>
          {quote.reason && <p>Ý kiến Giám đốc · {quote.reason}</p>}
          {director && active && quote.status === "pending" && <form className="stack" action={reviewQuote}>
            <input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="version" value={t.version} />
            <input type="hidden" name="lead" value={lead} />
            <label>Nhận xét đơn dự kiến<textarea name="reason" required maxLength={500} /></label>
            {!canApprove && <small>Bí danh đã đổi hoặc khách ngừng liên hệ. Trả lại để kiểm tra.</small>}
            <div className="row flex-wrap">
              <button name="decision" value="returned" className="outlineBtn">Trả lại đơn</button>
              {canApprove && <button name="decision" value="approved" className="primary">Duyệt đơn dự kiến</button>}
            </div>
          </form>}
        </div>;
      })}
    </section>
  );
}
