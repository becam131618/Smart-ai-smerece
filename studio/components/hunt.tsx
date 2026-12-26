import { Radar, ArrowRight } from "lucide-react";
import type { Task } from "@/lib/db";
import { money } from "@/lib/rooms";
import { scan, nominate } from "@/lib/hunt";
import { ScanButton } from "./scan-button";
import { Photo } from "./product";
export function Hunt({ t, connected }: { t?: Task; connected: boolean }) {
  const last = t?.discovery;
  const ref = t ? (
    <>
      <input type="hidden" name="id" value={t.id} />
      <input type="hidden" name="version" value={t.version} />
    </>
  ) : null;
  return (
    <section className="panel stack">
      <div className="row">
        <i>
          <Radar />
        </i>
        <div>
          <h3>Săn sản phẩm</h3>
          <p>{t ? t.title : "Tạo nhiệm vụ khi tìm được sản phẩm"}</p>
        </div>
      </div>
      <form action={scan} className="stack" key={t?.version}>
        {ref}
        <div className="huntFields">
          <label>
            Nguồn hàng
            <select
              name="market"
              defaultValue={last?.market || (connected ? "Shopee" : "Tiki")}
            >
              <option value="Shopee" disabled={!connected}>
                Shopee Affiliate{connected ? "" : " · Chưa ghép nối"}
              </option>
              <option>Tiki</option>
            </select>
          </label>
          <label>
            Từ khóa
            <input
              name="keyword"
              maxLength={100}
              defaultValue={last?.keyword}
              placeholder="Ví dụ, tai nghe"
            />
          </label>
          <label>
            Giá tối đa (đồng)
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999999999999}
              defaultValue={last?.ceiling}
              name="ceiling"
              placeholder="Không giới hạn"
            />
          </label>
        </div>
        <p>
          Để trống từ khóa để khám phá danh sách bán chạy của nguồn. Tiki dùng
          danh mục 1882. Chỉ từ khóa được gửi tới sàn đã chọn.
        </p>
        <ScanButton />
      </form>
      {last && (
        <div className="stack" id="results">
          <div>
            <h3>
              {last.items.length} đề xuất · {last.market}
            </h3>
            <small>
              Lần tìm đã lưu ·{" "}
              {new Date(last.at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </small>
          </div>
          <p>
            {last.items.length
              ? "Ưu tiên tổng lượt bán, sau đó đến đánh giá và giá thấp. Các số liệu này chưa cho biết tốc độ tăng bán. Giá có thể thay đổi theo phân loại."
              : "Không có sản phẩm phù hợp. Thử đổi từ khóa hoặc tăng ngân sách."}
          </p>
          {t?.dossier.source && (
            <p>Chọn đề xuất sẽ thay thế sản phẩm nháp của nhiệm vụ này.</p>
          )}
          <div className="huntGrid">
            {last.items.map((c) => (
              <article className="stack" key={c.code}>
                <Photo image={c.image} name={c.name} />
                <div>
                  <small>{c.supplier}</small>
                  <h3>{c.name}</h3>
                  <strong>
                    {last.market === "Shopee" ? "Từ " : ""}
                    {money(Number(c.price))}
                  </strong>
                  <p>
                    {c.sold === null
                      ? "Chưa rõ lượt bán"
                      : c.sold.toLocaleString("vi-VN") + " đã bán"}{" "}
                    · {c.rating ? c.rating + "/5" : "Chưa có đánh giá"}
                  </p>
                </div>
                <a href={c.link} target="_blank" rel="noreferrer">
                  Đối chiếu trên {last.market} ↗
                </a>
                <form action={nominate}>
                  {ref}
                  <button className="primary" name="code" value={c.code}>
                    Chọn để duyệt <ArrowRight />
                  </button>
                </form>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
