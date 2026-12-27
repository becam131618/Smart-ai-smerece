import type { Task } from "@/lib/db";
import { dayPlan } from "@/lib/day-plan";
import { vietnamDay } from "@/lib/sales-board";
import { PlanForm } from "./day-plan";

export function Daily({ tasks }: { tasks: Task[] }) {
  const day = vietnamDay(new Date().getTime());
  const plans = tasks.map(t => ({ t, items: dayPlan(t, day) })).filter(p => p.items.length)
    .sort((a,b) => Number(b.items[0].urgent) - Number(a.items[0].urgent));
  return <section aria-label="Kế hoạch hôm nay" className="panel stack">
    <details>
      <summary>Kế hoạch hôm nay · {plans.length} nhiệm vụ có đề xuất</summary>
      <div className="stack">
        <small>Gợi ý theo quy tắc từ phiếu còn thiếu và cảnh báo. Chọn phòng, chỉnh yêu cầu và duyệt từng nhiệm vụ. Hạn nộp {day.split("-").reverse().join("/")} theo giờ Việt Nam.</small>
        {!plans.length && <p>Không có phân công mới cần duyệt.</p>}
        {plans.map(({t,items}) => <PlanForm key={t.id + t.version + day} id={t.id}
          title={t.title} day={day} version={t.version} items={items} />)}
      </div>
    </details>
  </section>;
}
