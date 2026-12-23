import { useState, type ComponentProps } from "react";
import { MarketResults } from "./MarketResults";
import {
  feedReport,
  selectOffers,
  type Scans,
  type Segment,
} from "./feedReport";
import type { Market } from "./marketFeeds";

export function FeedReport({
  scans,
  pages = [],
  setup,
  ...props
}: ComponentProps<typeof MarketResults> & {
  scans: Scans;
  pages?: Market[];
  setup: (market: Market) => void;
}) {
  const [market, pick] = useState<Market>();
  const [segment, filter] = useState<Segment>("all");
  const summary = feedReport(scans, props.rows);
  const visible = selectOffers(props.rows, market, segment);
  return (
    <>
      <div className="feed-report">
        <h3>Đối chiếu nguồn hàng</h3>
        <small>
          Chạm tên sàn để lọc. Số mới đã loại hàng trong kho và áp dụng yêu cầu
          tìm kiếm.
        </small>
        {!scans.length && (
          <p>
            Chưa lưu danh mục cho sàn này. Mở Danh mục theo sàn để thêm nguồn.
          </p>
        )}
        {summary.map((s) => (
          <div key={s.market} className="feed-line">
            {s.available === null ? (
              <div>
                <b>{s.market} · Không đọc được</b>
                <button
                  className="accent w-full"
                  onClick={() => setup(s.market)}
                >
                  Kiểm tra lại nguồn {s.market} →
                </button>
              </div>
            ) : (
              <button
                className="w-full text-left"
                aria-pressed={market === s.market}
                onClick={() => pick(market === s.market ? undefined : s.market)}
              >
                <span className="grow min-w-0">
                  <b>
                    {s.market} · {s.found} mới
                  </b>
                  <small>
                    {s.live
                      ? "URL vừa đọc"
                      : "Tệp ngày " +
                        new Date(s.savedAt).toLocaleDateString("vi-VN")}{" "}
                    · {s.available} hợp lệ
                  </small>
                  <small>
                    Hoa hồng dương · {s.rates} mục, trong đó {s.rising} tăng
                    lượt bán
                  </small>
                </span>
              </button>
            )}
          </div>
        ))}
        {pages.map((name) => (
          <div key={name} className="feed-line">
            <button
              className="w-full text-left min-h-11"
              aria-pressed={market === name}
              onClick={() => pick(market === name ? undefined : name)}
            >
              <span>
                <b>
                  {name} · {selectOffers(props.rows, name, "all").length} mới
                </b>
                <small>Trang công khai · Chưa xác minh hoa hồng</small>
              </span>
            </button>
          </div>
        ))}
        {props.rows.length > 0 && (
          <>
            <label>
              Lọc sản phẩm
              <select
                value={segment}
                onChange={(e) => filter(e.target.value as Segment)}
              >
                <option value="all">Tất cả phù hợp</option>
                <option value="rates">Có hoa hồng dương</option>
                <option value="rising">Bán tăng + hoa hồng</option>
              </select>
            </label>
            <small>
              So sánh hai tuần bán hàng liên tiếp. Tỷ lệ từ nguồn chưa xác nhận
              quyền nhận hoa hồng.
            </small>
            {!visible.length && (
              <p>
                Không có sản phẩm khớp bộ lọc này. Bỏ lọc để xem các lựa chọn
                khác.
              </p>
            )}
            <div className="row">
              <b>
                {market ?? "Các sàn"} · {visible.length} kết quả
              </b>
              {(market || segment !== "all") && (
                <button
                  className="accent"
                  onClick={() => {
                    pick(undefined);
                    filter("all");
                  }}
                >
                  Bỏ lọc
                </button>
              )}
            </div>
          </>
        )}
      </div>
      <MarketResults {...props} rows={visible} key={String(market) + segment} />
    </>
  );
}
