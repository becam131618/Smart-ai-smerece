import { offerFormats, type Prepare } from "./offerDraft";
import { OfferDraftActions } from "./OfferDraftActions";
import { estimate, evidence } from "./shopeeAnalysis";
import { useEffect, useRef, useState } from "react";
import type { Product } from "./model";
import type { Candidate } from "./discovery";
import { review } from "./affiliate";
import { Photo } from "./Photo";

export function ShopeeReview({
  preview,
  prepare,
  item,
  stock,
  close,
  approve,
  maxPrice,
}: {
  preview: (p: Product) => void;
  prepare: Prepare;
  item: Candidate;
  stock: Product[];
  close: () => void;
  maxPrice?: number;
  approve: (p: Product, openTeam: boolean) => void;
}) {
  const { p, shopee } = item;
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, fail] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const range = shopee?.max !== p.price;
  const [quoted, quote] = useState<number>(range ? 0 : p.price);
  if (!shopee) return null;
  const { max, offerLink, ends } = shopee;
  const amount = estimate(quoted, p.feedCommission);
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
          const variant = String(data.get("variant") ?? "").trim();
          if (!Number.isSafeInteger(price) || price < p.price || price > max)
            return fail("Kiểm tra giá của phiên bản đã chọn.");
          const linked = data.has("attach")
            ? proposal?.product?.affiliate
            : undefined;
          if (maxPrice != null && price > maxPrice)
            return fail("Giá đã chọn vượt ngân sách tìm hàng.");
          const checked = {
            ...p,
            name: variant ? p.name + " · " + variant : p.name,
            price,
            affiliate: linked,
            shopeeInfo: evidence(item, Date.now()),
          };
          const action = (
            event.nativeEvent as SubmitEvent
          ).submitter?.getAttribute("value");
          if (action === "preview") return preview(checked);
          const format = offerFormats.find((f) => f === action);
          if (format) return prepare(checked, format);
          approve(checked, action === "team");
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
          Phân loại đã kiểm tra (tùy chọn)
          <input
            name="variant"
            placeholder="Ví dụ: màu đen, bản 128 GB"
            maxLength={90}
          />
          <small>
            Nếu điền, phân loại được thêm vào tên trong kho. Link nguồn có thể
            mở trang chung của sản phẩm.
          </small>
        </label>
        <label>
          Giá phiên bản muốn bán (₫)
          <input
            required
            type="number"
            name="price"
            inputMode="numeric"
            min={p.price}
            max={Math.min(maxPrice ?? max, max)}
            onChange={(e) => quote(Number(e.target.value))}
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
        {maxPrice != null && maxPrice < max && (
          <small>Giá theo yêu cầu ≤ {maxPrice.toLocaleString("vi-VN")} ₫</small>
        )}
        {amount != null &&
          quoted >= p.price &&
          quoted <= Math.min(maxPrice ?? max, max) && (
            <div className="team-result">
              <b>
                Ước tính theo giá đã chọn · {amount.toLocaleString("vi-VN")} ₫
              </b>
              <small>
                Áp dụng tỷ lệ tối đa, chưa tính giới hạn và điều kiện của sàn.
              </small>
            </div>
          )}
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
        <button className="accent w-full" value="preview">
          Xem trước chiến dịch
        </button>
        <OfferDraftActions />
        <button className="accent w-full" value="team">
          Lưu kho và mở phân công 7 nhân viên
        </button>
      </form>
    </dialog>
  );
}
