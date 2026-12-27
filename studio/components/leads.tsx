import Link from "next/link";
import { switchLead } from "@/lib/actions";
import type { Task } from "@/lib/db";
import { vietnamDay } from "@/lib/sales-board";
import { followUp } from "@/lib/sales";
import { money, safeLink } from "@/lib/rooms";

export function Leads({ t, enabled, room }: { t: Task; enabled: boolean; room: string }) {
  const { source, campaign, customers, sales } = t.dossier;
  const today = vietnamDay(new Date().getTime());
  const link = safeLink(source?.link);
  function change(index: number, label: string) {
    return enabled && <form action={switchLead}>
      <input type="hidden" name="id" value={t.id} />
      <input type="hidden" name="version" value={t.version} />
      <button className="outlineBtn" name="index" value={index}>{label}</button>
    </form>;
  }
  return (
    <section className="recommendation stack">
      {source && <>
        <strong>{source.name} · {money(Number(source.price))}</strong>
        <small>Giá tham khảo · {source.supplier}</small>
        {link && <a href={link} target="_blank" rel="noreferrer">Đối chiếu trang sản phẩm ↗</a>}
      </>}
      {campaign && <p>{campaign.channel} · {campaign.name} · {campaign.goal}</p>}
      <h3>{customers?.alias || "Khách chưa có bí danh"}</h3>
      {customers && <>
        <p>{customers.need}</p>
        <small>{customers.status || "Chưa phân loại"} · {customers.channel || "Chưa rõ kênh"} · {followUp(customers, today)}</small>
      </>}
      <Link href={"?m=" + (room === "sales" ? "customers" : "sales") + "&id=" + t.id}>
        {room === "sales" ? "Mở hồ sơ khách" : "Mở kịch bản tư vấn"}
      </Link>
      <small>Dùng bí danh. Lưu trước khi đổi khách. Hồ sơ đang mở dùng chung cho cả nhóm trong nhiệm vụ này.</small>
      {(customers || sales) && change(-1, "Thêm khách tiềm năng")}
      {t.other_leads.length > 0 && <details>
        <summary>Khách khác của sản phẩm ({t.other_leads.length})</summary>
        {t.other_leads.map(({ customers: c, sales: s }, index) => (
          <div className="entry stack" key={index}>
            <b>{c?.alias || "Chưa có bí danh"} · {c?.status || "Chưa phân loại"}</b>
            <p>{c?.need}</p><small>{followUp(c, today)}</small>
            {s && <details><summary>Xem kịch bản đã lưu</summary>
              <p>{s.question}</p><p>{s.answer}</p><p>{s.objection}</p><p>{s.reply}</p>
            </details>}
            {change(index, "Mở hồ sơ " + (c?.alias || String(index + 1)))}
          </div>
        ))}
      </details>}
    </section>
  );
}
