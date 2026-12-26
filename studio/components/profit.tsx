"use client";

import { useState } from "react";
import { estimate, type Scenario } from "@/lib/profit";

const dong = (value: bigint) => value.toLocaleString("vi-VN") + " ₫";

export function Profit({ price, affiliate }: { price: string; affiliate: boolean }) {
  const initial: Scenario = {
    price, affiliate, cost: "", rate: "", other: "0", ads: "0", orders: "1",
  };
  const [values, setValues] = useState(initial);
  const result = estimate(values);
  const field = (key: Exclude<keyof Scenario, "affiliate">, label: string) => (
    <label>
      {label}
      <input
        inputMode={key === "rate" ? "decimal" : "numeric"}
        value={values[key]}
        placeholder={key === "rate" ? "0–100" : "Nhập số nguyên"}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
      />
    </label>
  );
  return (
    <details className="profit">
      <summary>Tính lợi nhuận dự kiến</summary>
      <div className="stack">
        <small>Mô phỏng một sản phẩm mỗi đơn. Chỉ tính các chi phí bạn nhập. Tải lại sẽ xóa số liệu.</small>
        <label>Hình thức
          <select value={values.affiliate ? "affiliate" : "sale"}
            onChange={(e) => setValues({ ...values, affiliate: e.target.value === "affiliate", rate: "" })}>
            <option value="sale">Tự bán hàng</option>
            <option value="affiliate">Tiếp thị liên kết</option>
          </select>
        </label>
        {field("price", "Giá bán dự kiến (đồng)")}
        {!values.affiliate && field("cost", "Giá vốn mỗi đơn (đồng)")}
        {field("rate", values.affiliate ? "Hoa hồng (%)" : "Phí sàn (%)")}
        {field("other", "Chi phí khác mỗi đơn (đồng)")}
        {field("ads", "Tổng quảng cáo (đồng)")}
        {field("orders", "Số đơn thành công")}
        <div className="profitResult" aria-live="polite">
          {result ? (
            <>
              <small>{values.affiliate ? "Hoa hồng" : "Phí sàn"} mỗi đơn · {dong(result.amount)}</small>
              <p>Lãi mỗi đơn trước quảng cáo · {dong(result.unit)}</p>
              <p>{result.profit < 0 ? "Lỗ dự kiến" : result.profit > 0 ? "Lãi dự kiến" : "Hòa vốn"}</p>
              <strong>{dong(result.profit)}</strong>
              <p>{result.breakEven === null
                ? result.profit === BigInt(0) ? "Hòa vốn ở mọi số đơn" : "Không thể hòa vốn với chi phí này"
                : result.breakEven === BigInt(0) ? "Có lãi từ đơn đầu tiên"
                : "Cần ít nhất " + result.breakEven.toLocaleString("vi-VN") + " đơn để bù chi phí"}</p>
              {result.beforeAds >= 0 && <small>Quảng cáo tối đa để không lỗ · {dong(result.beforeAds)}</small>}
            </>
          ) : (
            <small>Nhập đủ số tiền nguyên không âm (tối đa 12 chữ số), giá bán dương, tỷ lệ 0–100% (tối đa 2 số lẻ) và 1–999.999 đơn.</small>
          )}
        </div>
        <button type="button" className="outlineBtn" onClick={() => setValues(initial)}>Đặt lại</button>
      </div>
    </details>
  );
}
