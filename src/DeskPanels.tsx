import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Portrait } from "./Overview";
import { Photo } from "./Photo";
import { money } from "./services";
import { roles } from "./model";
import type { agenda, Opportunity } from "./morning";

export function StaffPanel({
  staff,
  review,
  ready,
  open,
}: {
  review: (id: string) => void;
  ready: string[];
  staff: ReturnType<typeof agenda>["staff"];
  open: (id: string) => void;
}) {
  return (
    <div className="desk-staff">
      <small>Nhân viên có kết quả cần xem hoặc quy trình cần xử lý.</small>
      {!staff.length && <p className="py-3">Chưa có kết quả cần bạn xử lý.</p>}
      {staff.map(({ name, i, rows }) => (
        <div key={i} className="mt-3">
          <div className="flex items-center gap-2">
            <div className="size-10 shrink-0">
              <Portrait i={i} />
            </div>
            <div className="min-w-0 break-words">
              <b>
                {name} · {rows.length} việc
              </b>
              <small>{roles[i]}</small>
            </div>
          </div>
          {rows.map((row) => (
            <div key={row.id}>
              <button className="desk-task" onClick={() => open(row.id)}>
                <span className="grow min-w-0 break-words">
                  <b>{row.label}</b>
                  <small>{row.detail}</small>
                </span>
                <ChevronRight />
              </button>
              {ready.includes(row.id) && (
                <button
                  className="accent w-full"
                  onClick={() => review(row.id)}
                >
                  Xem và duyệt tại đây
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
export function GrowthPanel({
  ranked,
  open,
}: {
  ranked: Opportunity[];
  open: (r: Opportunity) => void;
}) {
  const [limit, more] = useState(4);
  return (
    <div>
      <small>
        So sánh số bán hai tuần gần đây hoặc tốc độ bán qua ba lần quét. Số liệu
        từ nguồn có thể cập nhật trễ.
      </small>
      {!ranked.length && (
        <p className="py-3">
          Chưa đủ tín hiệu tăng. Thử cập nhật danh mục có số bán hai tuần.
        </p>
      )}
      {ranked.slice(0, limit).map((row) => (
        <button key={row.p.url} className="desk-pick" onClick={() => open(row)}>
          <Photo p={row.p} compact />
          <span className="grow min-w-0 break-words">
            <small className="accent">
              {row.stock ? "Trong kho · Mở phân công" : "Ngoài kho · Xem nguồn"}
            </small>
            <b>
              {row.p.name} · {money(row.p)}
            </b>
            <small>{row.reason}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {ranked.length > limit && (
        <button className="accent w-full" onClick={() => more(limit + 4)}>
          Xem tiếp ({ranked.length - limit})
        </button>
      )}
      <a href="#nguon-san" className="min-h-11 items-center">
        Kiểm tra nguồn hàng →
      </a>
    </div>
  );
}
