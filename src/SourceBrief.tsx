import { useEffect, useState } from "react";
import { loadFeeds, type Feed } from "./marketFeeds";
import { sourceBrief, sourceAssignment, taskTitle } from "./sourceBrief";
import { vietnamDay } from "./marketEvidence";
import type { Watch } from "./watch";
import type { Props } from "./model";

export function SourceBrief({
  data,
  save,
  watch,
  now,
  go,
}: Props & {
  watch?: Watch;
  now: number;
  go: (page: number, id?: string) => void;
}) {
  const [feeds, set] = useState<Feed[]>();
  const [loadedAt, stamp] = useState(0);
  const [failed, fail] = useState(false);
  const day = vietnamDay(now);
  useEffect(() => {
    let alive = true;
    loadFeeds()
      .then((list) => {
        if (alive) {
          stamp(Date.now());
          set(list);
          fail(false);
        }
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [day]);
  if (failed)
    return (
      <small>
        Không đọc được danh mục trên thiết bị.{" "}
        <a href="#nguon-san">Kiểm tra nguồn</a>
      </small>
    );
  if (!feeds?.length) return null;
  const rows = sourceBrief(
    feeds,
    watch,
    data.products,
    Math.max(loadedAt, now),
  );
  const pending = rows.filter((r) => r.priority < 6).length;
  return (
    <details className="source-brief my-3 rounded-xl border border-[var(--line)] p-3">
      <summary>
        Giám đốc AI ·{" "}
        {pending
          ? pending + " nguồn cần xem"
          : "Đã xem " + rows.length + " nguồn"}
        <small>
          {rows[0].market} · {rows[0].title}
        </small>
      </summary>
      <small>
        Gợi ý theo quy tắc trên thiết bị. Khi giao đánh giá sản phẩm, nhân viên
        sẽ lập báo cáo để bạn duyệt.
      </small>
      {rows.map((row) => {
        const existing = data.tasks.find(
          (t) => t.title === taskTitle(row) && t.stage !== "Hoàn thành",
        );
        return (
          <div
            key={row.market}
            className="grid gap-2 border-t border-[var(--line)] mt-3 pt-3"
          >
            <b>{taskTitle(row)}</b>
            <small>{row.detail}</small>
            <button
              className="accent min-h-11"
              onClick={() => go(2, "source:" + row.market)}
            >
              Mở nguồn {row.market} →
            </button>
            {existing ? (
              <button
                className="accent min-h-11"
                onClick={() => go(1, existing.id)}
              >
                Xem nhiệm vụ {row.market}
              </button>
            ) : (
              row.priority < 6 &&
              (data.agents[0].active && data.agents[1].active ? (
                <button
                  className="primary min-h-11"
                  onClick={() => {
                    const patch = sourceAssignment(data, row, Date.now());
                    if (patch) save(patch);
                  }}
                >
                  Giao {data.agents[1].name} nghiên cứu · {row.market}
                </button>
              ) : (
                <small>Giám đốc hoặc nhân viên nghiên cứu đang tạm dừng.</small>
              ))
            )}
          </div>
        );
      })}
    </details>
  );
}
