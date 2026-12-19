import { useState } from "react";
import { Photo } from "./Photo";
import { purchase, type Props } from "./model";
import {
  stockReviews,
  stockSignals,
  applyReview,
  deadline,
  proposedLink,
} from "./stockReview";
import type { Watch } from "./watch";

export function StockReview({
  data,
  save,
  now,
  watch,
  team,
}: Props & { now: number; watch?: Watch; team: (code: string) => void }) {
  const [selected, select] = useState("");
  const [last, mark] = useState("");
  const [error, fail] = useState("");
  const rows = stockReviews(data.products, watch, now);
  const signals = stockSignals(data.products, watch, now);
  const ends = data.products.filter(
    (p) => p.shopeeInfo?.ends && p.shopeeInfo.ends <= now + 3 * 86400000,
  );
  const match = rows.find((x) => x.old.code === selected) ?? rows[0];
  if (!rows.length && !ends.length && !signals.length && !last) return null;
  const link =
    match &&
    proposedLink(
      match.row,
      data.products.map((p) => (p === match.old ? match.next : p)),
      match.old.code,
      now,
    );
  return (
    <section className="mb-3 stock-review">
      <h2>Kho cần xem lại</h2>
      {signals.length > 0 && (
        <details>
          <summary>Lượt bán tăng nhanh · {signals.length}</summary>
          <small>
            Ước tính mỗi 24 giờ từ ba lần ghi nhận trên nguồn. Đây là tín hiệu
            tham khảo.
          </small>
          {signals.map(({ p, pace }) => (
            <div className="py-2" key={p.code}>
              <b>
                {p.name} · {p.code}
              </b>
              <p>
                {Math.round(pace.before)} → {Math.round(pace.now)} lượt bán/ngày
              </p>
              <button className="accent" onClick={() => team(p.code)}>
                Mở phân công
              </button>
            </div>
          ))}
        </details>
      )}
      {ends.length > 0 && (
        <details>
          <summary>Ưu đãi hết hạn hoặc còn dưới 3 ngày · {ends.length}</summary>
          {ends.map((p) => (
            <div key={p.code} className="py-2">
              <b>
                {p.name} · {p.code}
              </b>
              <small>
                {purchase(p, now).expired ? "Đã hết hạn" : "Sắp hết hạn"} ·{" "}
                {deadline(p.shopeeInfo!.ends!)} (giờ Việt Nam)
              </small>
              <button className="accent" onClick={() => team(p.code)}>
                Mở phân công
              </button>
            </div>
          ))}
        </details>
      )}
      {last && (
        <button className="accent w-full" onClick={() => team(last)}>
          Phân công sau cập nhật · {last}
        </button>
      )}
      {watch && match && (
        <>
          <small>
            {rows.length} sản phẩm khác dữ liệu trong kho · Quét lúc{" "}
            {deadline(watch.at)} (giờ Việt Nam)
          </small>
          {rows.length > 1 && (
            <select
              aria-label="Chọn mã cần xem lại"
              value={match.old.code}
              onChange={(e) => {
                select(e.target.value);
                fail("");
              }}
            >
              {rows.map((x) => (
                <option key={x.old.code} value={x.old.code}>
                  {x.old.code} · {x.old.name}
                </option>
              ))}
            </select>
          )}
          <form
            className="grid grid-cols-1 gap-2 mt-3"
            key={match.old.code + ":" + watch.at}
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              try {
                const patch = applyReview(
                  data,
                  watch,
                  match.old.code,
                  Number(form.get("price")),
                  form.has("attach"),
                  Date.now(),
                );
                save(patch);
                mark(match.old.code);
                select("");
                fail("");
              } catch (err) {
                fail((err as Error).message);
              }
            }}
          >
            <div className="flex gap-3 items-center">
              <Photo p={match.row.p} />
              <div className="min-w-0 break-words">
                <b>
                  {match.old.name} · {match.old.code}
                </b>
                <small>
                  Trong kho · {match.old.price.toLocaleString("vi-VN")} ₫
                </small>
                <a href={match.row.p.url} target="_blank" rel="noreferrer">
                  Xem nguồn · {match.row.p.name}
                </a>
              </div>
            </div>
            <ul className="rounded-xl bg-teal-500/10 p-3 space-y-2">
              {match.changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            {match.max > match.min ? (
              <label>
                Giá đúng phân loại ({match.min.toLocaleString("vi-VN")} –{" "}
                {match.max.toLocaleString("vi-VN")} ₫)
                <input
                  name="price"
                  type="number"
                  inputMode="numeric"
                  min={match.min}
                  max={match.max}
                  required
                />
              </label>
            ) : (
              <input type="hidden" name="price" value={match.min} />
            )}
            {match.detach && (
              <p>
                Thay đổi điều kiện ưu đãi sẽ gỡ liên kết tiếp thị cũ. Bạn có thể
                gắn lại trong Marketing.
              </p>
            )}
            {link && !purchase(match.next, now).expired && (
              <>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all"
                >
                  Kiểm tra liên kết · {link.url}
                </a>
                <label>
                  <input type="checkbox" name="attach" /> Gắn liên kết Shopee
                  này ({link.rate}%). Tôi đã kiểm tra tài khoản nhận hoa hồng.
                </label>
              </>
            )}
            <small>
              Giữ mã, tên, ảnh và đánh giá thủ công. Nếu đổi giá, hạn hoặc liên
              kết, cần kiểm tra lại bản nháp và lịch đăng.
            </small>
            <label>
              <input type="checkbox" required /> Tôi đã đối chiếu đúng sản phẩm,
              phân loại và giá.
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary">Duyệt cập nhật kho</button>
            <button
              type="button"
              className="accent"
              onClick={() => team(match.old.code)}
            >
              Mở phân công · {match.old.code}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
