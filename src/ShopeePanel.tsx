import { ShopeeWeeks, type WeeksProps } from "./ShopeeWeeks";
import { useState, useEffect } from "react";
import { ShoppingBag } from "lucide-react";
import { Platform } from "./AffiliateStart";
import { platforms } from "./platforms";
import { privateHost, type ShopeeAccess } from "./shopee";

export function ShopeePanel({
  access,
  connect,
  busy,
  status,
  weeks,
  trends,
  files,
  share,
}: {
  access?: ShopeeAccess;
  connect: (value?: ShopeeAccess) => void;
  busy: boolean;
  status?: string;
  weeks: WeeksProps;
  trends: () => void;
  files: () => void;
  share: () => void;
}) {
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
      <p>
        <b>1. Hồ sơ Shopee</b>
      </p>
      <a href={platforms[0].url} target="_blank" rel="noreferrer">
        Đăng ký hoặc đăng nhập Shopee ↗
      </a>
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
      <ShopeeWeeks {...weeks} />
      <details>
        <summary>Các cột trong tệp Shopee</summary>
        <small>
          CSV UTF-8 dùng Shop ID, Item ID, Product Name, Product Link, Image
          URL, Price. Có thể bổ sung Shop Name, Commission Rate (ví dụ 10%),
          Offer Link, Sales. JSON nhận kết quả productOfferV2. Không dùng tệp
          thông tin tài khoản.
        </small>
        <a
          download="shopee.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              "\uFEFFShop ID,Item ID,Shop Name,Product Name,Product Link,Image URL,Price,Commission Rate,Offer Link,Sales\r\n",
            )
          }
        >
          Tải mẫu cột Shopee
        </a>
      </details>
      <p className="mt-2">
        <b>3. Tự tìm qua API</b>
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
          <small>
            Trang này chưa có máy chủ riêng. Tìm trực tiếp cần bản chạy trên
            laptop có khóa được Shopee cấp.
          </small>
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
                "Đã bật cho phiên này. Bấm Tìm hàng để kiểm tra quyền đọc sản phẩm."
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
