"use client";

import { useState } from "react";
import { reviewQuote } from "@/lib/actions";
import { projection } from "@/lib/quotes";
import type { Scenario } from "@/lib/profit";

export function QuoteForm({ id, version, initial }: { id: string; version: number; initial: Scenario }) {
  const [values, setValues] = useState(initial);
  const result = projection(values);
  function field(key: Exclude<keyof Scenario, "affiliate">, label: string) {
    return <label>{label}
      <input name={key} required inputMode={key === "rate" ? "decimal" : "numeric"}
        maxLength={key === "orders" || key === "rate" ? 6 : 12} value={values[key]}
        onChange={e => setValues({ ...values, [key]: e.target.value })} />
    </label>;
  }
  return (
    <details>
      <summary>Lập đơn dự kiến</summary>
      <form className="stack" action={reviewQuote}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="lead" value="-1" />
        <label>Hình thức bán
          <select name="affiliate" value={values.affiliate ? "yes" : "no"}
            onChange={e => setValues({ ...values, affiliate: e.target.value === "yes", rate: "", cost: "" })}>
            <option value="no">Bán trực tiếp</option><option value="yes">Tiếp thị liên kết</option>
          </select>
        </label>
        <small>Đối chiếu giá và chi phí trước khi trình. Nhập số tiền bằng đồng. Phí hoặc hoa hồng làm tròn trên từng sản phẩm.</small>
        {field("orders", "Số lượng sản phẩm")}
        {field("price", "Đơn giá dự kiến")}
        {!values.affiliate && field("cost", "Giá vốn mỗi sản phẩm")}
        {field("rate", values.affiliate ? "Hoa hồng (%)" : "Phí bán hàng (%)")}
        {field("other", "Chi phí khác mỗi sản phẩm")}
        {field("ads", "Quảng cáo phân bổ cho cả đơn")}
        <div aria-live="polite">
          {result ? <>
            <p>Doanh thu dự kiến {result.revenue.toLocaleString("vi-VN")} đ</p>
            <p>Tổng chi phí {result.costs.toLocaleString("vi-VN")} đ</p>
            <strong>Lợi nhuận dự kiến {result.profit.toLocaleString("vi-VN")} đ</strong>
            {result.profit < 0n && <p>Cảnh báo lỗ. Kiểm tra lại phương án.</p>}
          </> : <small>Nhập đủ số nguyên không âm. Giá và số lượng phải dương. Tỷ lệ từ 0 đến 100%, tối đa hai số lẻ.</small>}
        </div>
        <button className="primary" name="decision" value="pending" disabled={!result}>Trình đơn dự kiến</button>
      </form>
    </details>
  );
}
