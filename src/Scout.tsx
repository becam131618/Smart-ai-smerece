import { useState, useEffect } from "react";
import { Radar } from "lucide-react";
import { type Product } from "./model";
import { fetchCatalog, rank, identify, parseShare } from "./scout";
import { money } from "./services";
import { assess } from "./research";
import { Link } from "./Products";
const key = "smart-scout-source";
export function Scout({
  products,
  insert,
  preview,
}: {
  products: Product[];
  insert: (p: Product[]) => void;
  preview: (p: Product) => void;
}) {
  const [saved, remember] = useState(() => localStorage.getItem(key) || "");
  const [url, setUrl] = useState(saved);
  const [request, scan] = useState({ url: saved });
  const [response, setReport] = useState<
    Awaited<ReturnType<typeof fetchCatalog>> & { request: typeof request }
  >();
  const report = response?.request === request ? response : undefined;
  const [message, status] = useState("");
  const [q, search] = useState(""),
    [max, price] = useState(""),
    [min, commission] = useState("");
  const [share, paste] = useState("");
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
    fetchCatalog(request.url, controller.signal)
      .then((result) => {
        if (active) {
          setReport({ ...result, request });
          status("");
        }
      })
      .catch(() => {
        if (active)
          status(
            "Không đọc được nguồn. Kiểm tra URL JSON, quyền đọc chéo miền (CORS) hoặc nhập tệp bên dưới.",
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
  );
  const demo = request.url === "./demo.json";
  return (
    <section>
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Radar /> Săn tự động
        </h2>
        <button className="accent" onClick={() => scan({ url: "./demo.json" })}>
          Quét thử 3 mẫu
        </button>
      </div>
      <p className="my-2">
        Dán nội dung chia sẻ từ Shopee, TikTok Shop hoặc Lazada. Hệ thống chỉ
        đọc thông tin có sẵn trong văn bản và đường dẫn.
      </p>
      <textarea
        rows={2}
        placeholder="Dán tên, giá và liên kết sản phẩm…"
        value={share}
        onChange={(e) => paste(e.target.value)}
      />
      <button
        className="primary mt-2"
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
      <details className="mt-4" open={!!saved}>
        <summary>Quét danh mục nhà cung cấp</summary>
        <p className="my-2">
          Dùng URL HTTPS công khai theo mẫu JSON bên dưới, cho phép đọc từ trình
          duyệt. Không nhập khóa bí mật. Khi bật tự quét, trình duyệt sẽ liên hệ
          nguồn này mỗi lần mở mục Săn sản phẩm.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scan({ url: url.trim() });
          }}
        >
          <input
            type="url"
            required
            pattern="https://.+"
            placeholder="https://…/san-pham.json"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <div className="row my-2">
            <button className="primary">Quét ngay</button>
            {saved ? (
              <button
                onClick={() => {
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
          {saved && <small>Tự quét từ {saved}</small>}
        </form>
      </details>
      <div role="status">{message}</div>
      {report && (
        <div className="mt-4 space-y-3">
          <b>
            {demo ? "Mô phỏng" : identify(request.url).market} ·{" "}
            {results.length} ứng viên mới
          </b>
          <small>
            {report.items.length} mục hợp lệ · {report.invalid} lỗi · Đã loại
            mục trùng. Ưu tiên điểm cao, sau đó giá thấp.
          </small>
          <input
            placeholder="Lọc theo tên, nhóm, nhà cung cấp"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Giá tối đa (₫)"
              min="0"
              value={max}
              onChange={(e) => price(e.target.value)}
            />
            <input
              type="number"
              min="0"
              max="100"
              placeholder="Hoa hồng từ %"
              value={min}
              onChange={(e) => commission(e.target.value)}
            />
          </div>
          {results.map((p, i) => (
            <div key={p.code} className="border-t border-slate-400/20 pt-3">
              <div className="row">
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
              {p.research && (
                <p>
                  {p.research.supplier} · Hoa hồng {p.research.commission}% ·{" "}
                  {assess(p.research).trend}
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
