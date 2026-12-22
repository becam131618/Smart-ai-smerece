import { ScheduleBatchPanel } from "./ScheduleBatchPanel";
import type { Props } from "./model";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { BusinessAlert } from "./businessAlerts";

export function BusinessAlerts({
  data,
  save,
  now,
  rows,
  go,
  active,
}: Props & {
  now: number;
  rows: BusinessAlert[];
  go: (page: number, id?: string, code?: string) => void;
  active: boolean;
}) {
  const [busy, run] = useState(false);
  const [filter, choose] = useState("Tất cả");
  const [more, expand] = useState(false);
  const groups = ["Tất cả", "Nguồn hàng", "Lịch đăng", "Công việc", "Đối soát"];
  const filtered = rows.filter(
    (r) => filter === "Tất cả" || r.group === filter,
  );
  return (
    <div className="desk-alerts" role="region" aria-label="Cảnh báo kinh doanh">
      <h3 className="font-semibold">Cảnh báo kinh doanh</h3>
      <small>
        Lịch trong 24 giờ tới, lịch quá hạn và các việc còn cần xử lý. Dựa trên
        dữ liệu đã lưu trên thiết bị.
      </small>
      <div className="flex flex-wrap gap-1 my-2">
        {groups.map((g) => (
          <button
            key={g}
            className={
              (filter === g ? "primary" : "accent") + " min-h-11 px-2 text-sm"
            }
            aria-pressed={filter === g}
            onClick={() => {
              choose(g);
              expand(false);
            }}
          >
            {g} (
            {g === "Tất cả"
              ? rows.length
              : rows.filter((r) => r.group === g).length}
            )
          </button>
        ))}
      </div>
      <div hidden={filter !== "Tất cả" && filter !== "Nguồn hàng"}>
        <ScheduleBatchPanel
          retry
          data={data}
          save={save}
          busy={busy}
          run={run}
          now={now}
          select={(code) => {
            const post = data.posts.find(
              (p) => p.source.code === code && p.completed === undefined,
            );
            if (post) go(6, post.id, code);
          }}
        />
      </div>
      {!filtered.length && (
        <p className="py-2">Chưa có cảnh báo trong mục này.</p>
      )}
      {!active && <small>Nhân viên phân tích đang tạm dừng gợi ý.</small>}
      {filtered.slice(0, more ? undefined : 5).map((w) => (
        <button
          key={w.group + "-" + w.page + "-" + w.target}
          className="desk-task"
          onClick={() => go(w.page, w.target, w.code)}
        >
          <span className="grow min-w-0 break-words">
            <small>
              {w.group}
              {w.code && " · " + w.code}
            </small>
            <b>{w.label}</b>
            <small>{w.detail}</small>
          </span>
          <ChevronRight className="shrink-0" />
        </button>
      ))}
      {filtered.length > 5 && (
        <button className="accent min-h-11" onClick={() => expand(!more)}>
          {more ? "Thu gọn" : "Xem thêm " + (filtered.length - 5) + " cảnh báo"}
        </button>
      )}
      <button className="accent w-full min-h-11" onClick={() => go(10)}>
        Xem toàn bộ báo cáo →
      </button>
    </div>
  );
}
