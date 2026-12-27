import Link from "next/link";
import { comparisonRows, directorReport } from "@/lib/comparison";
import type { Task } from "@/lib/db";
import { nominate } from "@/lib/hunt";
import { money, safeLink } from "@/lib/rooms";

export function DirectorReport({ t, edit }: { t: Task; edit: boolean }) {
  const report = t.discovery;
  if (!report?.items.length || t.stage > 1) return null;
  const pending = t.stage === 1;
  const canSubmit = edit && !pending && !t.paused;
  const rows = comparisonRows(report, t.history, t.plans);
  const { product, warnings, eligible, missing } = directorReport(
    rows, pending ? t.dossier.source?.code ?? "" : undefined,
  );
  if (pending && !product) return null;
  const link = safeLink(report.items.find(item => item.code === product?.code)?.link);
  const time = (date: string) => new Date(date).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
  return (
    <section id="recommendation" className="stack recommendation">
      <div>
        <small>{report.market} · Báo cáo ngày {time(report.at)}</small>
        <h3>{pending ? "Sản phẩm đang chờ duyệt" : "Báo cáo đề xuất sản phẩm"}</h3>
      </div>
      {product ? (
        <>
          <div>
            <strong>{product.name}</strong>
            <p>{product.supplier} · {product.code}</p>
            {link && <a href={link} target="_blank" rel="noreferrer">Mở trang sản phẩm ↗</a>}
          </div>
          <div className="reportMetrics">
            <div>
              <small>Điểm cơ hội</small>
              <strong>{product.opportunity.score === null ? "Chưa đủ dữ liệu" : product.opportunity.score + "/100"}</strong>
            </div>
            <div>
              <small>Lợi nhuận dự kiến</small>
              <strong>{product.profit === null ? "Chưa tính" : product.profit.toLocaleString("vi-VN") + " ₫"}</strong>
            </div>
          </div>
          {product.profit !== null && (
            <p>{product.affiliate ? "Tiếp thị liên kết" : "Tự bán"} · {product.orders} đơn
              {" · "}Giá tính {money(Number(product.plannedPrice))}</p>
          )}
          <p>Giá nguồn {money(product.price)} · {product.stock}
            {product.checkedAt && product.stock === "Còn hàng" && " · " + time(product.checkedAt)}</p>
          {!pending && (
            <p>Ưu tiên theo điểm cao nhất trong {eligible}/{rows.length} sản phẩm có lãi,
              điểm dương và chưa bị chặn. Khi bằng điểm, giữ thứ tự tìm kiếm.
              {missing > 0 && " Còn " + missing + " sản phẩm chưa có phương án."}</p>
          )}
          <details>
            <summary>Cơ sở đánh giá</summary>
            {product.opportunity.reasons.map(reason => <p key={reason}>{reason}</p>)}
          </details>
        </>
      ) : <p>Chưa có sản phẩm đủ điều kiện đề xuất. Hãy kiểm tra nguồn và lưu phương án có lãi.</p>}
      <div>
        <b>Cần kiểm tra</b>
        {warnings.map(warning => <p key={warning}>{warning}</p>)}
        <p>Đối chiếu giá, phí và quyền tiếp thị trước khi duyệt. Điểm được tính theo quy tắc từ dữ liệu đã lưu.</p>
      </div>
      {canSubmit && product && (
        <form action={nominate} className="stack">
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="version" value={t.version} />
          {t.dossier.source && <small>Thao tác này sẽ thay sản phẩm nháp hiện tại.</small>}
          <button className="primary" name="code" value={product.code}>Trình quản lý duyệt</button>
        </form>
      )}
      {canSubmit && <Link href={"?m=source&id=" + t.id + (product ? "#offer-" + product.code : "#results")}>
        Xem lại tại Nguồn →
      </Link>}
    </section>
  );
}
