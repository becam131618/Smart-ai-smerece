import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Radar, Store, TrendingUp } from "lucide-react";
import { normalize, type Product } from "./model";
import { rateOf } from "./catalog";
import { key } from "./preferences";
import { identify } from "./scout";
import { money } from "./services";
import { Photo } from "./Photo";
import { parseRequest, shortlist } from "./discovery";
import { discover } from "./discoverySources";
import { shopping } from "./platforms";

type Report = Awaited<ReturnType<typeof discover>>;
function jump(id: string) {
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement) target.open = true;
  target?.scrollIntoView({ block: "center" });
}
function Searches({ term, market }: { term: string; market: string }) {
  const keyword = encodeURIComponent(term);
  return (
    <div className="market-links">
      {shopping
        .filter((p) => !market || market === normalize(p.name))
        .map((p) => (
          <a
            key={p.name}
            target="_blank"
            rel="noreferrer"
            href={term && p.search ? p.search + keyword : (p.home ?? p.url)}
          >
            {p.name}
            <ArrowUpRight />
          </a>
        ))}
      <a
        target="_blank"
        rel="noreferrer"
        href={
          term
            ? "https://trends.google.com/trends/explore?geo=VN&q=" + keyword
            : "https://trends.google.com/trending?geo=VN"
        }
      >
        Google Trends
        <ArrowUpRight />
      </a>
    </div>
  );
}

function Sources() {
  return (
    <details className="source-list">
      <summary>
        <Store /> Nguồn hàng và đăng nhập
      </summary>
      <p>
        Mở trang chính thức để đăng nhập hoặc xem hướng dẫn. Ứng dụng chưa kết
        nối tài khoản sàn.
      </p>
      {shopping.map((p) => (
        <a key={p.name} href={p.url} rel="noreferrer" target="_blank">
          {"action" in p ? p.action : "Mở " + p.name}
          <ArrowUpRight />
        </a>
      ))}
      <a href="https://accesstrade.vn/" rel="noreferrer" target="_blank">
        Mở ACCESSTRADE
        <ArrowUpRight />
      </a>
      <button className="accent" onClick={() => jump("supplier-source")}>
        Kết nối danh mục nhà cung cấp →
      </button>
      <small>
        Quét thử URL công khai, sau đó chọn “Tự quét khi mở” để dùng cho các lần
        tìm hàng.
      </small>
    </details>
  );
}

export function Finder({
  products,
  approve,
  campaign,
}: {
  products: Product[];
  approve: (p: Product) => void;
  campaign: (code: string) => void;
}) {
  const [text, setText] = useState("");
  const [report, show] = useState<Report>();
  const [message, notice] = useState("");
  const [busy, run] = useState(false);
  const [limit, more] = useState(4);
  const [selected, select] = useState<Product>();
  const current = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [],
  );
  async function search() {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    notice("");
    show(undefined);
    more(4);
    run(true);
    try {
      const q = parseRequest(text);
      const source = localStorage.getItem(key) || "";
      const result = await discover(
        q,
        source.startsWith("https://") ? source : "",
        controller.signal,
      );
      if (current.current === controller) show(result);
    } catch (err) {
      if (current.current === controller)
        notice(err instanceof Error ? err.message : "Không thể tìm hàng.");
    } finally {
      clearTimeout(timer);
      if (current.current === controller) run(false);
    }
  }
  const rows = report ? shortlist(report.offers, products, report.q) : [];
  const saved =
    selected &&
    products.find((p) => p.code === selected.code && p.url === selected.url);
  return (
    <section className="finder">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <div className="flex items-center gap-3">
          <i>
            <Radar />
          </i>
          <div>
            <strong>THỊ TRƯỜNG VIỆT NAM</strong>
            <h2>Tìm hàng ngoài kho</h2>
          </div>
        </div>
        <p>Để trống để dò xu hướng hoặc nhập mặt hàng bạn muốn tìm.</p>
        <input
          type="search"
          aria-label="Yêu cầu tìm hàng"
          placeholder="Ví dụ: tai nghe dưới 500k"
          value={text}
          disabled={busy}
          maxLength={140}
          onChange={(e) => {
            setText(e.target.value);
            show(undefined);
            notice("");
          }}
        />
        <button className="primary w-full" disabled={busy}>
          <Radar className={busy ? "animate-spin" : ""} />
          {busy ? "Đang tìm…" : "Tìm hàng"}
        </button>
        <small>
          Từ khóa có thể gửi tới Wikipedia tiếng Việt và Tiki. Ứng dụng cũng
          quét danh mục bạn đã kết nối.
        </small>
      </form>
      <Sources />
      <details className="finder-help">
        <summary>Cách tìm và đọc kết quả</summary>
        <p>
          Thử “tai nghe Shopee dưới 500k, hoa hồng từ 10%”. Bộ lọc nhận tên
          hàng, một sàn, giá tối đa và hoa hồng tối thiểu. Chỉ nhập thông tin
          hàng hóa.
        </p>
        <p>
          Để trống để kiểm tra 40 chủ đề thuộc 5 nhóm. Chỉ hiện chủ đề có ít
          nhất 30 lượt đọc tuần trước, tăng ít nhất 10 lượt và 10%.
        </p>
        <p>
          Khi đủ điều kiện, ứng dụng thử tìm trên Tiki theo từ khóa hoặc hai chủ
          đề tăng cao nhất. Nếu không có chủ đề tăng, ứng dụng thử nhóm điện gia
          dụng. Chưa lấy hoa hồng từ Tiki.
        </p>
      </details>
      {message && <p role="alert">{message}</p>}
      {saved && (
        <button className="accent w-full" onClick={() => campaign(saved.code)}>
          Đã duyệt {saved.code} · Mở chiến dịch →
        </button>
      )}
      {report && (
        <div className="space-y-3">
          <div role="status">
            <h2>
              {report.loadedProducts
                ? rows.length + " sản phẩm mới phù hợp"
                : "Chưa có dữ liệu sản phẩm"}
            </h2>
            <small>
              {[
                report.q.term || "Tự động",
                report.q.market,
                report.q.max != null
                  ? "Giá ≤ " + report.q.max.toLocaleString("vi-VN") + " ₫"
                  : "",
                report.q.minimum != null
                  ? "Hoa hồng " +
                    (report.q.strict ? "> " : "≥ ") +
                    report.q.minimum +
                    "%"
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            <small>
              {new Date(report.at).toLocaleString("vi-VN")} ·{" "}
              {report.sources.join(" · ") || "Chưa đọc được nguồn nào"}
            </small>
            {report.issues.map((m) => (
              <small key={m}>{m}</small>
            ))}
            {!report.catalog && (!rows.length || report.q.minimum != null) && (
              <small>
                Chưa nối danh mục. Cần danh mục từ đối tác để lọc hoa hồng hoặc
                lấy sản phẩm Shopee, Lazada, TikTok Shop hay Droppii.
              </small>
            )}
          </div>
          {rows.length > 0 && (
            <small>
              Ưu tiên lượt tìm tăng, điểm nghiên cứu rồi số đã bán. Kiểm tra
              nguồn trước khi duyệt.
            </small>
          )}
          {rows
            .slice(0, limit)
            .map(({ p, sold, rating, reviews, score, rising }) => (
              <div className="offer" key={p.code}>
                <div className="with-photo">
                  <Photo p={p} />
                  <div>
                    <b>{p.name}</b>
                    <small>
                      {identify(p.url).market} · {p.code}
                    </small>
                    <b>{money(p)}</b>
                  </div>
                </div>
                <small>
                  {p.research?.supplier || "Chưa rõ nhà cung cấp"} · Hoa hồng{" "}
                  {rateOf(p) == null ? "chưa rõ" : rateOf(p) + "%"}
                </small>
                {sold != null && (
                  <small>Đã bán {sold.toLocaleString("vi-VN")} theo Tiki</small>
                )}
                {rating != null && !!reviews && (
                  <small>
                    {rating}/5 · {reviews} đánh giá
                  </small>
                )}
                {score && p.research ? (
                  <p>
                    {score.total}/100 · Lượt tìm theo danh mục{" "}
                    {p.research.before} → {p.research.now} ({score.trend}).{" "}
                    {rising
                      ? "Nhu cầu tìm kiếm tăng."
                      : "Cần kiểm tra xu hướng."}
                  </p>
                ) : (
                  <small>Chưa có hai kỳ để xác minh tăng trưởng.</small>
                )}
                <div className="row mt-2">
                  <a target="_blank" rel="noreferrer" href={p.url}>
                    Xem nguồn
                    <ArrowUpRight />
                  </a>
                  <button
                    className="primary"
                    onClick={() => {
                      approve(p);
                      select(p);
                    }}
                  >
                    Duyệt vào kho
                  </button>
                </div>
              </div>
            ))}
          {rows.length > limit && (
            <button className="accent" onClick={() => more(limit + 4)}>
              Xem thêm sản phẩm
            </button>
          )}
          <div className="topic-list">
            <b className="flex items-center gap-2">
              <TrendingUp /> Chủ đề được đọc nhiều hơn
            </b>
            <small>
              So sánh hai tuần liên tiếp trên Wikipedia tiếng Việt. Lượt đọc
              chưa chứng minh sức mua hay doanh số trên sàn.
            </small>
            {!report.signals.length && (
              <p className="mt-2">Chưa đủ tín hiệu để đề xuất xu hướng.</p>
            )}
            {report.signals.slice(0, 5).map((s) => (
              <details key={s.title}>
                <summary>
                  {s.title} · +{s.growth}%
                </summary>
                <small>
                  {s.before} → {s.now} lượt đọc · 7 ngày so với 7 ngày trước,
                  đến {s.end} (UTC)
                </small>
                <a
                  href={
                    "https://vi.wikipedia.org/wiki/" +
                    encodeURIComponent(s.title)
                  }
                  rel="noreferrer"
                  target="_blank"
                >
                  Xem chủ đề gốc ↗
                </a>
                <Searches term={s.title} market={report.q.market} />
              </details>
            ))}
          </div>
          <b>Mở tìm kiếm trên sàn</b>
          <small>
            Liên kết chỉ dùng từ khóa. Kiểm tra giá và hoa hồng trên sàn. Với
            TikTok, chọn mục Shop nếu có. Droppii mở trang chủ.
          </small>
          <Searches term={report.q.term} market={report.q.market} />
          <button
            className="accent w-full"
            onClick={() => jump("share-source")}
          >
            Dán liên kết sản phẩm đã chọn →
          </button>
        </div>
      )}
    </section>
  );
}
