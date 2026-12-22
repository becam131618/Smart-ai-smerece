import type { Point } from "./liveHistory";
import { vietnamDay } from "./marketEvidence";

export function PriceTimeline({ points }: { points: Point[] }) {
  const last = points.at(-1)!;
  const delta = last.price - points[0].price;
  const number = (n: number) => n.toLocaleString("vi-VN");
  return (
    <details className="price-history my-2 rounded-xl bg-teal-500/10 p-3">
      <summary className="min-h-11 cursor-pointer font-semibold">
        Lịch sử giá · {points.length} ngày có dữ liệu
      </summary>
      <small>
        {points.length === 1
          ? "Đã lưu mốc đầu tiên. Tìm lại vào ngày khác để so sánh."
          : delta === 0
            ? "Giá đầu và cuối bằng nhau."
            : "So với mốc đầu, giá " +
              (delta > 0 ? "tăng " : "giảm ") +
              number(Math.abs(delta)) +
              " ₫."}
      </small>
      <table className="w-full text-xs my-2 text-right">
        <thead>
          <tr>
            <th className="text-left">Ngày</th>
            <th>Giá (₫)</th>
            <th>Đã bán</th>
          </tr>
        </thead>
        <tbody>
          {[...points].reverse().map((point) => (
            <tr key={point.at}>
              <td className="py-2 text-left">
                {vietnamDay(point.at).split("-").reverse().join("/")}
              </td>
              <td>{number(point.price)}</td>
              <td>{point.sold == null ? "—" : number(point.sold)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        Mốc cuối mỗi ngày theo giờ Việt Nam, cùng nguồn và mã sản phẩm. Số đã
        bán là số nguồn hiển thị, chưa xác định kỳ bán. Dấu — là thiếu dữ liệu.
        Kiểm tra phân loại trước khi so giá.
      </small>
    </details>
  );
}
