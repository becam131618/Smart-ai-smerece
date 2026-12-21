import { PublicTrial, type Trial } from "./PublicTrial";
import { forgetCheck, rememberChecks } from "./sourceBrief";
import { SourceOverview } from "./SourceOverview";
import { checkSources, type Results } from "./sourceOverview";
import { Registration } from "./AffiliateStart";
import { FeedPreview } from "./FeedPreview";
import { startTracking } from "./sourceCheck";
import { loadWatch, saveWatch } from "./watch";
import type { Product } from "./model";
import { useState } from "react";
import { Store, ExternalLink } from "lucide-react";
import { shopping } from "./platforms";
import { inspectFeed, storeFeeds, type Market, type Feed } from "./marketFeeds";

export function MarketHub({
  suggestedTerm,
  trial,
  initial,
  feeds,
  stock,
  disabled,
  change,
  search,
  growth,
}: {
  suggestedTerm?: string;
  trial: Trial;
  initial: Market;
  feeds: Feed[];
  stock: Product[];
  disabled: boolean;
  change: (next: Feed[]) => void;
  growth: (market: Market) => void;
  search: (market?: Market) => void;
}) {
  const [results, setResults] = useState<Results>({});
  const [checking, setChecking] = useState(false);
  const [market, pick] = useState<Market>(initial);
  const result = results[market];
  const checked = result && "items" in result ? result : undefined;
  async function verify(list: Feed[]) {
    run(true);
    setChecking(true);
    tell("");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const next = await checkSources(list, ctrl.signal);
      rememberChecks(list, next, Date.now());
      setResults((old) => ({ ...old, ...next }));
      const failed = list.filter(
        (f) => next[f.market] && "error" in next[f.market]!,
      );
      if (failed.length)
        tell(
          "Không đọc được " +
            failed.map((f) => f.market).join(", ") +
            ". Vẫn giữ nguồn cũ.",
        );
    } finally {
      clearTimeout(timer);
      setChecking(false);
      run(false);
    }
  }
  async function track() {
    if (!checked) return;
    run(true);
    tell("");
    try {
      const old = await loadWatch();
      if (
        old &&
        !confirm(
          "Thay danh sách theo dõi hiện tại bằng nguồn " +
            market +
            "? Sản phẩm trong kho vẫn được giữ.",
        )
      )
        return;
      await saveWatch(startTracking(checked, old, Date.now()));
      location.hash = "#san-moi";
    } catch (e) {
      tell(e instanceof Error ? e.message : "Không lưu được theo dõi.");
    } finally {
      run(false);
    }
  }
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
      const result = input
        ? await inspectFeed(market, input, ctrl.signal)
        : undefined;
      const feed = result?.feed;
      const next = feed ? [...rest, feed] : rest;
      await storeFeeds(next);
      if (feed && result)
        rememberChecks([feed], { [market]: result }, result.at);
      if (!feed) forgetCheck(market);
      change(next);
      setResults((old) => ({ ...old, [market]: result }));
      setLink("");
      tell(
        feed
          ? "Đã lưu nguồn " + market + ". Xem kết quả kiểm tra bên trên."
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
        <SourceOverview
          feeds={feeds}
          stock={stock}
          market={market}
          results={results}
          checking={checking}
          checkAll={() => void verify(feeds)}
          growth={() => growth(market)}
          select={(name) => {
            pick(name);
            choose("file");
            setLink("");
            tell("");
          }}
        />
        {(market === "Shopee" || market === "Lazada") && (
          <PublicTrial
            initialTerm={suggestedTerm}
            key={"trial-" + market}
            market={market}
            trial={trial}
          />
        )}
        <a href={platform.url} target="_blank" rel="noreferrer">
          Mở {market} để đăng nhập khi cần <ExternalLink />
        </a>
        <Registration name={market} key={market} />
        <small>
          {market === "Shopee"
            ? "API Shopee cần thiết lập riêng trong Shopee Affiliate."
            : "Chưa kết nối API tài khoản."}{" "}
          Đăng nhập trên trang của sàn. Chỉ dùng danh mục bạn có quyền đọc. Ảnh
          tải từ nguồn.
        </small>
        {market === "Shopee" && (
          <div className="grid gap-2">
            <a href="#shopee-affiliate">
              Hồ sơ, quét trang Safari và API Shopee →
            </a>
            <small>
              Chưa có danh mục? Mở hướng dẫn trên để tìm chủ đề hoặc đọc trang
              Shopee đã lưu. Đăng nhập chưa cấp quyền đọc dữ liệu cho ứng dụng.
            </small>
          </div>
        )}
        <b>
          2.{" "}
          {current ? "Kiểm tra hoặc thay danh mục" : "Thêm danh mục sản phẩm"}
        </b>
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
            <button
              className="primary w-full"
              onClick={() => void verify([current])}
            >
              Kiểm tra nguồn {market}
            </button>
            <button className="accent w-full" onClick={() => search(market)}>
              Chỉ săn trong danh mục {market}
            </button>
            <button className="accent" onClick={() => void update()}>
              Gỡ nguồn {market}
            </button>
          </div>
        )}
        {checked && (
          <FeedPreview
            check={checked}
            stock={stock}
            track={() => void track()}
          />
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
              market === "Shopee"
                ? "\uFEFFShop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Affiliate Link,Sales,Rating Star,Period End Time,Sold Previous 7d,Sold 7d,Period End,Source Updated At\r\n"
                : "\uFEFFMã sản phẩm,Tên sản phẩm,Giá bán,Ngành hàng,Nhà bán,Hoa hồng,Link sản phẩm,Ảnh sản phẩm,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày," +
                    (market === "Droppii" ? "" : "Tổng bán tích lũy,") +
                    "Nguồn cập nhật lúc\r\n",
            )
          }
        >
          Tải mẫu CSV cho {market}
        </a>
        <small>
          Cột cuối là giờ nguồn cập nhật giá và hoa hồng, ví dụ
          2026-06-15T09:30:00+07:00. Để trống nếu nguồn không cung cấp. Dữ liệu
          quá 24 giờ cần kiểm tra lại.
        </small>
        {(market === "Lazada" || market === "TikTok Shop") && (
          <details>
            <summary>Theo dõi lượt bán {market} từ URL</summary>
            <p>
              Trong danh mục CSV được cấp quyền, dùng mã hàng ổn định, liên kết
              gốc và ảnh HTTPS. Điền hai cột sau nếu nguồn chưa có số bán hai
              tuần.
            </p>
            <small>
              <b>Tổng bán tích lũy</b> là số sản phẩm đã bán từ đầu, ghi số
              nguyên. Không dùng số đơn hay số bán 30 ngày.
            </small>
            <small>
              <b>Nguồn cập nhật lúc</b> là thời điểm thống kê có múi giờ, ví dụ
              2026-05-10T09:00:00+07:00. Chỉ dùng mốc trong 24 giờ qua.
            </small>
            <p>
              Lưu URL rồi bấm Tìm hàng mỗi ngày cùng giờ. Cần ba mốc cách nhau 7
              ngày. Thay URL sẽ bắt đầu chuỗi mới. Tệp trên máy cần có sẵn số
              bán hai tuần.
            </p>
          </details>
        )}
        {market === "Shopee" && (
          <small>
            Mẫu Shopee dùng mã shop, mã hàng, tên, giá, ảnh và đường dẫn đầy đủ.
            Các cột sau Product Link là tùy chọn. Nhập hoa hồng dạng 10%, hạn
            dạng giây Unix.
          </small>
        )}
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
          <button className="primary" onClick={() => search()}>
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
