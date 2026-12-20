import { useState } from "react";
import type { Order } from "./business";
import type { Data } from "./model";
import { vnd } from "./performance";
import { Photo } from "./Photo";
import {
  campaignAlerts,
  campaignMetrics,
  campaignProducts,
} from "./campaignMetrics";

type Props = {
  scoped: boolean;
  month: string;
  orders: Order[];
  data: Data;
  now: number;
  edit: (o: Order) => void;
  team: (code: string) => void;
};
function Ledger({ rows, edit }: { rows: Order[]; edit: Props["edit"] }) {
  const [limit, more] = useState(6);
  return (
    <details>
      <summary>Kiểm tra {rows.length} đơn</summary>
      {rows.slice(0, limit).map((o) => (
        <button
          key={o.ref}
          className="block w-full text-left min-h-11 py-2"
          onClick={() => edit(o)}
        >
          <b className="accent">{o.ref} →</b> · {o.item}
          <small>
            {o.date} · {o.status} ·{" "}
            {o.cost == null ? "Thiếu chi phí" : "Chi phí " + vnd(o.cost)}
          </small>
        </button>
      ))}
      {rows.length > limit && (
        <button className="accent min-h-11" onClick={() => more(limit + 10)}>
          Xem thêm đơn
        </button>
      )}
    </details>
  );
}
export function CampaignComparison({
  orders,
  data,
  now,
  edit,
  team,
  month,
  scoped,
}: Props) {
  const { campaigns, missing, samples } = campaignMetrics(
    orders,
    data.products,
    scoped ? undefined : data,
    month,
  );
  const alerts = campaignAlerts(campaigns);
  const [first, pick] = useState("");
  const [second, compare] = useState("");
  const a = campaigns.find((g) => g.code === first) ?? campaigns[0];
  const others = campaigns.filter((g) => g !== a);
  const b = others.find((g) => g.code === second) ?? others[0];
  const pair = b ? [a, b] : a ? [a] : [];
  const delta =
    a?.average != null && b?.average != null
      ? Math.round(a.average) - Math.round(b.average)
      : null;
  const active = data.agents[6].active;
  return (
    <div
      className="my-5 space-y-3 [overflow-wrap:anywhere]"
      id="campaign-comparison"
    >
      <h3>So sánh chiến dịch Affiliate</h3>
      <small>
        Theo ngày đặt và bộ lọc báo cáo. Chỉ ghép đơn có cùng mã chiến dịch. Đã
        bỏ {samples} đơn khớp hàng mẫu.
      </small>
      <small>
        {scoped
          ? "Đang lọc theo sản phẩm. Chỉ tính chi phí từng đơn để tránh phân bổ toàn bộ quảng cáo cho một sản phẩm."
          : "Gắn mã khi ghi chi phí chung để tính quảng cáo theo ngày chi. Ngân sách áp dụng cho toàn chiến dịch."}
      </small>
      {!!alerts.length && (
        <details className="bg-amber-500/10 rounded-xl px-3" open>
          <summary>{alerts.length} chiến dịch chưa bù chi phí</summary>
          {alerts.map((row) => (
            <button
              key={row.code}
              className="block text-left w-full py-2 min-h-11"
              onClick={() => {
                if (row.code === b?.code) compare(a.code);
                pick(row.code);
                document.getElementById("campaign-pair")?.scrollIntoView();
              }}
            >
              <b>
                {row.code} · {row.confirmed ? "Lỗ trong kỳ" : "Tạm thiếu"}{" "}
                {vnd(row.loss)}
              </b>
              <small>
                {row.reason ||
                  "Kiểm tra chi quảng cáo và đơn hủy trước khi tăng ngân sách."}
              </small>
              <span className="accent">Xem trong cột A →</span>
            </button>
          ))}
        </details>
      )}
      {missing.length > 0 && (
        <div className="rounded-xl bg-slate-400/10 p-3">
          <b>{missing.length} đơn chưa có mã chiến dịch</b>
          <Ledger rows={missing} edit={edit} />
        </div>
      )}
      {!b && (
        <small>
          Gắn mã khi ghi đơn hoặc nhập cột Mã chiến dịch trong CSV. Cần hai mã
          khác nhau để so sánh.
        </small>
      )}
      {!!a && (
        <>
          <div
            id="campaign-pair"
            className="grid grid-cols-2 gap-2 scroll-mt-20"
          >
            {pair.map((g, i) => (
              <label key={i} className="min-w-0">
                Chiến dịch {i ? "B" : "A"}
                <select
                  className="w-full"
                  value={g.code}
                  onChange={(e) => {
                    if (i) compare(e.target.value);
                    else {
                      if (e.target.value === b?.code) compare(a.code);
                      pick(e.target.value);
                    }
                  }}
                >
                  {(i ? others : campaigns).map((x) => (
                    <option key={x.code}>{x.code}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {pair.map(
            (g) =>
              g.plan && (
                <div key={g.code} className="rounded-xl bg-slate-400/10 p-3">
                  <b>
                    {g.code} · {g.plan.product}
                  </b>
                  <small>
                    Quảng cáo toàn chiến dịch · {vnd(g.lifetime)} /{" "}
                    {g.plan.budget ? vnd(g.plan.budget) : "Chưa đặt ngân sách"}
                  </small>
                  {!!g.plan.budget && (
                    <>
                      <progress
                        className="w-full accent-teal-600"
                        aria-label={"Ngân sách " + g.code}
                        value={Math.min(g.plan.budget, g.lifetime)}
                        max={g.plan.budget}
                      />
                      <b>
                        {g.lifetime > g.plan.budget
                          ? "Vượt ngân sách " + vnd(g.lifetime - g.plan.budget)
                          : "Còn lại " + vnd(g.plan.budget - g.lifetime)}
                      </b>
                    </>
                  )}
                </div>
              ),
          )}
          <div className="rounded-xl bg-teal-500/10 p-3">
            {[
              "Hoàn tất / tổng đơn",
              "Hủy hoặc hoàn",
              "Đã nhận",
              "Chờ thanh toán",
              "Chi phí đơn",
              "Còn lại sau chi phí",
              "Bình quân mỗi đơn",
              ...(!scoped
                ? ["Quảng cáo trong kỳ", "Tỷ suất hoàn vốn (ROI)"]
                : []),
            ].map((label, index) => (
              <div
                key={label}
                className="py-1 border-b border-slate-400/20 last:border-0"
              >
                <small>{label}</small>
                <div className="grid grid-cols-2 gap-2">
                  {pair.map((g, i) => (
                    <b className="text-sm" key={g.code}>
                      {i ? "B" : "A"} ·{" "}
                      {
                        [
                          g.complete + " / " + g.rows.length,
                          g.excluded,
                          vnd(g.paid),
                          vnd(g.unpaid),
                          g.net == null ? "Chưa đủ" : vnd(g.fees),
                          g.net == null ? "—" : vnd(g.net),
                          g.average == null ? "—" : vnd(Math.round(g.average)),
                          vnd(g.ads),
                          g.roi == null
                            ? "—"
                            : g.roi.toLocaleString("vi-VN", {
                                maximumFractionDigits: 1,
                              }) + "%",
                        ][index]
                      }
                    </b>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {pair.map(
            (g) =>
              g.reason && (
                <small key={g.code}>
                  {g.code} · {g.reason}
                </small>
              ),
          )}
          {delta !== null && (
            <p className="font-bold">
              {delta === 0
                ? "Hai chiến dịch ngang nhau sau làm tròn."
                : (delta > 0 ? a : b).code +
                  " cao hơn " +
                  vnd(Math.abs(delta)) +
                  " mỗi đơn."}
            </p>
          )}
          <small>
            Lấy hoa hồng đã đánh dấu nhận đủ trừ chi phí mọi đơn, kể cả hủy và
            hoàn.{" "}
            {!scoped &&
              "Trừ thêm quảng cáo gắn mã. ROI bằng tiền còn lại chia cho tổng hai loại chi phí, chỉ hiện khi có chi phí và đủ điều kiện so sánh. "}
            Chưa trừ khoản chung không có mã. Chỉ so bình quân khi mỗi bên có ít
            nhất 3 đơn, đủ chi phí, hết đơn chờ và đã nhận đủ tiền.
          </small>
          {pair.map((g) => (
            <details key={g.code}>
              <summary>{g.code} · Sản phẩm và đơn hàng</summary>
              <small>
                {active
                  ? "Gợi ý theo từng sản phẩm, chưa phân bổ quảng cáo."
                  : "Nhân viên phân tích đang tạm nghỉ."}
              </small>
              {active &&
                campaignProducts(g, data.products, now).map((r) => (
                  <div key={r.key} className="my-3">
                    <div className="with-photo">
                      <Photo p={r.product} compact />
                      <div>
                        <b>{r.item}</b>
                        <small>
                          {r.decision} · {r.completed}/{r.rows.length} đơn hoàn
                          tất
                        </small>
                      </div>
                    </div>
                    <small>
                      {r.decision === "Chờ nhận hoa hồng"
                        ? "Còn chờ " + vnd(r.unpaid)
                        : r.reason}
                    </small>
                    {r.product && !r.sample && (
                      <button
                        className="accent min-h-11"
                        onClick={() => team(r.product!.code)}
                      >
                        Mở phân công · {r.product.code} →
                      </button>
                    )}
                    {r.alternative && (
                      <button
                        className="block accent min-h-11"
                        onClick={() => team(r.alternative!.code)}
                      >
                        Xem hàng thay thế cùng nhóm · {r.alternative.code} ·{" "}
                        {r.alternative.name} →
                      </button>
                    )}
                  </div>
                ))}
              {g.rows.length ? (
                <Ledger rows={g.rows} edit={edit} />
              ) : (
                <small>Chưa có đơn trong kỳ.</small>
              )}
            </details>
          ))}
        </>
      )}
    </div>
  );
}
