import { useEffect, useState, useRef } from "react";
import {
  probeMarket,
  probeMarkets,
  probeTerm,
  type ProbeResult,
} from "./liveCheck";
import { money } from "./services";
import { searchAddress, type PublicMarket } from "./publicMarket";

function Result({
  market,
  result,
}: {
  market: PublicMarket;
  result?: ProbeResult;
}) {
  const [image, status] = useState("Đang tải ảnh…");
  const p = result?.product;
  useEffect(() => {
    if (!p || image !== "Đang tải ảnh…") return;
    const timer = setTimeout(() => status("Ảnh phản hồi chậm"), 9000);
    return () => clearTimeout(timer);
  }, [p, image]);
  return (
    <section
      aria-label={"Kết quả " + market}
      className="grid min-w-0 gap-2 border-t pt-3"
      aria-live="polite"
    >
      <b>{market}</b>
      <span>{result?.summary ?? "Đang đọc trang công khai…"}</span>
      {p && (
        <>
          <div className="flex gap-3 items-center">
            <img
              src={p.photo}
              alt={p.name}
              referrerPolicy="no-referrer"
              width={76}
              height={76}
              className="rounded-xl object-contain bg-white shrink-0"
              onLoad={(e) =>
                status(
                  e.currentTarget.naturalWidth > 0
                    ? "Đã tải ảnh nguồn"
                    : "Không đọc được ảnh",
                )
              }
              onError={() => status("Không tải được ảnh nguồn")}
            />
            <div className="min-w-0 break-words">
              <b>{p.name}</b>
              <small>
                {p.code} · {money(p)}
              </small>
              <small>{image}</small>
            </div>
          </div>
          <span>{result.detail}</span>
        </>
      )}
      {result && (
        <a
          href={p?.url ?? searchAddress(market, probeTerm)}
          target="_blank"
          rel="noreferrer"
        >
          {p ? "Đối chiếu sản phẩm" : "Mở trang tìm kiếm"} trên {market} ↗
        </a>
      )}
    </section>
  );
}

export function LiveCheck() {
  const [at, start] = useState(0);
  const [results, setResults] = useState<
    Partial<Record<PublicMarket, ProbeResult>>
  >({});
  const [copyNote, notify] = useState("");
  const report = useRef<HTMLDivElement>(null);
  const pending = !!at && probeMarkets.some((m) => !results[m]);
  function check() {
    if (pending) return;
    start(Date.now());
    notify("");
    setResults({});
    for (const market of probeMarkets) {
      void probeMarket(market).then((value) =>
        setResults((current) => ({ ...current, [market]: value })),
      );
    }
  }
  async function copy() {
    if (!report.current) return;
    try {
      await navigator.clipboard.writeText(report.current.innerText);
      notify("Đã sao chép kết quả. Bạn có thể dán vào cuộc trò chuyện.");
    } catch {
      notify("Không sao chép được. Hãy chụp màn hình kết quả.");
    }
  }
  const [open, toggle] = useState(location.hash === "#kiem-tra-san");
  useEffect(() => {
    function route() {
      const active = location.hash === "#kiem-tra-san";
      toggle(active);
      if (active)
        requestAnimationFrame(() =>
          document
            .getElementById("kiem-tra-san")
            ?.scrollIntoView({ block: "start" }),
        );
    }
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  return (
    <details
      id="kiem-tra-san"
      className="finder-help scroll-mt-20"
      open={open}
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>Kiểm tra trực tiếp Shopee và Lazada</summary>
      <div className="grid gap-3 min-w-0">
        <p>
          Thử tìm “{probeTerm}” trên từng sàn và đối chiếu một sản phẩm. Không
          đăng nhập, không dùng danh mục đã lưu.
        </p>
        <button
          type="button"
          className="primary w-full"
          disabled={pending}
          onClick={check}
        >
          {pending
            ? "Đang kiểm tra…"
            : at
              ? "Kiểm tra lại"
              : "Kiểm tra hai sàn"}
        </button>
        {at > 0 && (
          <>
            <div className="grid gap-3 min-w-0" ref={report}>
              <small>
                Bắt đầu lúc {new Date(at).toLocaleString("vi-VN")} · Chưa xác
                nhận phân loại và hoa hồng.
              </small>
              {probeMarkets.map((market) => (
                <Result
                  key={market + at}
                  market={market}
                  result={results[market]}
                />
              ))}
            </div>
            {!pending && (
              <button type="button" className="accent min-h-11" onClick={copy}>
                Sao chép kết quả
              </button>
            )}
            {copyNote && <small role="status">{copyNote}</small>}
            <small>
              Nếu chỉ mở được trang trên Safari, bạn có thể dùng “Đọc nhiều sản
              phẩm từ Safari” trong phần tìm hàng.
            </small>
          </>
        )}
      </div>
    </details>
  );
}
