import { useState } from "react";
import { Photo } from "./Photo";
import type { Offer } from "./discovery";
import type { Beginner } from "./ShopeeFirst";
import { publicAlerts, reviewPublicAlert } from "./publicAlerts";

export function PublicAlerts({
  data,
  save,
  offers,
  unavailable,
  at,
  openDraft,
  campaign,
}: Beginner & {
  offers: Offer[];
  unavailable: string[];
  at: number;
  campaign: (code: string) => void;
}) {
  const rows = publicAlerts(data, offers, unavailable, at);
  const [message, tell] = useState("");
  const [limit, more] = useState(3);
  if (!rows.length && !message) return null;
  function apply(code: string, price?: number) {
    if (
      !confirm(
        (price
          ? "Đã kiểm tra đúng phân loại trên sàn và cập nhật " +
            code +
            " thành " +
            price.toLocaleString("vi-VN") +
            " ₫? "
          : "Giữ giá kho của " + code + "? ") +
          "Bỏ duyệt bản nháp và lịch chưa hoàn thành của sản phẩm này để kiểm tra lại.",
      )
    )
      return;
    try {
      save(
        reviewPublicAlert(data, code, offers, unavailable, Date.now(), price),
      );
      tell("Đã xử lý " + code + ". Nội dung cũ được giữ để rà soát.");
    } catch (e) {
      tell((e as Error).message);
    }
  }
  return (
    <section className="stock-review grid gap-3 min-w-0">
      <h2>Kho cần đối chiếu · {rows.length}</h2>
      {message && <p role="status">{message}</p>}
      {!!rows.length && (
        <small>
          So theo mã sản phẩm trong lần đọc này. Bản lưu có thể cũ. Kiểm tra
          phân loại tại sàn trước khi đổi giá. Chỉ đối chiếu mã liên kết, chưa
          kiểm tra truy cập mạng.
        </small>
      )}
      {rows
        .slice(0, limit)
        .map(
          ({ p, price, soldOut, warning, stale, drafts, posts, approved }) => (
            <div
              className="team-result grid gap-2 min-w-0 break-words"
              key={p.code}
            >
              <div className="with-photo">
                <Photo p={p} compact />
                <div className="min-w-0">
                  <b>{p.name}</b>
                  <small>{p.code}</small>
                  <a href={p.url} target="_blank" rel="noreferrer">
                    Kiểm tra tại sàn ↗
                  </a>
                </div>
              </div>
              {soldOut && <b>Nguồn báo hết hàng hoặc ngừng bán</b>}
              {price != null && (
                <b>
                  Giá kho {p.price.toLocaleString("vi-VN")} ₫ · Nguồn{" "}
                  {price.toLocaleString("vi-VN")} ₫
                </b>
              )}
              {warning && <p>{warning}</p>}
              <small>
                {drafts.length} bản nháp · {posts.length} lịch chưa hoàn thành ·{" "}
                {approved} mục đang được duyệt
              </small>
              {stale > 0 && <small>{stale} bản nháp không còn khớp kho.</small>}
              {price != null && !soldOut && (
                <button
                  className="primary"
                  onClick={() => apply(p.code, price)}
                >
                  Xác nhận giá nguồn và cập nhật kho
                </button>
              )}
              {approved > 0 && (
                <button className="accent" onClick={() => apply(p.code)}>
                  Bỏ duyệt nội dung và lịch, giữ giá kho
                </button>
              )}
              {drafts.some((d) => d.campaign) && (
                <button className="accent" onClick={() => campaign(p.code)}>
                  Rà soát chiến dịch
                </button>
              )}
              {!!drafts.length && (
                <details>
                  <summary>Mở bản nháp cần kiểm tra</summary>
                  {drafts.map((d) => (
                    <button
                      key={d.id}
                      className="accent w-full min-h-11"
                      onClick={() => openDraft(d.id)}
                    >
                      {d.format} · {d.price.toLocaleString("vi-VN")} ₫
                    </button>
                  ))}
                </details>
              )}
            </div>
          ),
        )}
      {rows.length > limit && (
        <button className="accent" onClick={() => more(limit + 5)}>
          Xem thêm cảnh báo
        </button>
      )}
    </section>
  );
}
