"use client";

import { useState } from "react";
import { fixedBudget, forecast, forecastKeys } from "@/lib/finance";
import { rooms } from "@/lib/rooms";
import type { Scenario } from "@/lib/profit";

type Sheet = Record<string, string>;
const money = (n: bigint) => n.toLocaleString("vi-VN") + " đ";

export function FinancialPlan({ sheet }: { sheet: Sheet }) {
  const data = forecast(sheet);
  return (
    <section className="recommendation stack" aria-label="Dự báo tài chính">
      <h3>Dự toán cố định · {money(fixedBudget(sheet))}</h3>
      <small>Mô phỏng theo hồ sơ đã lưu. Chưa ghi nhận tiền thu hoặc chi thực tế.</small>
      {data && <>
        <h4>{sheet.mode} · {sheet.quantity} sản phẩm</h4>
        <div className="reportMetrics">
          <div>Doanh thu<strong>{money(data.revenue)}</strong></div>
          <div>Tổng chi phí<strong>{money(data.costs)}</strong></div>
          <div>Lợi nhuận<strong>{money(data.profit)}</strong></div>
          <div>Lãi góp mỗi sản phẩm<strong>{money(data.unit)}</strong></div>
          <div>Điểm hòa vốn<strong>{data.breakEven === null ? "Không thể bù chi phí" : data.breakEven.toLocaleString("vi-VN") + " sản phẩm"}</strong></div>
        </div>
        {data.profit < 0n && <strong>Cảnh báo lỗ dự kiến {money(-data.profit)}</strong>}
        {data.breakEven !== null && data.breakEven > data.units &&
          <p>Cần bán thêm {(data.breakEven - data.units).toLocaleString("vi-VN")} sản phẩm để hòa vốn với cùng đơn giá và chi phí.</p>}
        <h4>Dòng tiền dự kiến</h4>
        <p>Đầu kỳ · {money(BigInt(sheet.opening))}</p>
        {data.flow.map(row => <div className="entry" key={row.label}>
          <strong>{row.date} · {row.label} {money(row.amount)}</strong>
          <p>Số dư {money(row.balance)}</p>
        </div>)}
        <strong>Cuối kỳ · {money(data.balance)}</strong>
        {data.shortfall > 0n && <strong>Thiếu vốn tạm thời · {money(data.shortfall)}</strong>}
        <small>Giả định thu một lần, chi một lần. Nếu trùng ngày, tính chi trước. Doanh thu liên kết chỉ gồm hoa hồng. Lãi góp là doanh thu trừ chi phí biến đổi trên mỗi sản phẩm.</small>
      </>}
    </section>
  );
}

export function ForecastFields({ sheet, plan, price }: { sheet?: Sheet; plan?: Scenario; price?: string }) {
  const [enabled, setEnabled] = useState(!!sheet?.mode);
  const [mode, setMode] = useState(sheet?.mode || (plan?.affiliate ? "Tiếp thị liên kết" : "Bán trực tiếp"));
  const affiliate = mode === "Tiếp thị liên kết";
  const defaults: Sheet = { price: plan?.price ?? price ?? "", cost: plan?.cost ?? "",
    variable: plan?.other ?? "0", quantity: plan?.orders ?? "", rate: plan?.rate ?? "" };
  return (
    <section className="recommendation stack">
      <label className="row"><input style={{ width: "auto" }} type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /> Dự báo lợi nhuận và dòng tiền</label>
      {!enabled && sheet?.mode && <small>Lưu khi bỏ chọn sẽ xóa phần dự báo, giữ dự toán cố định.</small>}
      <fieldset className="forecast" disabled={!enabled} hidden={!enabled}>
        <div className="stack">
          <small>Ba khoản phía trên là chi phí cố định cả kỳ. Tránh tính lại các khoản đó trong chi phí mỗi sản phẩm. Kiểm tra giá và giả định trước khi lưu.</small>
          <label>Hình thức bán<select name="mode" value={mode} onChange={e => setMode(e.target.value)}>
            <option>Bán trực tiếp</option><option>Tiếp thị liên kết</option>
          </select></label>
          {rooms.finance.fields.filter(([key]) => key !== "mode" && forecastKeys.includes(key)).map(([key, label, type]) => {
            if (key === "cost" && affiliate) return null;
            const rate = key === "rate";
            return <label key={rate ? mode : key}>
              {rate ? (affiliate ? "Hoa hồng (%)" : "Phí bán hàng (%)") : label}
              <input required name={key} type={type === "date" ? "date" : "text"}
                inputMode={rate ? "decimal" : type === "date" ? undefined : "numeric"}
                pattern={rate ? "(?:100(?:[.,]00?)?|[0-9]{1,2}(?:[.,][0-9]{1,2})?)" :
                  key === "quantity" ? "[0-9]{1,6}" : key === "price" ? "[1-9][0-9]{0,11}" : "[0-9]{1,12}"}
                defaultValue={rate && mode !== (sheet?.mode || (plan?.affiliate ? "Tiếp thị liên kết" : "Bán trực tiếp")) ? "" : sheet?.[key] ?? defaults[key] ?? ""} />
            </label>;
          })}
          <small>Tỷ lệ từ 0 đến 100%, tối đa hai chữ số thập phân. Lưu hồ sơ để xem dự báo.</small>
        </div>
      </fieldset>
    </section>
  );
}
