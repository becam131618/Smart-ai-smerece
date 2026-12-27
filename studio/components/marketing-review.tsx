import Link from "next/link";
import type { Task } from "@/lib/db";
import { marketingReview } from "@/lib/marketing-review";

const money = (n: bigint) => n.toLocaleString("vi-VN") + " đ";

export function MarketingReview({ t }: { t: Task }) {
  if (t.stage < 2) return null;
  const review = marketingReview(t);
  if (!review && t.stage > 2) return null;
  const report = review?.report;
  const totals = report?.reported ? report.totals : null;
  return (
    <section className="recommendation stack" aria-label="Tổng kết marketing">
      <h3>Tổng kết marketing</h3>
      {review ? <>
        <strong>{review.campaign.name} · {review.campaign.channel}</strong>
        <small>{review.campaign.start} – {review.campaign.end} · Chỉ tính chiến dịch hiện tại</small>
        <p>Mục tiêu · {review.campaign.goal || t.dossier.strategy?.goal || "Chưa nhập"}</p>
        <p>Đã đăng {report?.count ?? 0} bài · Có số liệu {report?.reported ?? 0} bài · Chờ đăng {review.scheduled} bài</p>
        <div className="reportMetrics">
          <div>Ngân sách<strong>{review.budget === null ? "—" : money(review.budget)}</strong></div>
          {report && totals && <>
            <div>Chi quảng cáo<strong>{money(totals.ads)}</strong></div>
            <div>Giá vốn và phí khác<strong>{money(totals.other)}</strong></div>
            <div>Lượt xem<strong>{totals.views.toLocaleString("vi-VN")}</strong></div>
            <div>Lượt nhấp<strong>{totals.clicks.toLocaleString("vi-VN")}</strong></div>
            <div>Đơn thành công<strong>{totals.orders.toLocaleString("vi-VN")}</strong></div>
            <div>Doanh thu<strong>{money(totals.revenue)}</strong></div>
            <div>Lợi nhuận<strong>{money(report.profit)}</strong></div>
            <div>ROI<strong>{report.roi}</strong></div>
            <div>ROAS<strong>{report.roas}</strong></div>
          </>}
        </div>
        <strong>Đề xuất · {review.decision}</strong>
        {review.notes.map(note => <p key={note}>{note}</p>)}
        <small>Gợi ý theo quy tắc từ số liệu nhập tay. Không tự thay đổi ngân sách hay trạng thái nhiệm vụ.</small>
      </> : <p>Chưa có chiến dịch để đánh giá.</p>}
      {t.stage === 2 && <>
        <p>Sau khi chuyển sang bán hàng, bạn sẽ không thể sửa lịch và số liệu marketing của nhiệm vụ này.</p>
        <div className="row flex-wrap">
          <Link href={"?m=campaign&id=" + t.id}>Xem chiến dịch</Link>
          <Link href={"?m=calendar&id=" + t.id + "#production"}>Kiểm tra lịch và số liệu</Link>
          <Link href={"?m=strategy&id=" + t.id}>Kiểm tra ngân sách</Link>
        </div>
      </>}
    </section>
  );
}
