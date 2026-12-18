import { clearObservations } from "./observations";
import { ImportPage } from "./ImportPage";
import { Photo, SourceDialog } from "./Photo";
import { matchingPhotos } from "./photos";
import { catalogURL } from "./sheets";
import {
  key,
  filterKey,
  defaults,
  filter,
  readPreset,
  autoKey,
} from "./preferences";
import { parseCatalog, track, clearHistory } from "./catalog";
import { useState, useEffect } from "react";
import { Radar } from "lucide-react";
import { type Product } from "./model";
import {
  fetchCatalog,
  payout,
  rank,
  identify,
  parseShare,
  shareWithPhoto,
} from "./scout";
import { money } from "./services";
import { assess } from "./research";
import { Link } from "./Products";
function PhotoUpdate({
  p,
  update,
}: {
  p: Product;
  update: (item: Product) => void;
}) {
  const [ready, enable] = useState(false);
  return (
    <div className="with-photo">
      <Photo p={p} onLoad={() => enable(true)} />
      <div>
        <b>
          {p.name} · {p.code}
        </b>
        {ready && (
          <button className="accent" onClick={() => update(p)}>
            Cập nhật ảnh kho
          </button>
        )}
      </div>
    </div>
  );
}

export function Scout({
  primary: saved,
  remember,
  partners,
  setPartners,
  products,
  updatePhoto,
  insert,
  preview,
}: {
  primary: string;
  remember: (s: string) => void;
  partners: string[];
  setPartners: (next: string[]) => void;
  products: Product[];
  updatePhoto: (item: Product) => void;
  insert: (p: Product[]) => void;
  preview: (p: Product) => void;
}) {
  const [finding, find] = useState<Product>();

  const [cells, setCells] = useState("");
  const [url, setUrl] = useState(saved);
  const [request, scan] = useState<{
    url: string;
    file?: File;
    pasted?: boolean;
  }>({
    url: saved,
  });
  const [response, setReport] = useState<
    Awaited<ReturnType<typeof fetchCatalog>> & {
      request: typeof request;
      history?: Awaited<ReturnType<typeof track>>;
    }
  >();
  const report = response?.request === request ? response : undefined;
  const [message, status] = useState("");
  const [preset, setPreset] = useState(readPreset);
  const [q, search] = useState(preset.q),
    [max, price] = useState(preset.max),
    [min, commission] = useState(preset.min),
    [order, sort] = useState<string>(preset.order);
  const [notice, notify] = useState("");
  function persist(reset: boolean) {
    const next = filter.safeParse(reset ? defaults : { q, max, min, order });
    if (!next.success)
      return notify("Kiểm tra giá không âm và hoa hồng từ 0 đến 100%.");
    try {
      if (reset) localStorage.removeItem(filterKey);
      else localStorage.setItem(filterKey, JSON.stringify(next.data));
      setPreset(next.data);
      if (reset) {
        search("");
        price("");
        commission("");
        sort("score");
      }
      notify(
        reset ? "Đã bỏ bộ lọc." : "Đã lưu cho mọi nguồn trên thiết bị này.",
      );
    } catch {
      notify("Không lưu được bộ lọc trên thiết bị.");
    }
  }
  useEffect(() => {
    setReport(undefined);
    if (!request.url) {
      status("");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let active = true;
    status("Đang quét danh mục…");
    const load = request.file
      ? request.file.text().then(parseCatalog)
      : fetchCatalog(request.url, controller.signal);
    load
      .then(async (result) => {
        if (!active) return;
        let history;
        let warning = "";
        if (result.invalid)
          warning = "Có dòng lỗi hoặc trùng mã. Giữ nguyên mốc so sánh.";
        else if (!request.pasted)
          try {
            history = await track(request.url, result.items, controller.signal);
          } catch {
            warning = "Không lưu được mốc so sánh trên thiết bị.";
          }

        if (active) {
          setReport({ ...result, request, history });
          status(warning);
        }
      })
      .catch(() => {
        if (active)
          status(
            "Không đọc được nguồn. Kiểm tra định dạng CSV/JSON, mã, giá, quyền đọc chéo miền (CORS) hoặc thử dán bảng trực tiếp.",
          );
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [request]);
  const results = rank(
    report?.items ?? [],
    products,
    q,
    Number(max),
    Number(min),
    order,
  );
  const updates = matchingPhotos(products, report?.items ?? []);
  const demo = request.url === "./demo.json";
  return (
    <section>
      {finding && report && (
        <SourceDialog
          p={finding}
          close={() => find(undefined)}
          apply={(item) =>
            setReport({
              ...report,
              items: report.items.map((p) => (p.code === item.code ? item : p)),
            })
          }
        />
      )}
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Radar /> Nhập nguồn
        </h2>
        <button className="accent" onClick={() => scan({ url: "./demo.json" })}>
          Quét thử 3 mẫu
        </button>
      </div>
      {report && (
        <button
          className="primary w-full my-2"
          onClick={() =>
            document.getElementById("scout-results")?.scrollIntoView()
          }
        >
          Xem kết quả · {results.length} phù hợp {demo ? "(mẫu)" : ""}
        </button>
      )}
      <p className="my-2">
        Dán nội dung chia sẻ từ Shopee, TikTok Shop hoặc Lazada. Khi nhận diện,
        ứng dụng thử lấy ảnh từ trang sản phẩm nếu trang cho phép.
      </p>
      <ShareEntry preview={preview} />
      <details className="mt-4">
        <summary>Quét tệp CSV hoặc JSON từ điện thoại</summary>
        <p className="my-2">
          Chọn tệp UTF-8 có mã, tên và giá bằng đồng. Dùng cùng tên tệp cho các
          lần cập nhật của một nguồn. Ảnh lấy từ cột Ảnh sản phẩm hoặc trường
          imageUrl trong JSON.
        </p>
        <a href="./mau.csv" download>
          Tải mẫu CSV
        </a>
        <label>
          Chọn danh mục
          <input
            type="file"
            accept=".csv,.json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (file.size > 5000000) return alert("Tệp tối đa 5 MB.");
              scan({ url: "file:" + file.name, file });
            }}
          />
        </label>
      </details>
      <details className="mt-4">
        <summary>Dán bảng từ Google Sheets</summary>
        <p className="my-2">
          Sao chép cả hàng tiêu đề và các dòng sản phẩm. Cách này dùng được với
          bảng riêng tư. Thêm cột Ảnh sản phẩm chứa URL ảnh HTTPS để hiện ảnh.
        </p>
        <a href="./mau.csv" download>
          Tải bảng mẫu CSV
        </a>
        <textarea
          className="my-2"
          rows={3}
          placeholder="Mã sản phẩm, Tên sản phẩm, Giá bán…"
          value={cells}
          onChange={(e) => setCells(e.target.value)}
        />
        <button
          className="primary"
          disabled={!cells.trim()}
          onClick={() => {
            const file = new File([cells], "Bảng đã dán.csv");
            if (file.size > 5000000) return alert("Bảng tối đa 5 MB.");
            scan({ url: "paste:", file, pasted: true });
          }}
        >
          Quét bảng đã dán
        </button>
      </details>
      <details id="supplier-source" className="mt-4" open={!!saved}>
        <summary>Quét danh mục nhà cung cấp</summary>
        <p className="my-2">
          Dán liên kết Google Sheets công khai (chỉ xem) hoặc URL HTTPS của tệp
          CSV, JSON cho phép đọc từ trình duyệt. Chỉ dùng bảng riêng dành cho
          sản phẩm công khai. Dùng cột Ảnh sản phẩm hoặc trường photo cho URL
          ảnh HTTPS. Không nhập khóa bí mật. Khi bật tự quét, trình duyệt sẽ
          liên hệ nguồn này mỗi lần mở mục Săn sản phẩm.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            try {
              const source = catalogURL(url);
              setUrl(source);
              scan({ url: source });
            } catch {
              alert("Kiểm tra liên kết và mã trang tính.");
            }
          }}
        >
          <input
            type="url"
            required
            pattern="https://.+"
            placeholder="Liên kết Google Sheets hoặc CSV, JSON"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <div className="row my-2">
            <button className="primary">Quét ngay</button>
            {saved ? (
              <button
                onClick={() => {
                  localStorage.removeItem(autoKey);
                  localStorage.removeItem(key);
                  remember("");
                  scan({ url: "" });
                }}
                type="button"
              >
                Tắt tự quét
              </button>
            ) : (
              report &&
              !demo &&
              !partners.includes(request.url) &&
              request.url === url.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem(key, request.url);
                    remember(request.url);
                  }}
                >
                  Tự quét khi mở
                </button>
              )
            )}
          </div>
          {report &&
            !request.file &&
            !demo &&
            request.url === url.trim() &&
            request.url !== saved &&
            (partners.includes(request.url) ? (
              <small>Đã thêm vào Tìm hàng.</small>
            ) : partners.length >= 4 ? (
              <small>
                Đã đủ 4 nguồn bổ sung. Gỡ bớt trong Nguồn hàng và đăng nhập.
              </small>
            ) : (
              <button
                type="button"
                className="accent"
                onClick={() => setPartners([...partners, request.url])}
              >
                Thêm nguồn cho Tìm hàng
              </button>
            ))}
          {(saved || partners.length > 0) && (
            <button
              type="button"
              className="accent"
              onClick={() =>
                document
                  .getElementById("finder")
                  ?.scrollIntoView({ block: "start" })
              }
            >
              Về Tìm hàng · {Number(!!saved) + partners.length} nguồn đã lưu ↑
            </button>
          )}
          {saved && (
            <small>
              Tự quét từ <span className="break-all">{saved}</span>
            </small>
          )}
          <small>
            “Thêm nguồn cho Tìm hàng” lưu thêm danh mục để quét khi bấm Tìm
            hàng. Nguồn tự quét chính vẫn giữ nguyên.
          </small>
        </form>
      </details>
      <details className="mt-4">
        <summary>Theo dõi biến động</summary>
        <p className="my-2">
          Mỗi lần quét hợp lệ được so với lần trước theo mã, kể cả sản phẩm
          trong kho. Lưu mốc gần nhất cho 10 nguồn trên thiết bị. Giá trong kho
          không tự thay đổi. Khi bấm Tìm hàng, ứng dụng cũng lưu mốc giá, hoa
          hồng và số đã bán từ nguồn trực tuyến. Nút bên dưới xóa cả hai loại
          mốc.
        </p>
        <button
          disabled={message === "Đang quét danh mục…"}
          onClick={async () => {
            if (confirm("Xóa các mốc so sánh trên thiết bị?")) {
              try {
                await Promise.all([clearHistory(), clearObservations()]);
                scan({ url: "" });
                alert("Đã xóa các mốc so sánh.");
              } catch {
                alert("Không thể xóa mốc.");
              }
            }
          }}
        >
          Xóa mốc so sánh
        </button>
      </details>
      <div role="status">{message}</div>
      {report && (
        <div id="scout-results" className="mt-4 space-y-3 scroll-mt-24">
          <b>
            {request.file?.name ??
              (demo ? "Mô phỏng" : identify(request.url).market)}{" "}
            · {results.length} ứng viên mới
          </b>
          {updates.length > 0 && (
            <details>
              <summary>Ảnh mới cho {updates.length} sản phẩm trong kho</summary>
              {updates.map((p) => (
                <PhotoUpdate
                  key={JSON.stringify([p.code, p.photo])}
                  p={p}
                  update={updatePhoto}
                />
              ))}
            </details>
          )}
          {report.history && (
            <div className="rounded-xl bg-teal-500/10 p-3">
              {report.history.time ? (
                <>
                  <b>
                    {report.history.changes.length} thay đổi so với{" "}
                    {new Date(report.history.time).toLocaleString("vi-VN")}
                  </b>
                  {report.history.changes.length > 0 && (
                    <details>
                      <summary>Xem biến động toàn nguồn</summary>
                      {report.history.changes.map(({ p, changes }) => (
                        <div className="py-2" key={p.code}>
                          <Photo p={p} />
                          <b>
                            {p.name} · {p.code}
                          </b>
                          <p>{changes.join(" · ")}</p>
                        </div>
                      ))}
                    </details>
                  )}
                </>
              ) : (
                <p>
                  Đã ghi mốc đầu tiên. Quét lại cùng nguồn để xem biến động.
                </p>
              )}
            </div>
          )}
          <small>
            {report.items.length} mục hợp lệ · {report.invalid} lỗi · Đã loại
            mục trùng. Giá tối đa bằng 0 nghĩa là không giới hạn.
          </small>
          <input
            placeholder="Lọc theo tên, nhóm, nhà cung cấp"
            value={q}
            onChange={(e) => {
              notify("");
              search(e.target.value);
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="decimal"
              placeholder="Giá tối đa (₫)"
              min="0"
              value={max}
              onChange={(e) => {
                notify("");
                price(e.target.value);
              }}
            />
            <input
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              placeholder="Hoa hồng từ %"
              value={min}
              onChange={(e) => {
                notify("");
                commission(e.target.value);
              }}
            />
          </div>
          <label>
            Xếp theo
            <select
              value={order}
              onChange={(e) => {
                notify("");
                sort(e.target.value);
              }}
            >
              <option value="score">Điểm cao nhất</option>
              <option value="income">Hoa hồng ước tính cao nhất (₫)</option>
              <option value="price">Giá thấp nhất</option>
            </select>
          </label>
          <div className="row">
            <button className="accent" onClick={() => persist(false)}>
              Lưu bộ lọc
            </button>
            <button onClick={() => persist(true)}>Xóa bộ lọc</button>
          </div>
          <small role="status">
            {notice ||
              (q !== preset.q ||
              min !== preset.min ||
              max !== preset.max ||
              order !== preset.order
                ? "Bộ lọc chưa lưu"
                : "Khi lưu, bộ lọc áp dụng cho mọi nguồn trên thiết bị.")}
          </small>
          {!results.length && (
            <p>
              Không có ứng viên phù hợp ngoài kho. Thử xóa bộ lọc hoặc đổi
              nguồn.
            </p>
          )}
          {results.map((p, i) => (
            <div key={p.code} className="border-t border-slate-400/20 pt-3">
              <div className="with-photo">
                <Photo p={p} onFind={find} />
                <b>
                  {i + 1}. {p.name}
                </b>
                <span className="tag s2">
                  {p.research
                    ? assess(p.research).total + "/100"
                    : "Thiếu số liệu"}
                </span>
              </div>
              <small>
                {p.origin === "Mẫu" || p.research?.sample
                  ? "Mô phỏng"
                  : "Nguồn ngoài"}{" "}
                · {p.code} · {money(p)} · {p.category}
              </small>
              {!p.research && p.feedCommission != null && (
                <p>
                  Hoa hồng {p.feedCommission}% · Ước tính{" "}
                  {Math.round(
                    (p.price * p.feedCommission) / 100,
                  ).toLocaleString("vi-VN")}{" "}
                  ₫/sản phẩm
                </p>
              )}
              {p.research && (
                <p>
                  {p.research.supplier} · Hoa hồng {p.research.commission}% ·{" "}
                  {assess(p.research).trend} · Ước tính{" "}
                  {payout(p).toLocaleString("vi-VN")} ₫/đơn
                </p>
              )}
              <div className="row">
                <Link p={p} />
                <button className="accent" onClick={() => insert([p])}>
                  + Lưu vào kho
                </button>
              </div>
            </div>
          ))}
          <button onClick={() => scan({ url: "" })}>Đóng kết quả</button>
        </div>
      )}
    </section>
  );
}

export function ShareEntry({
  initial = "",
  preview,
}: {
  initial?: string;
  preview: (p: Product) => void;
}) {
  const [share, paste] = useState(initial);
  return (
    <>
      <textarea
        rows={2}
        id="share-source"
        aria-label="Nội dung chia sẻ sản phẩm"
        placeholder="Dán tên, giá và liên kết sản phẩm…"
        value={share}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text/plain");
          const rich = shareWithPhoto(
            text,
            e.clipboardData.getData("text/html"),
          );
          if (rich === text) return;
          e.preventDefault();
          const input = e.currentTarget;
          paste(
            share.slice(0, input.selectionStart) +
              rich +
              share.slice(input.selectionEnd),
          );
        }}
        onChange={(e) => paste(e.target.value)}
      />
      <button
        className={initial ? "primary w-full mt-3" : "primary mt-2"}
        onClick={() => {
          try {
            preview(parseShare(share));
          } catch {
            alert(
              "Cần liên kết HTTPS hợp lệ, không chứa tài khoản hoặc mật khẩu.",
            );
          }
        }}
      >
        Nhận diện và điền thông tin
      </button>
      <ImportPage preview={preview} />
    </>
  );
}
