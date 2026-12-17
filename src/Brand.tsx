import { LaunchView } from "./LaunchView";
import { ideas } from "./ideas";
import type { Props } from "./model";

export function Brand({ data, save }: Props) {
  const { demo, rows } = ideas(data.products);
  const chosen = data.brand;
  return (
    <section className="space-y-3 break-words">
      <h2>Chọn ngành hàng và thương hiệu</h2>
      {chosen && (
        <div className="rounded-xl bg-teal-500/10 p-3">
          <small>
            {chosen.demo ? "Đã chọn thử · Mẫu" : "Đã duyệt trên thiết bị"}
          </small>
          <h3>
            {chosen.name} · {chosen.category}
          </h3>
          <p>
            Thử làm video đầu tiên về cách chọn một sản phẩm{" "}
            {chosen.category.toLowerCase()}. Kiểm tra tên kênh và nhãn hiệu
            trước khi sử dụng.
          </p>
          <LaunchView b={chosen} save={save} />
          <button
            onClick={() => {
              if (confirm("Bỏ thương hiệu và xóa tiến độ kế hoạch nếu có?"))
                save({ brand: null });
            }}
          >
            Bỏ lựa chọn
          </button>
        </div>
      )}
      <p>
        {demo
          ? "Mô phỏng từ kho mẫu. Thêm sản phẩm của bạn để phân tích riêng."
          : "Dựa trên kho bạn nhập, đã loại dữ liệu gắn nhãn mẫu."}{" "}
        Phân tích bằng quy tắc, chưa lấy xu hướng trực tiếp từ sàn.
      </p>
      {!rows.length ? (
        <p>Thêm sản phẩm có ngành hàng trong Kho để bắt đầu.</p>
      ) : (
        <details>
          <summary>Xem {rows.length} đề xuất ngành hàng</summary>
          <p className="my-3">
            Xếp theo điểm trung bình các sản phẩm đã chấm trong Săn hàng. Khi
            bằng điểm, ưu tiên nhiều mục đã chấm rồi đến quy mô nhóm. Tên gợi ý
            chưa kiểm tra trùng.
          </p>
          {rows.map((r) => (
            <form
              key={String(demo) + r.category}
              className="border-t border-slate-400/20 py-3 space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(
                  new FormData(e.currentTarget).get("brand"),
                ).trim();
                if (!name) return alert("Nhập tên thương hiệu.");
                if (
                  chosen &&
                  !confirm("Xóa tiến độ cũ và thay lựa chọn bằng " + name + "?")
                )
                  return;
                save({ brand: { name, category: r.category, demo } });
              }}
            >
              <b>
                {r.category} ·{" "}
                {r.score === null ? "Chưa có điểm" : r.score + "/100"}
              </b>
              <p>
                {r.count}/{r.items.length} sản phẩm đã chấm.{" "}
                {r.count < 2 ? "Chưa đủ để kết luận về ngành." : ""}
              </p>
              <small>
                Ý tưởng video • Mua {r.items[0].name.toLowerCase()} cần kiểm tra
                những gì?
              </small>
              <label>
                Tên gợi ý
                <input
                  name="brand"
                  maxLength={80}
                  required
                  defaultValue={r.name}
                />
              </label>
              <button className="primary">
                {demo ? "Chọn thử" : "Duyệt thương hiệu"}
              </button>
            </form>
          ))}
        </details>
      )}
    </section>
  );
}
