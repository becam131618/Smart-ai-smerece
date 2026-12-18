import { useState } from "react";
import { Store, ExternalLink } from "lucide-react";
import { shopping } from "./platforms";
import {
  connectFeed,
  feedMarkets,
  storeFeeds,
  type Market,
  type Feed,
} from "./marketFeeds";

export function MarketHub({
  feeds,
  disabled,
  change,
  search,
}: {
  feeds: Feed[];
  disabled: boolean;
  change: (next: Feed[]) => void;
  search: () => void;
}) {
  const [market, pick] = useState<Market>("Shopee");
  const [busy, run] = useState(false);
  const [message, tell] = useState("");
  const [link, setLink] = useState("");
  const [mode, choose] = useState("file");
  const current = feeds.find((f) => f.market === market);
  const platform = shopping.find((s) => s.name === market)!;
  async function update(input?: File | string) {
    if (
      current &&
      !confirm(
        (input ? "Thay" : "Gỡ") +
          " nguồn " +
          market +
          " đã lưu? Sản phẩm trong kho vẫn được giữ.",
      )
    )
      return;
    run(true);
    tell("");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const rest = feeds.filter((f) => f.market !== market);
      const feed = input
        ? await connectFeed(market, input, ctrl.signal)
        : undefined;
      const next = feed ? [...rest, feed] : rest;
      await storeFeeds(next);
      change(next);
      setLink("");
      tell(
        feed
          ? "Đã lưu nguồn " +
              market +
              ". Chọn Tìm trong nguồn đã lưu để xem kết quả."
          : "Đã gỡ nguồn " + market + ".",
      );
    } catch (err) {
      tell(
        (ctrl.signal.aborted
          ? "Quá thời gian chờ."
          : err instanceof TypeError
            ? "Không tải được danh mục. Kiểm tra quyền đọc và CORS."
            : err instanceof SyntaxError
              ? "Kiểm tra định dạng JSON."
              : err instanceof Error
                ? err.message
                : "Không lưu được nguồn.") +
          (current ? " Vẫn giữ nguồn cũ." : ""),
      );
    } finally {
      clearTimeout(timer);
      run(false);
    }
  }
  return (
    <details
      className="finder-help scroll-mt-20"
      id="nguon-san"
      open={location.hash === "#nguon-san" || undefined}
    >
      <summary>
        <Store /> Danh mục theo sàn · {feeds.length}/4
      </summary>
      <fieldset disabled={busy || disabled} className="min-w-0 grid gap-3 mt-3">
        <div className="grid grid-cols-2 gap-2">
          {feedMarkets.map((name) => (
            <button
              key={name}
              className={market === name ? "primary" : "accent"}
              aria-pressed={name === market}
              onClick={() => {
                pick(name);
                setLink("");
                tell("");
              }}
            >
              {name}
              {feeds.some((f) => f.market === name) ? " ✓" : ""}
            </button>
          ))}
        </div>
        <a href={platform.url} target="_blank" rel="noreferrer">
          Mở {market} <ExternalLink />
        </a>
        <small>
          {market === "Shopee"
            ? "API Shopee cần thiết lập riêng trong Shopee Affiliate."
            : "Chưa kết nối API tài khoản."}{" "}
          Đăng nhập trên trang của sàn. Chỉ dùng danh mục bạn có quyền đọc. Ảnh
          tải từ nguồn.
        </small>
        {current && (
          <div className="team-result break-words">
            <b>
              {"url" in current
                ? "URL · " + new URL(current.url).hostname
                : "Tệp trên thiết bị"}
            </b>
            <small>
              {current.count} mục lúc lưu ·{" "}
              {new Date(current.at).toLocaleString("vi-VN")}
            </small>
            <button className="accent" onClick={() => void update()}>
              Gỡ nguồn {market}
            </button>
          </div>
        )}
        <label>
          Cách nhập danh mục
          <select
            value={mode}
            onChange={(e) => {
              choose(e.target.value);
              tell("");
            }}
          >
            <option value="file">Tệp CSV hoặc JSON trên điện thoại</option>
            <option value="url">URL công khai, đọc lại khi tìm</option>
          </select>
        </label>
        <small>
          Cần mã, tên, giá đồng, link sản phẩm đầy đủ và URL ảnh HTTPS. Tối đa
          1.000 dòng, 5 MB. Link tiếp thị được kiểm tra riêng.
        </small>
        <a
          download={"danh-muc-" + market + ".csv"}
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              "\uFEFFMã sản phẩm,Tên sản phẩm,Giá bán,Ngành hàng,Nhà bán,Hoa hồng,Link sản phẩm,Ảnh sản phẩm,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\r\n",
            )
          }
        >
          Tải mẫu CSV cho {market}
        </a>
        {mode === "file" ? (
          <label>
            Chọn tệp {market}
            <input
              className="block w-full min-w-0"
              type="file"
              accept=".csv,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void update(f);
              }}
            />
          </label>
        ) : (
          <>
            <label>
              URL danh mục {market}
              <input
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value.trim())}
                placeholder="https://…"
              />
            </label>
            <small>
              Dùng CSV, JSON hoặc Google Sheets công khai cho phép trình duyệt
              đọc. Không dán khóa API, mật khẩu hoặc liên kết riêng tư.
            </small>
            <button
              className="primary"
              disabled={!link}
              onClick={() => void update(link)}
            >
              Kiểm tra và lưu URL
            </button>
          </>
        )}
        {feeds.some((f) => "url" in f) && (
          <small>
            Để quét mỗi ngày, mở <a href="#san-moi">Săn hàng mỗi ngày</a> →
            Thiết lập hoặc Chỉnh → Các URL đã lưu theo sàn.
          </small>
        )}
        {feeds.length > 0 && (
          <button className="primary" onClick={search}>
            Tìm trong nguồn đã lưu
          </button>
        )}
      </fieldset>
      {busy ? (
        <p role="status">Đang kiểm tra danh mục…</p>
      ) : (
        message && <p role="status">{message}</p>
      )}
    </details>
  );
}
