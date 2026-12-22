import { SourceReadError } from "./sourceFailure";
import { useState } from "react";
import type { Draft, Product } from "./model";
import { draftCheck, draftMarket } from "./draftCheck";
import { publicBatch, type PublicBatch } from "./publicMarket";
import { identify } from "./marketIdentity";
import { money } from "./services";
import { deadline } from "./stockReview";

type Props = { p: Product; d: Draft; label: string; approve: () => void };
export function DraftApproval(props: Props) {
  const { p, d } = props;
  return (
    <Review
      key={JSON.stringify([
        p.code,
        p.price,
        p.name,
        p.seller,
        p.url,
        p.shopeeInfo?.ends,
        d.id,
        d.updated,
      ])}
      {...props}
    />
  );
}
function Review({ p, d, label, approve }: Props) {
  const [batch, set] = useState<PublicBatch>();
  const [busy, run] = useState(false);
  const [error, tell] = useState("");
  const [checked, confirm] = useState<number>();
  const market = draftMarket(p);
  const issue = draftCheck(p, d, Date.now(), batch);
  const row = batch?.rows[0];
  const until = row?.publicTerms?.validUntil;
  async function read(file?: File) {
    if (!market) return;
    run(true);
    tell("");
    confirm(undefined);
    try {
      set(await publicBatch(market, "", file, undefined, p.url));
    } catch (e) {
      tell(
        "Không đọc được đúng sản phẩm. " +
          (e instanceof SourceReadError
            ? e.message
            : "Thử bản lưu Safari mới hoặc tự kiểm tra trên sàn.") +
          " Kết quả đã đọc trước đó vẫn được giữ.",
      );
    } finally {
      run(false);
    }
  }
  function submit() {
    const reason = draftCheck(p, d, Date.now(), batch);
    if (reason) return tell(reason);
    if (
      market &&
      (!checked || Date.now() - checked > 300000 || Date.now() < checked)
    ) {
      confirm(undefined);
      tell("Xác nhận đã quá 5 phút. Hãy kiểm tra lại ngay trước khi duyệt.");
      return;
    }
    approve();
  }
  return (
    <div className={market ? "grid w-full min-w-0 gap-3 text-left" : ""}>
      {market && (
        <>
          <b>Kiểm tra trước khi duyệt · {market}</b>
          <small>
            {p.name} · Giá kho {money(p)}{" "}
            {p.shopeeInfo?.ends != null
              ? " · Hết ưu đãi " + deadline(p.shopeeInfo.ends)
              : " · Chưa rõ hạn ưu đãi"}
          </small>
          <a target="_blank" rel="noreferrer" href={p.url}>
            Mở sản phẩm gốc ↗
          </a>
          {!batch && (
            <small>
              Chưa đọc nguồn. Nếu sàn chặn truy cập, hãy mở trang gốc để tự đối
              chiếu.
            </small>
          )}
          {identify(p.url).code && (
            <>
              <button
                className="accent min-h-11"
                disabled={busy}
                type="button"
                onClick={() => read()}
              >
                {busy ? "Đang đọc nguồn…" : "Đọc lại trang sản phẩm"}
              </button>
              <label className="min-w-0">
                Hoặc chọn bản lưu Safari mới
                <input
                  type="file"
                  disabled={busy}
                  accept=".html,.htm,.webarchive"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void read(file);
                  }}
                />
              </label>
            </>
          )}
          {batch && (
            <small role="status">
              {batch.source}
              {row && (
                <>
                  {" "}
                  · Giá nguồn {money(row.p)} ·{" "}
                  {row.publicTerms?.inStock
                    ? "Nguồn ghi còn hàng"
                    : "Chưa xác nhận tồn kho"}{" "}
                  ·{" "}
                  {until != null
                    ? "Giá hết hiệu lực " + deadline(until)
                    : "Chưa rõ hạn giá"}
                </>
              )}
            </small>
          )}
          {!issue && (
            <label className="flex items-center gap-2 min-h-11">
              <input
                type="checkbox"
                className="shrink-0"
                checked={!!checked}
                disabled={busy}
                onChange={(e) => {
                  tell("");
                  confirm(e.target.checked ? Date.now() : undefined);
                }}
              />
              Tôi đã kiểm tra trên sàn đúng phân loại, giá, còn hàng và điều
              kiện ưu đãi
            </label>
          )}
        </>
      )}
      {(error || issue) && (
        <div role="alert">
          {error && <p>{error}</p>}
          {issue && <p>{issue}</p>}
        </div>
      )}
      <button
        type="button"
        className="primary w-full min-h-11"
        disabled={busy || !!issue || (!!market && !checked)}
        onClick={submit}
      >
        {label}
      </button>
    </div>
  );
}
