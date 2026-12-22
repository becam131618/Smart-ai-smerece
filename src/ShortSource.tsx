import { useState } from "react";
import type { Product } from "./model";
import type { PublicMarket } from "./publicMarket";
import type { Feed } from "./marketFeeds";
import { archiveDetail, matchSavedOffer, matchShortOffer } from "./shortSource";
import { Photo } from "./Photo";
import { money } from "./services";

export function ShortSource({
  market,
  short,
  archive,
  catalog,
  disabled,
  feed,
  reset,
}: {
  market: PublicMarket;
  short: string;
  disabled?: boolean;
  feed?: Feed;
  reset?: () => void;
  archive: (file: File, p: Product) => Promise<void>;
  catalog?: (file: File | undefined, p: Product) => Promise<void>;
}) {
  const [preview, setPreview] = useState<{
    p: Product;
    file?: File;
    catalog: boolean;
  }>();
  const [busy, run] = useState(false);
  const [error, tell] = useState("");
  function saved() {
    if (market !== "Shopee" || !feed || !("items" in feed)) return;
    try {
      return matchSavedOffer(feed.items, short, Date.now());
    } catch {
      return;
    }
  }
  const item = !busy && !error && !preview ? saved() : undefined;
  const selected =
    preview ?? (item ? { p: item, catalog: true, file: undefined } : undefined);
  async function load(file: File) {
    reset?.();
    run(true);
    tell("");
    setPreview(undefined);
    try {
      const feed =
        !!catalog && market === "Shopee" && /\.(csv|json)$/i.test(file.name);
      if (feed && file.size > 5000000) throw Error("Tệp danh mục tối đa 5 MB.");
      const p = feed
        ? matchShortOffer(await file.text(), short, Date.now())
        : await archiveDetail(file, market);
      setPreview({ p, file, catalog: feed });
    } catch (e) {
      tell(
        e instanceof Error && !(e instanceof SyntaxError) && e.name === "Error"
          ? e.message
          : "Không đọc được sản phẩm. Kiểm tra đúng sàn và định dạng tệp.",
      );
    } finally {
      run(false);
    }
  }
  const allowFeed = market === "Shopee" && !!catalog;
  return (
    <div className="grid grid-cols-1 gap-2 min-w-0">
      <small>
        Mở trang chi tiết trong Safari, chờ tải ảnh và giá, chọn Chia sẻ → Tùy
        chọn → Bản lưu web → Lưu vào Tệp.
      </small>
      {allowFeed && (
        <small>
          Hoặc chọn danh mục Shopee CSV/JSON có liên kết này trong Offer Link
          hoặc Affiliate Link.
        </small>
      )}
      <label>
        Chọn tệp nguồn {market}
        <input
          type="file"
          disabled={disabled || busy}
          accept={
            allowFeed
              ? ".webarchive,.html,.htm,.csv,.json"
              : ".webarchive,.html,.htm"
          }
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }}
        />
      </label>
      <small>Tệp được đọc trên thiết bị. Ảnh tải từ nguồn sản phẩm.</small>
      {busy && <small>Đang đọc tệp…</small>}
      {error && <p role="alert">{error}</p>}
      {selected && (
        <div className="grid gap-2 min-w-0 break-words">
          {item && feed && (
            <b>
              Khớp danh mục đã lưu ngày{" "}
              {new Date(feed.at).toLocaleDateString("vi-VN")}
            </b>
          )}
          <div className="with-photo">
            <Photo p={selected.p} compact />
            <div>
              <b>{selected.p.name}</b>
              <small>
                {selected.p.code} · {money(selected.p)}
              </small>
            </div>
          </div>
          <small>
            {selected.catalog
              ? "Khớp tên miền và đường dẫn trong tệp, bỏ tham số theo dõi."
              : "Mã lấy từ trang đã lưu."}{" "}
            Chưa xác minh đích của liên kết rút gọn hay quyền hưởng hoa hồng.
            Hãy đối chiếu trước khi tiếp tục.
          </small>
          <a href={selected.p.url} target="_blank" rel="noreferrer">
            Xem trang gốc theo mã ↗
          </a>
          <button
            type="button"
            className="primary w-full"
            disabled={busy || disabled}
            onClick={async () => {
              tell("");
              run(true);
              try {
                if (selected.catalog && catalog)
                  await catalog(selected.file, selected.p);
                else if (selected.file)
                  await archive(selected.file, selected.p);
              } catch (e) {
                tell(e instanceof Error ? e.message : "Không đọc được tệp.");
              } finally {
                run(false);
              }
            }}
          >
            Đúng sản phẩm · Xem phân tích
          </button>
        </div>
      )}
    </div>
  );
}
