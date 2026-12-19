import { useRef, useState } from "react";
import type { Order } from "./business";
import type { Props } from "./model";
import {
  confirmReceipts,
  reconcile,
  settlement,
  type Receipt,
  type Stage,
} from "./settlement";
import { vnd } from "./performance";
import { orderIndex } from "./orderIdentity";

function ReceiptImport({ data, save }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const [rows, show] = useState<Receipt[]>([]);
  const [chosen, pick] = useState<Set<string>>(new Set());
  const [busy, read] = useState(false);
  const [error, tell] = useState("");
  const [issuesOnly, filter] = useState(false);
  const [limit, more] = useState(8);
  const matches = rows.filter((r) => !r.issue);
  const selected = matches.filter((r) => chosen.has(r.ref));
  const visible = issuesOnly ? rows.filter((r) => r.issue) : rows;
  function clear() {
    show([]);
    pick(new Set());
    tell("");
    filter(false);
    more(8);
  }
  async function upload(file: File) {
    clear();
    read(true);
    try {
      if (file.size > 5000000) throw Error("Tệp vượt 5 MB.");
      show(reconcile(await file.text(), data.orders));
    } catch (e) {
      tell((e as Error).message);
    } finally {
      read(false);
    }
  }
  function apply() {
    try {
      const result = confirmReceipts(data.orders, selected);
      if (
        !confirm(
          "Bạn đã kiểm tra tiền về tài khoản và nhận đủ " +
            vnd(result.total) +
            " cho " +
            selected.length +
            " đơn?",
        )
      )
        return;
      save({ orders: result.orders });
      clear();
    } catch (e) {
      tell((e as Error).message);
    }
  }
  return (
    <details className="mt-3" id="receipt-import">
      <summary>Đối chiếu tiền đã nhận bằng CSV</summary>
      <p className="my-2">
        Chỉ dùng bảng tiền đã về tài khoản. Mỗi đơn một dòng, số đồng nguyên,
        không dấu phân cách. Đối chiếu toàn sổ bằng mã đơn và số tiền, không tự
        kiểm tra tài khoản ngân hàng.
      </p>
      <small>CSV UTF-8 · tối đa 1.000 dòng, 5 MB. Chỉ giữ hai cột sau</small>
      <code className="block my-2 text-xs">Mã đơn hàng,Hoa hồng thực nhận</code>
      <button
        type="button"
        className="accent w-full min-h-11"
        disabled={busy}
        onClick={() => picker.current?.click()}
      >
        Chọn tệp tiền thực nhận
      </button>
      <input
        ref={picker}
        hidden
        aria-label="Tệp tiền thực nhận"
        type="file"
        accept=".csv"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      {busy && <p role="status">Đang đối chiếu…</p>}
      {error && <p role="alert">{error}</p>}
      {rows.length > 0 && (
        <>
          <b>
            {matches.length} khớp · {rows.length - matches.length} bỏ qua
          </b>
          <div className="flex flex-wrap">
            {!issuesOnly && matches.length > 0 && (
              <button
                className="accent min-h-11"
                onClick={() =>
                  pick(
                    new Set(
                      chosen.size === matches.length
                        ? []
                        : matches.map((r) => r.ref),
                    ),
                  )
                }
              >
                {chosen.size === matches.length
                  ? "Bỏ chọn tất cả"
                  : "Chọn tất cả dòng khớp"}
              </button>
            )}
            {matches.length < rows.length && (
              <button
                className="accent min-h-11"
                onClick={() => {
                  filter(!issuesOnly);
                  more(8);
                }}
              >
                {issuesOnly ? "Xem mọi dòng" : "Xem dòng bỏ qua"}
              </button>
            )}
          </div>
          {visible.slice(0, limit).map((r, i) => (
            <div key={i} className="border-t border-slate-400/20 py-2">
              {r.issue ? (
                <b>
                  {r.ref} · {r.issue}
                </b>
              ) : (
                <label>
                  <input
                    type="checkbox"
                    checked={chosen.has(r.ref)}
                    onChange={(e) => {
                      const next = new Set(chosen);
                      if (e.target.checked) next.add(r.ref);
                      else next.delete(r.ref);
                      pick(next);
                    }}
                  />{" "}
                  Chọn {r.ref}
                </label>
              )}
              {r.order && (
                <small>
                  {r.order.item} · {r.order.date} · {r.order.status} ·{" "}
                  {r.order.source ?? "Nhập tay"}
                </small>
              )}
              {r.amount != null && (
                <small>
                  Tệp {vnd(r.amount)}
                  {r.order && " · Sổ " + vnd(r.order.commission)}
                </small>
              )}
            </div>
          ))}
          {visible.length > limit && (
            <button className="accent" onClick={() => more(limit + 8)}>
              Xem thêm dòng
            </button>
          )}
          {!issuesOnly && selected.length > 0 && (
            <button className="primary w-full" onClick={apply}>
              Xác nhận đã nhận · {selected.length} đơn ·{" "}
              {vnd(selected.reduce((s, r) => s + r.amount!, 0))}
            </button>
          )}
          <button className="accent w-full" onClick={clear}>
            Bỏ tệp đối chiếu
          </button>
        </>
      )}
    </details>
  );
}

export function SettlementPanel({
  rows,
  edit,
  scoped,
  ...props
}: Props & { rows: Order[]; edit: (o: Order) => void; scoped: boolean }) {
  const groups = settlement(rows);
  const [active, set] = useState<Stage | undefined>(
    props.target === "settlement:unpaid"
      ? "unpaid"
      : props.target === "settlement:pending"
        ? "pending"
        : undefined,
  );
  const [limit, more] = useState(5);
  const selected = groups.find((g) => g.key === active && g.orders.length);
  const index = orderIndex(props.data.products);
  return (
    <div
      id="settlement"
      className="scroll-mt-20 my-4 border-t border-slate-400/20 pt-4 [overflow-wrap:anywhere]"
    >
      <h3 className="font-bold">Đối soát hoa hồng Affiliate</h3>
      <small>
        Theo ngày đặt hàng. Chỉ hai nhóm chờ thanh toán và đã nhận đủ được tính
        vào hoa hồng ghi nhận.
      </small>
      <div className="grid grid-cols-2 gap-2 my-3">
        {groups.map((g) =>
          g.key === "zero" && !g.orders.length ? null : (
            <button
              key={g.key}
              className="min-w-0 flex-col items-start gap-1 text-left bg-slate-400/10 aria-pressed:bg-teal-500/20"
              disabled={!g.orders.length}
              aria-pressed={selected?.key === g.key}
              onClick={() => {
                set(selected?.key === g.key ? undefined : g.key);
                more(5);
              }}
            >
              <small>
                {g.label} · {g.orders.length}
              </small>
              <b>{vnd(g.total)}</b>
            </button>
          ),
        )}
      </div>
      {selected && (
        <>
          {selected.key === "excluded" && (
            <small>
              Số tiền trên các đơn bị loại khỏi thu nhập. Không suy ra số tiền
              đã bị thu hồi.
            </small>
          )}
          {selected.orders.slice(0, limit).map((o) => (
            <button
              className="item w-full text-left"
              key={o.ref}
              onClick={() => edit(o)}
            >
              <span className="min-w-0 grow">
                <b>
                  {o.ref} · {vnd(o.commission)}
                </b>
                <small>
                  {index.label(o)} · {o.status} · {o.date}
                </small>
              </span>
              <span className="accent">Xem đơn</span>
            </button>
          ))}
          {selected.orders.length > limit && (
            <button className="accent" onClick={() => more(limit + 5)}>
              Xem thêm đơn
            </button>
          )}
        </>
      )}
      {!scoped && <ReceiptImport {...props} />}
    </div>
  );
}
