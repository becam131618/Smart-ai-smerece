import { useState, useRef, useEffect, useEffectEvent } from "react";
import { ImageOff, Camera, X, ImageDown } from "lucide-react";
import { photoSource, type Product } from "./model";
import { illustration, readListing } from "./photos";
import { ImportPage } from "./ImportPage";
import type { Listing } from "./pageInfo";
type Suggestions = {
  suggest?: (data: Listing) => void;
  fromFile?: (item: Product) => void;
};

import sheet from "./sample-products.png";

function Picture({
  p,
  onFail,
  onLoad,
}: {
  p: Product;
  onFail: () => void;
  onLoad?: () => void;
}) {
  const index = illustration(p);
  return p.photo ? (
    <img
      src={p.photo}
      alt={p.name}
      referrerPolicy="no-referrer"
      loading="lazy"
      onLoad={onLoad}
      onError={onFail}
    />
  ) : (
    <img
      className="sheet"
      src={sheet}
      alt={"Minh họa " + p.name}
      style={{
        left: -(index % 5) * 100 + "%",
        top: -Math.floor(index / 5) * 100 + "%",
      }}
      onError={onFail}
    />
  );
}
export function Photo({
  p,
  compact = false,
  onFind,
  onLoad,
}: {
  p?: Product;
  compact?: boolean;
  onLoad?: () => void;
  onFind?: (p: Product) => void;
}) {
  const [failed, fail] = useState<string>();
  const [open, expand] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  if (!p) return null;
  const source = p.photo || sheet;
  if (failed === source || (!p.photo && illustration(p) < 0))
    return onFind ? (
      <button
        type="button"
        className="photo-empty accent"
        onClick={() => {
          fail(undefined);
          onFind(p);
        }}
      >
        <ImageDown />
        {failed === source ? "Lấy lại ảnh" : p.url ? "Lấy ảnh" : "Thiếu ảnh"}
      </button>
    ) : (
      <span className="photo-empty">
        <ImageOff size={20} />
        {failed === source ? "Lỗi ảnh" : "Thiếu ảnh"}
      </span>
    );
  const picture = <Picture p={p} onLoad={onLoad} onFail={() => fail(source)} />;
  if (compact)
    return (
      <span className="product-image">
        {picture}
        {!p.photo && <span className="demo-credit">Minh họa AI</span>}
      </span>
    );
  return (
    <>
      <button
        type="button"
        className="product-image"
        onClick={() => {
          expand(true);
          dialog.current?.showModal();
        }}
        aria-label={"Xem ảnh " + p.name}
      >
        {picture}
        {!p.photo && <span className="demo-credit">Minh họa AI</span>}
      </button>
      <dialog
        ref={dialog}
        className="photo-view"
        onClose={() => expand(false)}
        aria-label={p.name}
      >
        {open && (
          <>
            <div className="row">
              <b>
                {p.name} · {p.code}
              </b>
              <button
                type="button"
                aria-label="Đóng ảnh"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <div className="product-image">{picture}</div>
            <small>
              {!p.photo
                ? "Ảnh minh họa AI cho hàng mẫu"
                : p.photo.startsWith("https://")
                  ? "Ảnh từ " + new URL(p.photo).hostname
                  : "Ảnh đã lưu trong kho"}
            </small>
          </>
        )}
      </dialog>
    </>
  );
}
async function shrink(file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10000000)
    throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const ratio = Math.min(1, 640 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function PhotoInput({
  initial,
  url,
  auto,
  upload = false,
  suggest,
  fromFile,
}: Suggestions & {
  initial?: string;
  url: string;
  auto: boolean;
  upload?: boolean;
}) {
  const [src, set] = useState(initial ?? "");
  const [busy, wait] = useState(false);
  const [failed, fail] = useState("");
  const [scan, start] = useState(auto && url && !initial ? 1 : 0);
  const [notice, tell] = useState("");
  const local = src.startsWith("data:");
  const shortShopee =
    /^https:\/\/(vn\.shp\.ee|s\.shopee\.vn)\/[\w-]+(?:[/?#].*)?$/i.test(url);
  const valid = photoSource.safeParse(src).success;
  const report = useEffectEvent((data: Listing) => suggest?.(data));
  useEffect(() => {
    if (!scan) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let alive = true;
    readListing(url, ctrl.signal)
      .catch(() => undefined)
      .then((listing) => {
        if (!alive) return;
        clearTimeout(timer);
        start(0);
        if (listing) report(listing);
        const photo = listing?.photo;
        if (photo) {
          set(photo);
          fail("");
          tell("Đã tìm thấy ảnh. Hãy kiểm tra đúng mẫu và màu trước khi lưu.");
        } else
          tell(
            "Không đọc được ảnh. Trang có thể chặn truy cập hoặc thiếu ảnh công khai. Có thể dùng cột Ảnh sản phẩm trong danh mục.",
          );
      });
    return () => {
      alive = false;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [url, scan]);
  function update(value: string) {
    set(value.trim());
    fail("");
    tell("");
  }
  return (
    <div className="photo-input mb-4">
      <b>Ảnh từ nguồn sản phẩm</b>
      {url && (
        <button
          className="accent"
          type="button"
          disabled={busy}
          onClick={() => {
            start(scan ? 0 : 1);
            tell("");
          }}
        >
          <ImageDown />
          {scan ? "Dừng tìm ảnh" : "Lấy ảnh từ trang sản phẩm"}
        </button>
      )}
      <small role="status">
        {scan ? "Đang đọc ảnh từ trang sản phẩm…" : notice}
      </small>
      {shortShopee && !scan && notice && !src && (
        <div className="my-2">
          <a href={url} target="_blank" rel="noreferrer">
            Mở sản phẩm trên Shopee
          </a>
          <small>
            Nếu Safari hiện địa chỉ đầy đủ, hãy dán địa chỉ đó vào ô liên kết
            rồi chọn lấy ảnh. Bạn cũng có thể dán đường dẫn ảnh gốc vào ô bên
            dưới.
          </small>
        </div>
      )}
      {fromFile && notice && !scan && !src && <ImportPage preview={fromFile} />}
      {src && (
        <>
          {valid && failed !== src && (
            <img
              key={src}
              className="thumb"
              src={src}
              alt="Ảnh đã chọn"
              referrerPolicy="no-referrer"
              onError={() => fail(src)}
            />
          )}
          {(!valid || failed === src) && (
            <p role="alert">
              Không tải được ảnh từ nguồn. Kiểm tra đường dẫn hoặc kết nối mạng.
            </p>
          )}
          <button
            disabled={busy || !!scan}
            type="button"
            onClick={() => update("")}
          >
            Gỡ ảnh
          </button>
        </>
      )}
      {!local && (
        <label>
          Liên kết ảnh HTTPS từ nguồn (tùy chọn)
          <input
            type="url"
            placeholder="https://…/anh.jpg"
            value={src}
            onChange={(e) => update(e.target.value)}
            disabled={busy || !!scan}
          />
        </label>
      )}
      {upload && (
        <details>
          <summary>Ảnh riêng (tùy chọn)</summary>
          <label>
            <span className="flex items-center gap-2">
              <Camera />
              Chọn tệp
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || !!scan}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                wait(true);
                try {
                  update(await shrink(file));
                } catch {
                  alert("Chọn ảnh JPEG, PNG hoặc WebP tối đa 10 MB.");
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
        </details>
      )}
      <input
        type="hidden"
        name="photo"
        value={src}
        data-busy={busy || !!scan}
      />
      {busy && <p>Đang xử lý ảnh…</p>}
    </div>
  );
}

export function ProductSource({
  item,
  warehouse = false,
  suggest,
  fromFile,
}: Suggestions & {
  item?: Product;
  warehouse?: boolean;
}) {
  const [url, change] = useState(item?.url ?? "");
  const [pasted, remember] = useState("");
  return (
    <>
      <label>
        {warehouse ? "Liên kết mua hàng HTTPS (tùy chọn)" : "Liên kết HTTPS"}
        <input
          name="url"
          required={!warehouse}
          type="url"
          value={url}
          onPaste={(e) => remember(e.clipboardData.getData("text").trim())}
          onChange={(e) => {
            change(e.target.value.trim());
            suggest?.({});
          }}
        />
      </label>
      {warehouse && item?.photo && item.url !== url && (
        <small>Đã đổi liên kết. Kiểm tra lại ảnh sản phẩm trước khi lưu.</small>
      )}
      <PhotoInput
        key={warehouse && item?.code ? "edit" : url}
        url={url}
        initial={warehouse || url === item?.url ? item?.photo : undefined}
        auto={
          (!warehouse && url === item?.url) || (!item?.code && url === pasted)
        }
        upload={warehouse}
        suggest={suggest}
        fromFile={fromFile}
      />
    </>
  );
}

export function photoReady(form: HTMLFormElement) {
  if (!form.querySelector('[name="photo"][data-busy="true"]')) return true;
  alert("Hãy chờ xử lý ảnh hoặc dừng tìm ảnh để lưu.");
  return false;
}

export function SourceDialog({
  p,
  close,
  apply,
}: {
  p: Product;
  close: () => void;
  apply: (p: Product) => void;
}) {
  return (
    <div className="overlay">
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          if (!photoReady(e.currentTarget)) return;
          const parsed = photoSource.safeParse(
            new FormData(e.currentTarget).get("photo"),
          );
          if (
            !parsed.success ||
            !e.currentTarget.querySelector<HTMLImageElement>("img")
              ?.naturalWidth
          )
            return alert("Cần một ảnh từ nguồn hiển thị được.");
          apply({ ...p, photo: parsed.data });
          close();
        }}
      >
        <h2>
          {p.name} · {p.code}
        </h2>
        {!p.url && (
          <p>
            Nguồn chưa gửi liên kết sản phẩm. Dán đường dẫn ảnh trực tiếp từ nhà
            cung cấp.
          </p>
        )}
        <PhotoInput url={p.url} auto />
        <div className="row">
          <button type="button" onClick={close}>
            Hủy
          </button>
          <button className="primary">Dùng ảnh này</button>
        </div>
      </form>
    </div>
  );
}
