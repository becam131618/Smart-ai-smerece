import { useState } from "react";
import { eligibleShopee, firstOffer } from "./firstOffer";
import { purchase, type Props, type Product } from "./model";
import { offerFormats } from "./offerDraft";
import { Photo } from "./Photo";
import { money } from "./services";
import { estimate } from "./shopeeAnalysis";
import { current } from "./content";

export type Beginner = Props & { openDraft: (id: string) => void };
export type Selection = { code: string; pick: (code: string) => void };
type Input = Beginner & { stage: string };
export function ShopeeFirst(props: Input & Selection) {
  const rows = props.data.products.filter(eligibleShopee);
  const { code, pick } = props;
  const p = rows.find((x) => x.code === code) ?? rows[0];
  return (
    <div id="first-offer" className="scroll-mt-20 mt-4 grid gap-3 min-w-0">
      <b>3. Kiểm tra hoa hồng và soạn bài</b>
      {!p ? (
        <small>
          Chưa có sản phẩm Shopee đủ thông tin. Chọn một kết quả ở bước 2, kiểm
          tra ảnh, giá và phân loại rồi duyệt vào kho. Dùng đường dẫn đầy đủ để
          xác định đúng mã shop và sản phẩm.
        </small>
      ) : (
        <>
          <label>
            Sản phẩm Shopee trong kho
            <select value={p.code} onChange={(e) => pick(e.target.value)}>
              {rows.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.code} · {x.name}
                </option>
              ))}
            </select>
          </label>
          <ComposeForm {...props} p={p} key={p.code + props.stage} />
        </>
      )}
    </div>
  );
}
function ComposeForm({
  data,
  save,
  stage,
  openDraft,
  p,
}: Input & { p: Product }) {
  const { affiliate, expired } = purchase(p);
  const approved = stage === "Đã được duyệt";
  const [attach, setAttach] = useState(!!affiliate);
  const [rate, setRate] = useState(
    String(affiliate?.rate ?? p.feedCommission ?? ""),
  );
  const [link, setLink] = useState(affiliate?.url ?? "");
  const [error, fail] = useState("");
  const [format, choose] = useState<(typeof offerFormats)[number]>(
    offerFormats[0],
  );
  const value = Number(rate.replace(",", ".").replace(/%$/, ""));
  const amount =
    /^\d+([.,]\d+)?%?$/.test(rate) && value <= 100
      ? estimate(p.price, value)
      : undefined;
  const existing = data.drafts.find(
    (d) => d.format === format && current(d, p),
  );
  return (
    <form
      className="grid gap-3 min-w-0"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
          const patch = firstOffer(
            data,
            p.code,
            format,
            attach
              ? { url: link, rate, stage, confirmed: form.has("verified") }
              : undefined,
            Date.now(),
          );
          if (
            affiliate &&
            (affiliate.url !==
              patch.products.find((x) => x.code === p.code)?.affiliate?.url ||
              affiliate.rate !== value) &&
            !confirm(
              "Thay liên kết hoặc tỷ lệ đã lưu của " +
                p.code +
                "? Kiểm tra lại các bài cũ.",
            )
          )
            return;
          save(patch);
          openDraft(patch.drafts[0].id);
        } catch (err) {
          fail((err as Error).message);
        }
      }}
    >
      <div className="with-photo">
        <Photo p={p} />
        <div className="min-w-0 break-words">
          <b>{p.name}</b>
          <small>
            {money(p)} · {p.code}
          </small>
          <a href={p.url} target="_blank" rel="noreferrer">
            Đối chiếu sản phẩm ↗
          </a>
        </div>
      </div>
      {expired ? (
        <p>Ưu đãi đã hết hạn. Cập nhật nguồn để tiếp thị lại.</p>
      ) : !approved ? (
        <small>
          Hồ sơ tự ghi nhận · {stage}. Sau khi Shopee chấp thuận, cập nhật bước
          1 để gắn liên kết.
        </small>
      ) : (
        !affiliate && (
          <label>
            <input
              type="checkbox"
              checked={attach}
              onChange={(e) => {
                setAttach(e.target.checked);
                fail("");
              }}
            />{" "}
            Gắn liên kết Shopee Affiliate
          </label>
        )
      )}
      {attach && approved && !expired ? (
        <>
          <a
            href="https://affiliate.shopee.vn/offer/product_offer"
            target="_blank"
            rel="noreferrer"
          >
            Mở ưu đãi để lấy liên kết ↗
          </a>
          <label>
            Liên kết tiếp thị Shopee
            <input
              type="url"
              required
              value={link}
              placeholder="https://…"
              onChange={(e) => {
                setLink(e.target.value);
                fail("");
              }}
            />
          </label>
          <label>
            Hoa hồng Shopee (%)
            <input
              required
              inputMode="decimal"
              value={rate}
              onChange={(e) => {
                setRate(e.target.value);
                fail("");
              }}
            />
          </label>
          {amount != null && (
            <small>
              Ước tính {amount.toLocaleString("vi-VN")} ₫ mỗi sản phẩm trước
              giới hạn và điều kiện của sàn. Chưa ghi nhận thu nhập.
            </small>
          )}
          <label key={link + "|" + rate}>
            <input type="checkbox" name="verified" required /> Tôi đã kiểm tra
            đúng sản phẩm, phân loại, tỷ lệ và tài khoản nhận hoa hồng trên
            Shopee.
          </label>
          <small>
            Ứng dụng không xác minh được đích của link rút gọn hay quyền hưởng
            hoa hồng.
          </small>
        </>
      ) : (
        !attach && <small>Bản nháp dùng liên kết gốc. Chưa gắn tiếp thị.</small>
      )}
      <label>
        Định dạng bài đầu tiên
        <select
          value={format}
          onChange={(e) => choose(offerFormats[e.target.selectedIndex])}
        >
          {offerFormats.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      {(!attach || (approved && !expired)) && (
        <button className="primary">
          {attach ? "Lưu liên kết và tạo bản nháp" : "Soạn với liên kết gốc"}
        </button>
      )}
      {existing && (
        <button
          type="button"
          className="accent"
          onClick={() => openDraft(existing.id)}
        >
          Mở lại bản nháp khớp sản phẩm
        </button>
      )}
    </form>
  );
}
