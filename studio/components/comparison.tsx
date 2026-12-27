"use client";

import { useState } from "react";
import { sortedRows } from "@/lib/comparison";
import { money } from "@/lib/rooms";

export function Comparison({ rows, minimum }: {
  rows: Parameters<typeof sortedRows>[0];
  minimum: boolean;
}) {
  const [order, setOrder] = useState("");
  const priceLabel = minimum ? "Giá từ" : "Giá";
  return (
    <details className="compare">
      <summary>So sánh {rows.length} sản phẩm</summary>
      <div className="stack">
        <label>Sắp xếp bảng
          <select value={order} onChange={(e) => setOrder(e.target.value)}>
            <option value="">Thứ tự đề xuất</option>
            <option value="score">Điểm cơ hội cao nhất</option>
            <option value="profit">Lợi nhuận cao nhất</option>
            <option value="price">Giá thấp nhất</option>
            <option value="sold">Bán nhiều nhất</option>
            <option value="rating">Đánh giá cao nhất</option>
            <option value="stock">Ưu tiên còn hàng</option>
          </select>
        </label>
        <small>Giá và số liệu tại lần tìm đã lưu. Tồn kho theo lần xác nhận trong nhiệm vụ này. Lợi nhuận là tổng dự kiến theo phương án đã lưu. Chọn tên sản phẩm rồi mở Điểm cơ hội để xem cách tính.</small>
        <table aria-label="So sánh sản phẩm">
          <thead><tr>
            <th scope="col">Sản phẩm</th>
            <th scope="col">{priceLabel}</th>
            <th scope="col">Đã bán</th>
            <th scope="col">Đánh giá</th>
            <th scope="col">Tồn kho</th>
            <th scope="col">Lợi nhuận dự kiến</th>
          </tr></thead>
          <tbody>
            {sortedRows(rows, order).map((row) => (
              <tr key={row.code}>
                <th scope="row">
                  <a href={"#offer-" + row.code}>{row.name}</a>
                  <small>{row.supplier} · {row.code}</small>
                  {row.rejected && <b>Đã từ chối</b>}
                  <small className="scoreLabel">Cơ hội · {row.opportunity.score === null
                    ? "Chưa đủ dữ liệu" : row.opportunity.score + "/100"}</small>
                </th>
                <td data-label={priceLabel}><strong>{money(row.price)}</strong></td>
                <td data-label="Đã bán">{row.sold?.toLocaleString("vi-VN") ?? "Chưa rõ"}</td>
                <td data-label="Đánh giá">{row.rating == null ? "Chưa rõ" : row.rating.toLocaleString("vi-VN") + "/5"}</td>
                <td data-label="Tồn kho">
                  {row.stock}
                  {row.checkedAt && (row.stock === "Còn hàng" || row.stock === "Hết hàng") && (
                    <small>{new Date(row.checkedAt).toLocaleString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
                    })}</small>
                  )}
                </td>
                <td data-label="Lợi nhuận dự kiến">
                  {row.profit === null ? "Chưa lưu" : (
                    <>
                      <strong>{row.profit.toLocaleString("vi-VN")} ₫</strong>
                      <small>{row.affiliate ? "Liên kết" : "Tự bán"} · {row.orders} đơn</small>
                      <small>Giá tính {money(Number(row.plannedPrice))}</small>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
