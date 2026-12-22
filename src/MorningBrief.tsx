import { ChevronRight } from "lucide-react";
import { useState } from "react";
import type { BusinessAlert } from "./businessAlerts";
import type { Data } from "./model";
import type { agenda } from "./morning";
import { morningReport } from "./morningReport";
import { reviewInfo } from "./operations";
import type { Visit } from "./DraftActions";

export function MorningBrief({
  data,
  list,
  warnings,
  now,
  go,
  inspect,
}: {
  data: Data;
  list: ReturnType<typeof agenda>["list"];
  warnings: BusinessAlert[];
  now: number;
  go: Visit;
  inspect: (id: string) => void;
}) {
  const [all, expand] = useState(false);
  const { actions, urgent } = morningReport(data, list, warnings, now);
  return (
    <section className="desk-next" aria-label="Báo cáo đầu ngày">
      <b>Báo cáo đầu ngày</b>
      <small>
        {new Date(now).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })}{" "}
        · {data.agents.filter((a) => a.active).length}/7 nhân viên sẵn sàng
      </small>
      {actions.length ? (
        <>
          <p className="my-2">
            {actions.length} mục cần xem · {urgent} ưu tiên cao
          </p>
          <small>
            Chạm để xử lý theo thứ tự đề xuất. Ưu tiên hẹn khách, vấn đề nguồn
            hàng và thời hạn gần.
          </small>
          {actions.slice(0, all ? undefined : 3).map((row, i) => (
            <button
              key={row.page + ":" + row.target}
              className="desk-task"
              onClick={() => {
                if (row.page === 1 && reviewInfo(data, row.target))
                  inspect(row.target);
                else go(row.page, row.target, row.code);
              }}
            >
              <span className="grow min-w-0">
                <small>
                  {i + 1}. {row.group}
                  {row.rank <= 2 ? " · Ưu tiên cao" : ""}
                </small>
                <b>{row.label}</b>
                <small>{row.detail}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
          {actions.length > 3 && (
            <button className="accent w-full" onClick={() => expand(!all)}>
              {all
                ? "Thu gọn báo cáo"
                : "Xem " + (actions.length - 3) + " mục còn lại"}
            </button>
          )}
        </>
      ) : (
        <p>
          Chưa có quyết định ưu tiên. Xem kế hoạch ngày và kiểm tra nguồn hàng
          bên dưới.
        </p>
      )}
    </section>
  );
}
