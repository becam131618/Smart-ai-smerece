import {
  CircleAlert,
  CircleCheck,
  CirclePlus,
  RefreshCw,
  Folder,
} from "lucide-react";
import { feedMarkets, type Feed, type Market } from "./marketFeeds";
import type { Product } from "./model";
import { sourceOverview, type Results } from "./sourceOverview";

export function SourceOverview({
  feeds,
  stock,
  market,
  results,
  select,
  checkAll,
  checking,
  growth,
}: {
  feeds: Feed[];
  stock: Product[];
  market: Market;
  results: Results;
  select: (name: Market) => void;
  checkAll: () => void;
  checking: boolean;
  growth: () => void;
}) {
  const now = Date.now();
  const rows = feedMarkets.map((name) => {
    const feed = feeds.find((f) => f.market === name);
    return { name, feed, ...sourceOverview(feed, results[name], stock, now) };
  });
  const selected = rows.find((r) => r.name === market)!;
  const checked = rows.filter((r) => r.at != null);
  const failed = rows.filter((r) => r.failed).length;
  return (
    <>
      <b>1. Trung tâm nguồn hàng</b>
      <small>
        Dấu ✓ cho biết đã lưu danh mục. Việc kiểm tra chỉ đọc tệp và URL, không
        xác nhận đăng nhập hay quyền Affiliate.
      </small>
      <div className="grid grid-cols-2 gap-2">
        {rows.map((r) => {
          const Icon = !r.feed
            ? CirclePlus
            : r.failed || r.active === 0
              ? CircleAlert
              : r.at
                ? CircleCheck
                : Folder;
          return (
            <button
              key={r.name}
              type="button"
              className="source-card"
              aria-pressed={market === r.name}
              onClick={() => select(r.name)}
            >
              <strong>
                {r.name}
                {r.feed ? " ✓" : ""}
              </strong>
              <span>
                <Icon size={15} className="shrink-0" />
                {r.label}
              </span>
              {r.at != null && (
                <span>
                  {r.active} hợp lệ · {r.outside} ngoài kho
                </span>
              )}
            </button>
          );
        })}
      </div>
      {feeds.length > 0 && (
        <button
          className="primary w-full min-h-11"
          type="button"
          onClick={checkAll}
        >
          <RefreshCw size={16} className={checking ? "animate-spin" : ""} />
          {checking ? "Đang kiểm tra…" : "Kiểm tra tất cả nguồn đã lưu"}
        </button>
      )}
      <div aria-live="polite" className="grid gap-1">
        {(checked.length > 0 || failed > 0) && (
          <small>
            Đọc được {checked.length}/{feeds.length} nguồn đã lưu · {failed} lỗi
          </small>
        )}
        <b>
          {selected.name} · {selected.label}
        </b>
        {selected.at != null && (
          <small>
            Kiểm tra lúc {new Date(selected.at).toLocaleString("vi-VN")}. Trong{" "}
            {selected.outside} mục ngoài kho, {selected.rates} có hoa hồng dương
            và {selected.weekly} có sẵn số bán hai tuần gần đây.
          </small>
        )}
        <small>{selected.guide}</small>
      </div>
      {!!selected.weekly && (
        <button className="accent min-h-11" type="button" onClick={growth}>
          Tìm hàng tăng lượt bán trên {market}
        </button>
      )}
    </>
  );
}
