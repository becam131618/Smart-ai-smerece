import { ShopeeGateway } from "./ShopeeGateway";
import { ShopeeCheck } from "./ShopeeCheck";
import type { Feed } from "./marketFeeds";
import { parseRequest } from "./discovery";
import { ShopeeWeeks, type WeeksProps } from "./ShopeeWeeks";
import { useState, useEffect } from "react";
import { ShoppingBag } from "lucide-react";
import { ShopeeFirst } from "./ShopeeFirst";
import { Platform, useStage } from "./AffiliateStart";
import { platforms } from "./platforms";
import {
  privateHost,
  listingIds,
  type ListingIds,
  type ShopeeAccess,
} from "./shopee";

function ShopeeSearch({ query }: { query: string }) {
  try {
    const { term, market } = parseRequest(query);
    if (market && market !== "shopee") return null;
    return (
      <a
        href={
          term
            ? platforms[0].search + encodeURIComponent(term)
            : platforms[0].home
        }
        target="_blank"
        rel="noreferrer"
      >
        {term
          ? "Tìm “" + term + "” trên Shopee ↗"
          : "Mở trang mua sắm Shopee ↗"}
      </a>
    );
  } catch {
    return null;
  }
}
export function ShopeePanel({
  lookup,
  feed,
  hunt,
  setup,
  reportCheck,
  beginner,
  query,
  access,
  connect,
  busy,
  status,
  weeks,
  trends,
  scanPage,
  files,
  share,
}: {
  lookup: (ids: ListingIds, file?: File) => void;
  feed?: Feed;
  reportCheck: (s: string) => void;
  hunt: () => void;
  setup: () => void;
  beginner: import("./ShopeeFirst").Beginner &
    import("./ShopeeFirst").Selection;
  query: string;
  access?: ShopeeAccess;
  connect: (value?: ShopeeAccess) => void;
  busy: boolean;
  status?: string;
  weeks: WeeksProps;
  trends: () => void;
  scanPage: () => void;
  files: () => void;
  share: () => void;
}) {
  const [address, change] = useState("");
  const [problem, tell] = useState("");
  function find(file?: File) {
    try {
      const ids = listingIds(address);
      tell("");
      lookup(ids, file);
    } catch (e) {
      tell((e as Error).message);
    }
  }
  const stage = useStage("Shopee");
  const [code, enter] = useState("");
  const host = privateHost(location.origin);
  const [open, toggle] = useState(location.hash === "#shopee-affiliate");
  useEffect(() => {
    function receive() {
      if (location.hash !== "#shopee-affiliate") return;
      toggle(true);
      window.requestAnimationFrame(() =>
        document.getElementById("shopee-affiliate")?.scrollIntoView(),
      );
    }
    receive();
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, []);
  return (
    <details
      id="shopee-affiliate"
      className="shopee-panel scroll-mt-20"
      open={open}
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>
        <ShoppingBag /> Shopee Affiliate
      </summary>
      <div
        className="team-result grid gap-2 min-w-0 my-2"
        role="region"
        aria-label="Tra đúng sản phẩm Shopee"
      >
        <b>Tra đúng sản phẩm Shopee</b>
        <label className="min-w-0">
          Mã hoặc liên kết Shopee
          <input
            value={address}
            onChange={(e) => {
              change(e.target.value);
              tell("");
            }}
            placeholder="SH-12-34 hoặc https://shopee.vn/…"
            autoComplete="off"
            autoCapitalize="none"
            disabled={busy}
          />
        </label>
        <small>
          Dùng địa chỉ đầy đủ sau khi mở link rút gọn. Đối chiếu cửa hàng và sản
          phẩm. Kiểm tra lại phân loại trước khi lưu.
        </small>
        {(access || feed) && (
          <button
            className="primary min-h-11"
            disabled={busy || !address.trim()}
            onClick={() => find()}
          >
            {access ? "Tra mã qua API Shopee" : "Tra mã trong danh mục Shopee"}
          </button>
        )}
        <small>
          {access
            ? "Chỉ gửi hai mã qua máy chủ riêng. Không tự chuyển sang danh mục nếu API lỗi."
            : "Chưa bật API. Có thể đối chiếu với tệp hoặc danh mục đã kết nối mà không cần đăng nhập."}
        </small>
        <label className="min-w-0">
          Tra mã trong tệp Shopee
          <input
            type="file"
            accept=".csv,.json,.html,.htm,.webarchive"
            disabled={busy || !address.trim()}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) find(file);
            }}
          />
        </label>
        {problem && <p role="alert">{problem}</p>}
      </div>
      <ShopeeCheck
        key={JSON.stringify([feed?.at, !!access, busy])}
        feed={feed}
        access={access}
        hunt={hunt}
        setup={setup}
        reportCheck={reportCheck}
        busy={busy}
      />
      <p>
        <b>1. Hồ sơ Shopee</b>
      </p>
      <a href={platforms[0].url} target="_blank" rel="noreferrer">
        Đăng ký hoặc đăng nhập Shopee ↗
      </a>
      <small>
        Chuẩn bị đường dẫn kênh nội dung. Nộp hồ sơ trên Shopee rồi chạm dòng
        trạng thái bên dưới để tự ghi tiến độ. Không nhập mật khẩu tại đây.
      </small>
      <small>
        Hồ sơ tự ghi nhận · {stage}. Đăng nhập trên sàn không tự kết nối API.
      </small>
      <Platform {...platforms[0]} />
      <p>
        <b>2. Tìm sản phẩm trên điện thoại</b>
      </p>
      <small>
        Chưa có tệp? Dò 40 chủ đề trên Wikipedia tiếng Việt rồi mở tìm kiếm
        tương ứng trên Shopee. Lượt đọc chỉ gợi ý mặt hàng cần xem thêm.
      </small>
      <div className="grid gap-1 mt-2">
        <button className="primary" disabled={busy} onClick={trends}>
          Dò chủ đề cho Shopee
        </button>
        <ShopeeSearch query={query} />
        <button className="primary" disabled={busy} onClick={scanPage}>
          Quét trang Shopee đã lưu
        </button>
        <details>
          <summary>Cách quét nhiều sản phẩm trên iPhone</summary>
          <ol className="list-decimal ml-5 space-y-2">
            <li>
              Mở trang tìm kiếm hoặc cửa hàng công khai trên shopee.vn bằng
              Safari. Chờ ảnh và giá hiện ra.
            </li>
            <li>
              Chọn Chia sẻ → Tùy chọn → Kho lưu trữ web (nếu có) → Lưu vào Tệp.
            </li>
            <li>
              Chọn Quét trang Shopee đã lưu. Ứng dụng thử đọc tối đa 1.000 mục
              trong bản lưu .webarchive hoặc .html trên thiết bị. Chỉ tải ảnh từ
              nguồn.
            </li>
          </ol>
          <small>
            Thử nghiệm. Bỏ mục thiếu mã, tên, ảnh hoặc giá rõ ràng. Trang động
            có thể không lưu đủ dữ liệu. Bản lưu không cung cấp hoa hồng hay
            bằng chứng tăng trưởng. Không chọn trang cá nhân hoặc trang đăng
            nhập.
          </small>
        </details>
        <a
          href="https://affiliate.shopee.vn/offer/product_offer"
          target="_blank"
          rel="noreferrer"
        >
          Mở ưu đãi sản phẩm Shopee ↗
        </a>
        <button className="primary" onClick={files} disabled={busy}>
          Chọn tệp sản phẩm
        </button>
        <button className="accent" onClick={share}>
          Dán chia sẻ từ Shopee
        </button>
      </div>
      <a href="#nguon-san">Kiểm tra danh mục theo sàn →</a>
      <ShopeeFirst {...beginner} stage={stage} />
      <a className="min-h-11 items-center" href="#bao-cao">
        Đối chiếu đơn và hoa hồng từ báo cáo CSV →
      </a>
      <ShopeeWeeks {...weeks} />
      <details>
        <summary>Các cột trong tệp Shopee</summary>
        <small>
          CSV UTF-8 dùng Shop ID, Item ID, Product Name, Product Link, Image
          URL, Price. Có thể bổ sung Shop Name, Commission Rate (ví dụ 10%),
          Offer Link, Sales, Rating Star. Có số bán theo hai tuần thì thêm Đã
          bán 7 ngày trước, Đã bán 7 ngày và Đến ngày (YYYY-MM-DD). JSON nhận
          kết quả productOfferV2. Không dùng tệp thông tin tài khoản.
        </small>
        <a
          download="shopee.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              "\uFEFFShop ID,Item ID,Shop Name,Product Name,Product Link,Image URL,Price,Commission Rate,Offer Link,Sales,Rating Star,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày,Nguồn cập nhật lúc\r\n",
            )
          }
        >
          Tải mẫu cột Shopee
        </a>
      </details>
      <p className="mt-2">
        <b>4. Tự tìm qua API (tùy chọn)</b>
      </p>
      <small>
        Quyền Affiliate và quyền Open API được Shopee xét riêng. Chỉ đặt khóa
        trên máy chủ riêng.
      </small>
      <a
        href="https://affiliate.shopee.vn/open_api/list"
        target="_blank"
        rel="noreferrer"
      >
        Kiểm tra quyền tại Shopee ↗
      </a>
      {!host ? (
        <>
          {location.protocol === "https:" ? (
            <ShopeeGateway
              access={access}
              connect={connect}
              busy={busy}
              status={status}
            />
          ) : (
            <small>Kết nối từ xa cần giao diện HTTPS.</small>
          )}
          <a
            href="https://github.com/becam131618/Smart-ai-smerece/blob/main/SHOPEE.md"
            target="_blank"
            rel="noreferrer"
          >
            Hướng dẫn thiết lập trên Windows ↗
          </a>
        </>
      ) : (
        <>
          {host === "phone" && !access && (
            <label>
              Mã ghép nối từ laptop
              <input
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                value={code}
                onChange={(e) => enter(e.target.value.trim())}
              />
            </label>
          )}
          <button
            className="primary w-full"
            disabled={busy || (!access && host === "phone" && !code)}
            onClick={() => {
              connect(access ? undefined : { token: code });
              enter("");
            }}
          >
            {access ? "Tắt tìm qua Shopee" : "Bật tìm qua Shopee"}
          </button>
          <small role="status">
            {access
              ? status ||
                "Đã bật cho phiên này. Chọn Kiểm tra quyền đọc Shopee ở đầu mục này."
              : "Chưa bật truy vấn Shopee."}
          </small>
          <small>
            Khi bật, mỗi lần bấm Tìm hàng có thể gửi từ khóa tới Shopee qua máy
            chủ riêng. Lấy tối đa 50 kết quả theo số đã bán. Lọc theo giá thấp
            nhất và hoa hồng tối đa.
          </small>
        </>
      )}
    </details>
  );
}
