import { AdImport } from "./AdImport";
import { transaction } from "./adLedger";
import { useState } from "react";
import { expense, finances, type Expense } from "./finance";
import { states, today, type Order } from "./business";
import type { Props } from "./model";

const money = (n: number) => n.toLocaleString("vi-VN") + " ₫";
export function OrderFields({ order }: { order?: Order | null }) {
  const [kind, choose] = useState<string>(
    order ? (order.kind ?? "") : "Affiliate",
  );
  const [status, change] = useState<string>(order?.status ?? states[0]);
  return (
    <>
      <label>
        Hình thức kinh doanh
        <select
          name="kind"
          required
          value={kind}
          onChange={(e) => choose(e.target.value)}
        >
          {!kind && <option value="">Chọn loại đơn cũ</option>}
          <option>Affiliate</option>
          <option>Bán trực tiếp</option>
        </select>
      </label>
      <label>
        Trạng thái
        <select
          name="status"
          value={status}
          onChange={(e) => change(e.target.value)}
        >
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {kind === "Affiliate" && (
        <label>
          Mã chiến dịch (tùy chọn)
          <input
            name="campaignCode"
            list="campaign-codes"
            maxLength={48}
            autoCapitalize="none"
            autoCorrect="off"
            defaultValue={order?.campaignCode}
            pattern="[A-Za-z0-9][A-Za-z0-9_\-]{0,47}"
          />
          <small>
            Dùng đúng mã theo dõi của chiến dịch. Bắt đầu bằng chữ hoặc số, chỉ
            dùng chữ không dấu, số, dấu gạch ngang và gạch dưới. Phân biệt chữ
            hoa và thường.
          </small>
        </label>
      )}
      {kind !== "Bán trực tiếp" ? (
        <>
          <label>
            {status === "Chờ xác nhận"
              ? "Hoa hồng dự kiến (đồng)"
              : status === "Hoàn tất"
                ? "Hoa hồng đã xác nhận (đồng)"
                : "Hoa hồng bị loại (đồng)"}
            <input
              required
              type="number"
              inputMode="numeric"
              min="0"
              name="commission"
              defaultValue={order?.commission ?? 0}
            />
          </label>
          {status === "Hoàn tất" && (
            <label>
              <input type="checkbox" name="paid" defaultChecked={order?.paid} />{" "}
              Đã nhận đủ hoa hồng
            </label>
          )}
        </>
      ) : (
        <small>
          Ghi nhận giá trị đơn khi hoàn tất. Hoa hồng sẽ được đặt về 0.
        </small>
      )}
      <label>
        Chi phí thực tế của đơn (đồng)
        <input
          type="number"
          min="0"
          inputMode="numeric"
          name="cost"
          defaultValue={order?.cost}
          placeholder="Chưa nhập"
        />
      </label>
      <small>
        Gồm giá vốn và phí bạn thực trả sau hoàn tiền. Nhập 0 nếu không tốn phí.
        Chi phí vẫn được trừ khi đơn bị hủy hoặc trả lại.
      </small>
    </>
  );
}
export function FinanceView({
  data,
  save,
  month,
  now,
}: Props & { month: string; now: number }) {
  const [edit, select] = useState<Expense | null>();
  const stats = finances(data.orders, data.expenses, month);
  return (
    <div className="my-4 finance">
      <div className="rounded-xl bg-teal-500/10 p-4">
        <h3 className="font-bold">Lãi lỗ tạm tính</h3>
        <b className="text-xl">
          {stats.profit === null ? "Chưa đủ dữ liệu" : money(stats.profit)}
        </b>
        {!!(stats.unknown || stats.missing) && (
          <p>
            {stats.unknown} đơn chưa phân loại · {stats.missing} đơn thiếu chi
            phí. Chọn Sửa đơn trong sổ bên dưới.
          </p>
        )}
        {(
          [
            ["Doanh thu bán trực tiếp", stats.direct],
            ["Hoa hồng Affiliate", stats.affiliate],
            ["Đã nhận", stats.paid],
            ["Chưa nhận", stats.unpaid],
            ["Chi phí theo đơn", stats.fees],
            ["Chi phí chung", stats.overhead],
          ] as const
        ).map(([label, n]) => (
          <div className="row py-1" key={label}>
            <span>{label}</span>
            <b>{money(n)}</b>
          </div>
        ))}
        <small>
          Tính theo tháng đặt hàng. Cộng doanh thu bán trực tiếp và hoa hồng
          Affiliate đã xác nhận, kể cả phần chưa nhận, rồi trừ chi phí mọi đơn
          và chi phí chung theo ngày chi.
        </small>
      </div>
      <button className="accent w-full" onClick={() => select(null)}>
        + Ghi chi phí chung
      </button>
      <AdImport data={data} save={save} month={month} />
      {stats.costs.map((e) => (
        <div key={e.id} className="item flex-wrap">
          <span className="grow">
            {e.label}
            <small>
              {e.date} · {money(e.amount)}{" "}
              {e.campaignCode && " · Quảng cáo " + e.campaignCode}
              {transaction(e) && " · Giao dịch " + transaction(e)}
            </small>
          </span>
          <button className="accent" onClick={() => select(e)}>
            Sửa chi
          </button>
          <button
            onClick={() =>
              confirm("Xóa khoản chi này?") &&
              save({ expenses: data.expenses.filter((x) => x.id !== e.id) })
            }
          >
            Xóa chi
          </button>
        </div>
      ))}
      {edit !== undefined && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const parsed = expense.safeParse({
                campaignCode:
                  String(f.get("campaignCode") ?? "").trim() || undefined,
                id: edit?.id ?? crypto.randomUUID(),
                date: f.get("date"),
                label: f.get("label"),
                amount: Number(f.get("amount")),
              });
              if (!parsed.success || parsed.data.date > today())
                return alert(
                  "Kiểm tra ngày, mã chiến dịch, nội dung và số tiền.",
                );
              save({
                expenses: [
                  parsed.data,
                  ...data.expenses.filter((x) => x.id !== edit?.id),
                ],
              });
              select(undefined);
              if (month && !parsed.data.date.startsWith(month))
                alert("Đã ghi khoản chi ngoài tháng đang xem.");
            }}
          >
            <h2>Chi phí chung</h2>
            <small>Chỉ nhập khoản chi chưa tính trong từng đơn.</small>
            <label>
              Ngày chi
              <input
                name="date"
                type="date"
                required
                max={today(now)}
                defaultValue={edit?.date ?? today(now)}
              />
            </label>
            <label>
              Mã chiến dịch quảng cáo (tùy chọn)
              <input
                name="campaignCode"
                list="campaign-codes"
                maxLength={48}
                autoCapitalize="none"
                defaultValue={edit?.campaignCode}
              />
              <small>
                Chỉ gắn mã cho chi phí quảng cáo. Để trống nếu đây là khoản
                chung.
              </small>
            </label>
            <label>
              Nội dung chi
              <input
                name="label"
                required
                maxLength={150}
                placeholder="Ví dụ: quảng cáo"
                defaultValue={edit?.label}
              />
            </label>
            <label>
              Số tiền (đồng)
              <input
                name="amount"
                required
                type="number"
                min="1"
                inputMode="numeric"
                defaultValue={edit?.amount}
              />
            </label>
            <div className="row">
              <button type="button" onClick={() => select(undefined)}>
                Hủy
              </button>
              <button className="primary">Lưu khoản chi</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
