import Link from "next/link";
import { businessReport, conversion } from "@/lib/business";
import type { Task } from "@/lib/db";

const money = (amount: bigint) => amount.toLocaleString("vi-VN") + " đ";

function Metrics({ data }: { data: ReturnType<typeof businessReport>["totals"] }) {
  const priced = data.approved > 0 && !data.invalid;
  return (
    <div className="stack">
      <div className="reportMetrics">
        <div>Hồ sơ khách<strong>{data.customers}</strong></div>
        <div>Chuyển đổi dự kiến<strong>{conversion(data)}</strong>
          <small>{data.converted} hồ sơ có đơn duyệt</small>
        </div>
        <div>Đơn đã duyệt<strong>{data.approved}</strong></div>
        <div>Đơn chờ duyệt<strong>{data.pending}</strong></div>
        <div>Đơn trả lại<strong>{data.returned}</strong></div>
        <div>Số lượng đã duyệt<strong>{priced ? data.units.toLocaleString("vi-VN") : "—"}</strong></div>
        <div>Doanh thu<strong>{priced ? money(data.revenue) : "—"}</strong></div>
        <div>Chi phí<strong>{priced ? money(data.costs) : "—"}</strong></div>
        <div>Lợi nhuận<strong>{priced ? money(data.profit) : "—"}</strong></div>
      </div>
      {data.invalid > 0 && <p>Cần kiểm tra dữ liệu của {data.invalid} đơn trước khi tính tổng.</p>}
      {priced && data.profit < 0n && <strong>Cảnh báo lỗ dự kiến {money(-data.profit)}</strong>}
    </div>
  );
}

export function BusinessReport({ tasks }: { tasks: Task[] }) {
  const { totals, products } = businessReport(tasks);
  if (!products.length) return null;
  return (
    <section className="panel stack" aria-label="Điều hành kinh doanh">
      <h3>Điều hành kinh doanh</h3>
      <p>Dự kiến toàn văn phòng · {products.length} sản phẩm</p>
      <small>Tiền và số lượng chỉ tính đơn dự kiến đã duyệt. Chưa ghi nhận giao dịch thật.</small>
      <Metrics data={totals} />
      <details>
        <summary>Cách tính chuyển đổi và doanh thu</summary>
        <p>Mỗi hồ sơ có ít nhất một đơn được duyệt tính một lần trên tổng hồ sơ khách. Hai hồ sơ cùng bí danh vẫn tính riêng. Bao gồm nhiệm vụ bán hàng, tạm dừng và đã hoàn thành.</p>
        <p>Doanh thu bán trực tiếp tính theo giá bán. Tiếp thị liên kết chỉ tính hoa hồng. Lợi nhuận bằng doanh thu trừ chi phí đã nhập cho các đơn, không cộng thêm số liệu marketing.</p>
      </details>
      <details>
        <summary>Chi tiết theo sản phẩm ({products.length})</summary>
        {products.map(product => (
          <section key={product.tasks[0].id} className="entry stack">
            <strong>{product.name}</strong>
            <small>{[product.supplier, product.code].filter(Boolean).join(" · ")}</small>
            <Metrics data={product.totals} />
            {product.tasks.map(task => (
              <Link className="outlineBtn" key={task.id}
                href={"?m=director&id=" + task.id + (task.pending ? "#quotes" : "#task-review")}>
                {task.title} · {task.state}{task.pending ? " · Chờ duyệt " + task.pending + " đơn" : ""}
              </Link>
            ))}
          </section>
        ))}
      </details>
    </section>
  );
}
