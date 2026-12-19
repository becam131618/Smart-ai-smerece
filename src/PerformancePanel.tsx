import { useState } from "react";
import type { Data } from "./model";
import type { Order } from "./business";
import { Portrait } from "./Overview";
import { Photo } from "./Photo";
import { performanceByProduct, vnd } from "./performance";

export function PerformancePanel({
  data,
  orders,
  initial,
  now,
  edit,
  team,
}: {
  data: Data;
  orders: Order[];
  initial?: string;
  now: number;
  edit: (order: Order) => void;
  team: (code: string) => void;
}) {
  const analyst = data.agents[6];
  const groups = performanceByProduct(orders, data.products, now);
  const [filter, setFilter] = useState(initial ?? "");
  const [limit, setLimit] = useState(3);
  const options = [...new Set(groups.map((r) => r.decision))];
  const current = analyst.active && options.includes(filter) ? filter : "";
  const visible = groups.filter((r) => !current || r.decision === current);
  return (
    <div
      id="performance"
      className="scroll-mt-20 performance my-5 space-y-3 border-y border-slate-400/20 py-4"
    >
      <div className="flex items-center gap-3">
        <span className="size-10 shrink-0">
          <Portrait i={6} />
        </span>
        <div>
          <h3>Hiệu quả Affiliate theo sản phẩm</h3>
          <small>
            {analyst.name} ·{" "}
            {analyst.active
              ? "Gợi ý theo quy tắc"
              : "Đã tạm nghỉ · chỉ xem số liệu"}
          </small>
        </div>
      </div>
      {!groups.length ? (
        <p>
          Chưa có đơn Affiliate trong kỳ. Nhập CSV Shopee hoặc ghi đơn để xem
          phân tích.
        </p>
      ) : (
        <>
          <p>
            Xếp theo hoa hồng của đơn hoàn tất trong kỳ. Chi phí tính cả đơn hủy
            và trả, chưa gồm chi phí chung.
          </p>
          {analyst.active && (
            <label>
              Lọc theo đề xuất
              <select
                value={current}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setLimit(3);
                }}
              >
                <option value="">Tất cả ({groups.length})</option>
                {options.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          )}
          {visible.slice(0, limit).map((r) => (
            <div
              className="rounded-xl p-3 bg-slate-400/10 space-y-2 [overflow-wrap:anywhere]"
              key={r.key}
            >
              <div className="flex items-center gap-2">
                {r.product && <Photo compact p={r.product} />}
                <b>{r.item}</b>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <small>Hoa hồng</small>
                  <b>{vnd(r.affiliate)}</b>
                </div>
                <div>
                  <small>Sau chi phí đơn</small>
                  <b>{r.profit === null ? "Chưa đủ dữ liệu" : vnd(r.profit)}</b>
                </div>
              </div>
              <p>
                {r.completed}/{r.rows.length} hoàn tất · {r.pending} chờ ·{" "}
                {r.canceled} hủy · {r.returned} trả
              </p>
              <small>Trong kỳ đã chọn · {r.trend}</small>
              {analyst.active && (
                <div>
                  <strong
                    className={
                      r.decision === "Tạm dừng"
                        ? "text-rose-700 dark:text-rose-300"
                        : "accent"
                    }
                  >
                    {r.decision}
                  </strong>{" "}
                  · {r.reason}
                </div>
              )}
              <details>
                <summary>Đối soát {r.rows.length} đơn</summary>
                <p>
                  Đã nhận {vnd(r.paid)} · Chưa nhận {vnd(r.unpaid)}
                </p>
                {r.rows.map((o) => (
                  <button
                    key={o.ref}
                    className="block w-full text-left py-3 border-t border-slate-400/20"
                    onClick={() => edit(o)}
                  >
                    <span className="accent">Mở đơn {o.ref}</span>
                    <small>
                      {o.status} ·{" "}
                      {o.cost == null
                        ? "Thiếu chi phí"
                        : "Chi phí " + vnd(o.cost)}
                    </small>
                  </button>
                ))}
              </details>
              {r.product && !r.sample && (
                <button
                  className="accent py-2"
                  onClick={() => team(r.product!.code)}
                >
                  Mở trong Văn phòng AI →
                </button>
              )}
            </div>
          ))}
          {visible.length > limit && (
            <button className="accent" onClick={() => setLimit(limit + 5)}>
              Xem thêm sản phẩm ({visible.length - limit})
            </button>
          )}
        </>
      )}
    </div>
  );
}
