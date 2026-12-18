import { useEffect, useRef, useState } from "react";
import type { Product } from "./model";
import type { Candidate } from "./discovery";
import { review } from "./affiliate";
import { Photo } from "./Photo";

export function ShopeeReview({
  item,
  stock,
  close,
  approve,
}: {
  item: Candidate;
  stock: Product[];
  close: () => void;
  approve: (p: Product) => void;
}) {
  const { p, shopee } = item;
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, fail] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  if (!shopee) return null;
  const { max, offerLink, ends } = shopee;
  const range = max !== p.price;
  const proposal =
    offerLink && p.feedCommission != null
      ? review(
          [
            {
              code: p.code,
              network: "Shopee",
              url: offerLink,
              rate: String(p.feedCommission),
            },
          ],
          [...stock, p],
        )[0]
      : undefined;
  return (
    <dialog ref={dialog} onCancel={close} className="offer-review">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (ends && ends <= Date.now())
            return fail("Ưu đãi đã hết hạn. Hãy tìm lại.");
          const data = new FormData(event.currentTarget);
          const price = Number(data.get("price"));
          if (!Number.isSafeInteger(price) || price < p.price || price > max)
            return fail("Kiểm tra giá của phiên bản đã chọn.");
          const linked = data.has("attach")
            ? proposal?.product?.affiliate
            : undefined;
          approve({ ...p, price, affiliate: linked });
        }}
      >
        <h2>Duyệt sản phẩm Shopee</h2>
        <div className="with-photo">
          <Photo p={p} compact />
          <div>
            <b>{p.name}</b>
            <small>
              {p.seller} · {p.code}
            </small>
          </div>
        </div>
        <a href={p.url} target="_blank" rel="noreferrer">
          Đối chiếu sản phẩm gốc ↗
        </a>
        <label>
          Giá phiên bản muốn bán (₫)
          <input
            required
            type="number"
            name="price"
            inputMode="numeric"
            min={p.price}
            max={max}
            readOnly={!range}
            defaultValue={range ? "" : p.price}
          />
          {range && (
            <small>
              Từ {p.price.toLocaleString("vi-VN")} đến{" "}
              {max.toLocaleString("vi-VN")} ₫. Kiểm tra giá thực tế trước khi
              lưu.
            </small>
          )}
        </label>
        <small>
          {p.feedCommission == null
            ? "Chưa rõ hoa hồng"
            : "Hoa hồng tối đa " +
              p.feedCommission.toLocaleString("vi-VN", {
                maximumFractionDigits: 6,
              }) +
              "%"}
          {ends ? " · Hết hạn " + new Date(ends).toLocaleString("vi-VN") : ""}
        </small>
        {proposal?.product ? (
          <div>
            <a href={offerLink} target="_blank" rel="noreferrer">
              Kiểm tra liên kết tiếp thị ↗
            </a>
            <small className="break-all">{offerLink}</small>
            <label>
              <input type="checkbox" name="attach" /> Tôi đã kiểm tra đúng sản
              phẩm và tài khoản của mình. Gắn liên kết tiếp thị này.
            </label>
          </div>
        ) : (
          <small>
            {proposal?.error ||
              "Chưa có đủ thông tin để gắn liên kết tiếp thị."}
          </small>
        )}
        <small>Nếu chưa xác nhận, kho chỉ lưu liên kết sản phẩm gốc.</small>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button type="button" onClick={close}>
            Hủy
          </button>
          <button className="primary">Xác nhận lưu kho</button>
        </div>
      </form>
    </dialog>
  );
}
