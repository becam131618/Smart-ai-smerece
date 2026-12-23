import { LiveCheck } from "./LiveCheck";
import { LinkPreview } from "./LinkPreview";
import { ShortSource } from "./ShortSource";
import { ContentAssignment } from "./ContentAssignment";
import { clearPrices } from "./liveHistory";
import { comparePrice } from "./pricePins";
import { PricePinsPanel, usePricePins } from "./PricePinsPanel";
import { LocalPagesInput } from "./LocalPagesInput";
import { sharedListing } from "./shopeePage";
import {
  automaticMode,
  catalogOnly,
  huntModes,
  savedHuntMode,
  rememberMode,
  planQuick,
  primaryRoute,
  publicTargets,
  remainingFeeds,
  namedPublicMarket,
  leadingTopics,
} from "./quickHunt";
import { searchAddress, type PublicMarket } from "./publicMarket";
import type { Signal } from "./discovery";
import { PublicAlerts } from "./PublicAlerts";
import type { Trial } from "./PublicTrial";
import { clearPartnerCounters } from "./partnerTracking";
import { FeedReport } from "./FeedComparison";
import { clearCounters } from "./shopeeTracking";
import { eligibleShopee } from "./firstOffer";
import { MarketHub } from "./MarketHub";
import {
  feedMarkets,
  loadFeeds,
  scanFeeds,
  type Feed,
  type Market,
} from "./marketFeeds";
import type { Prepare } from "./offerDraft";
import { getHistory, type History } from "./shopeeHistory";
import { ShopeePanel } from "./ShopeePanel";
import {
  listingIds,
  privateHost,
  type ListingIds,
  type ShopeeAccess,
} from "./shopee";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Radar,
  Store,
  TrendingUp,
  Search,
  Settings2,
} from "lucide-react";
import { normalize, type Product } from "./model";
import { MarketResults } from "./MarketResults";
import { parseRequest, shortlist } from "./discovery";
import { discover, readInterest } from "./discoverySources";
import { shopping } from "./platforms";

type Report = Awaited<ReturnType<typeof discover>>;
function jump(id: string) {
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement) target.open = true;
  target?.scrollIntoView({ block: id === "nguon-san" ? "start" : "center" });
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

type SourcesProps = {
  primary: string;
  partners: string[];
  setPartners: (next: string[]) => void;
};
function Sources({ primary, partners, setPartners }: SourcesProps) {
  return (
    <details className="source-list">
      <summary>
        <Store /> Nguồn hàng và đăng nhập
      </summary>
      <b>{partners.length + Number(!!primary)} danh mục đã lưu</b>
      {primary && <small>Nguồn tự quét · {primary}</small>}
      {partners.map((url, i) => (
        <div key={url} className="row">
          <small className="min-w-0 break-all">
            {i + 1}. {url}
          </small>
          <button
            className="accent shrink-0"
            onClick={() => setPartners(partners.filter((v) => v !== url))}
          >
            Gỡ nguồn
          </button>
        </div>
      ))}
      <p className="mt-3">
        Đăng nhập trên trang chính thức. Quyền đọc dữ liệu được cấp riêng.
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
        Quét URL công khai rồi chọn “Thêm nguồn cho Tìm hàng”. Có thể dùng 4
        nguồn bổ sung cùng một nguồn tự quét.
      </small>
    </details>
  );
}

export function Finder({
  openResearchTask,
  sourceTarget,
  beginner,
  prepare,
  products,
  approve,
  campaign,
  team,
  primary,
  partners,
  setPartners,
}: SourcesProps & {
  openResearchTask: (id: string) => void;
  sourceTarget?: string;
  beginner: import("./ShopeeFirst").Beginner;
  prepare: Prepare;
  products: Product[];
  approve: (p: Product) => void;
  team: (code: string) => void;
  campaign: (code: string) => void;
}) {
  const requested = feedMarkets.find((m) => sourceTarget === "source:" + m);
  const pricePins = usePricePins();
  const [feeds, updateFeeds] = useState<Feed[]>();
  const [feedReadFailed, setFeedReadFailed] = useState(false);
  useEffect(() => {
    loadFeeds()
      .then(updateFeeds)
      .catch(() => {
        setFeedReadFailed(true);
        notice("Không đọc được nguồn đã lưu.");
      });
    const openHub = () => {
      if (location.hash === "#nguon-san")
        requestAnimationFrame(() => jump("nguon-san"));
    };
    if (requested) requestAnimationFrame(() => jump("nguon-san"));
    else openHub();
    window.addEventListener("hashchange", openHub);
    return () => window.removeEventListener("hashchange", openHub);
  }, [requested]);
  const [hubKey, resetHub] = useState(0);
  const [apiState, setApiState] = useState("");
  const shopeeFeed = feeds?.find((f) => f.market === "Shopee");
  const [initial, init] = useState<Market>(requested ?? "Shopee");
  function setupMarket(market: Market, openTrial = false) {
    init(market);
    resetHub((n) => n + 1);
    requestAnimationFrame(() => {
      jump("nguon-san");
      if (openTrial) jump("public-trial");
    });
  }
  const [access, connect] = useState<ShopeeAccess>();
  const [history, setHistory] = useState<History>();
  const [topicsOnly, setTopicsOnly] = useState(false);
  useEffect(() => {
    getHistory()
      .then(setHistory)
      .catch(() => notice("Không đọc được mốc Shopee trên thiết bị."));
  }, []);
  const [huntMode, setHuntMode] = useState(savedHuntMode);
  const [topicFilter, filterTopic] = useState("");
  const [quickInfo, inform] = useState<{
    markets: PublicMarket[];
    term: string;
    topics?: Signal[];
  }>();
  const [text, setText] = useState("");
  const [report, show] = useState<Report>();
  const [message, notice] = useState("");
  const [busy, run] = useState(false);

  const [firstCode, pickFirst] = useState("");
  const [selected, select] = useState<Product>();
  const current = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [],
  );
  const otherSources = !!(primary || partners.length || access || history);
  const feedsOnly = !!feeds?.length && !otherSources;
  const autoMode = automaticMode(huntMode, feeds ?? [], otherSources);
  const needsCatalog =
    catalogOnly(huntMode) && !feeds?.some((f) => f.market === huntMode);
  const hasCatalog = feeds?.some(
    (f) =>
      f.market === huntMode ||
      (huntMode === "Cả hai" &&
        (f.market === "Shopee" || f.market === "Lazada")),
  );
  const autoHint = needsCatalog
    ? "Cần danh mục được phép đọc từ " + huntMode + "."
    : huntMode === "Shopee" && access
      ? "Đọc ưu đãi qua API Shopee đã bật và các nguồn Shopee đã lưu."
      : autoMode === "Tổng hợp"
        ? feedsOnly
          ? "Quét danh mục đã nối của " +
            feeds.length +
            " sàn. Tệp trên máy giữ dữ liệu lần nhập cuối."
          : "Dò chủ đề trên Wikipedia, tìm trên Tiki và đọc các nguồn đã thiết lập."
        : huntMode === "Cả hai" &&
            hasCatalog &&
            (!shopeeFeed || !feeds?.some((f) => f.market === "Lazada"))
          ? "Quét danh mục " +
            (shopeeFeed ? "Shopee" : "Lazada") +
            " và dò chủ đề trên Wikipedia để tìm trên " +
            (shopeeFeed ? "Lazada" : "Shopee") +
            "."
          : hasCatalog
            ? "Quét danh mục đã nối. Tệp trên máy giữ dữ liệu lần nhập cuối."
            : "Dò chủ đề tăng lượt đọc trên Wikipedia rồi tìm trên " +
              (autoMode === "Cả hai" ? "Shopee và Lazada" : autoMode) +
              ". Sàn có thể chặn truy cập.";
  async function search(
    files?: File[],
    action?: "auto" | "topics" | "saved" | "feeds" | "shopee" | "growth",
    market?: Market,
    trial?: Parameters<Trial>[0],
    exact?: ListingIds,
    lookup?: import("./linkLookup").LinkLookup,
  ) {
    const automatic = action === "auto";
    const growth = action === "growth";
    const mainSearch =
      !files && !trial && !market && (!action || growth || automatic);
    let quick = false;
    filterTopic("");
    inform(undefined);
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    let timer: number | undefined;
    notice("");
    show(undefined);
    select(undefined);

    run(true);
    try {
      const onlyTopics = action === "topics";
      setTopicsOnly(onlyTopics);
      const q = parseRequest(
        exact || automatic
          ? ""
          : (trial?.keyword ??
              (onlyTopics ? "Shopee" : action === "saved" ? "" : text)),
      );
      const named =
        mainSearch &&
        !growth &&
        huntMode === "Tổng hợp" &&
        !primary &&
        !partners.length &&
        feeds &&
        !(q.market === "shopee" && (access || history))
          ? namedPublicMarket(q, feeds)
          : undefined;
      const targetMode = automatic ? autoMode : (named ?? huntMode);
      if (mainSearch && catalogOnly(targetMode)) {
        market = targetMode;
        if (!feeds?.some((f) => f.market === market))
          throw Error("Hãy kết nối danh mục " + market + " trước khi tìm.");
      }
      const route = mainSearch
        ? primaryRoute(targetMode, !!access, growth)
        : undefined;
      quick = route === "saved";
      timer = window.setTimeout(
        () => controller.abort(),
        quick ? 18000 : 12000,
      );
      const mode =
        route ??
        (automatic
          ? feedsOnly
            ? "feeds"
            : undefined
          : action === "growth"
            ? market
              ? "feeds"
              : undefined
            : action);
      const onlyShopee = mode === "shopee";
      if (trial?.market === "both" && trial.localPages) {
        const markets = trial.localPages.markets.filter(
          (m) => !q.market || normalize(m) === q.market,
        );
        if (!markets.length)
          throw Error("Tên sàn trong yêu cầu khác lựa chọn.");
        if (q.minimum != null)
          throw Error(
            "Trang công khai không xác minh được hoa hồng. Bỏ điều kiện hoa hồng để đọc trang.",
          );
        trial = { ...trial, localPages: { ...trial.localPages, markets } };
      }
      if (growth) q.salesOnly = true;
      const plan = quick ? planQuick(targetMode, q, feeds ?? []) : undefined;
      if (plan?.markets.length === 1) market = plan.markets[0];
      const targets = plan ? publicTargets(plan, q) : [];
      // Only prefetch when these feeds are required regardless of page results.
      const prepared =
        plan?.direct && targets.length
          ? scanFeeds(plan.selected, q.market, controller.signal)
          : undefined;
      let publicError = "";
      let topics: Signal[] = [];
      if (targets.length) {
        if (!q.term) {
          try {
            const signals = await readInterest(
              q.titles,
              AbortSignal.timeout(6500),
            ).catch(() => {
              throw Error(
                "Chưa đọc được xu hướng Wikipedia. Nhập mặt hàng để tìm trực tiếp trên sàn.",
              );
            });
            topics = leadingTopics(q, signals);
          } catch (e) {
            if (!plan?.selected.length) throw e;
            publicError =
              targets.join(" và ") +
              " · " +
              (e instanceof Error ? e.message : "Thiếu dữ liệu xu hướng.");
          }
          if (current.current !== controller || controller.signal.aborted)
            return;
        }
        if (!publicError) {
          inform({ markets: targets, term: q.term, topics });
          trial = {
            market: targets.length === 1 ? targets[0] : "both",
            keyword: automatic ? "" : text,
          };
        }
      }
      if (
        files &&
        (files.length > 5 ||
          files.some(
            (f) =>
              f.size > (/\.webarchive$/i.test(f.name) ? 30000000 : 5000000),
          ) ||
          files.reduce((size, f) => size + f.size, 0) > 30000000)
      )
        throw Error(
          "Chọn tối đa 5 tệp, mỗi tệp CSV, JSON hoặc HTML tối đa 5 MB. Tổng tối đa 30 MB.",
        );
      if (market) {
        if (q.market && q.market !== normalize(market)) {
          throw Error(
            "Yêu cầu đang ghi tên sàn khác. Hãy sửa ô tìm hàng trước khi quét " +
              market +
              ".",
          );
        }
        q.market = normalize(market);
      }
      const urls = [
        ...new Set(
          [primary, ...partners].filter((u) => u.startsWith("https://")),
        ),
      ];
      let batch;
      if (trial) {
        const { readTrial } = await import("./publicMarket");
        try {
          batch =
            plan && topics.length
              ? await (await import("./topicScan")).scanTopics(targets, topics)
              : await readTrial({ ...trial, keyword: q.term });
        } catch (error) {
          if (!plan?.selected.length || controller.signal.aborted) throw error;
          publicError =
            error instanceof Error
              ? error.message
              : "Không đọc được trang công khai.";
        }
      }
      if (trial && controller.signal.aborted)
        throw Error("Đã hết thời gian đọc trang. Thử bản lưu Safari.");
      if (batch) {
        const { publicEvidence } = await import("./publicEvidence");
        const match = publicEvidence(feeds ?? [], history, Date.now());
        for (const group of batch.batches)
          group.rows = group.rows.map((item) => {
            const row = match(item);
            const pin = pricePins.pins.find((v) => v.p.code === row.p.code);
            if (!pin) return row;
            const note =
              "So với mốc lưu " +
              new Date(pin.at).toLocaleString("vi-VN") +
              " · " +
              comparePrice(pin.p.price, row.p.price);
            return {
              ...row,
              change: [row.change, note].filter(Boolean).join(" · "),
            };
          });
      }
      const catalogs = plan ? remainingFeeds(plan, batch?.batches ?? []) : [];
      const result = await discover(
        q,
        exact ? (files ?? []) : mode ? [] : (files ?? urls),
        controller.signal,
        !!files || mode === "saved" || mode === "feeds",
        files || (mode && !onlyShopee) ? undefined : access,
        trial || catalogs.length || files || onlyTopics || mode === "feeds"
          ? undefined
          : history,
        plan
          ? catalogs
          : !files && (!mode || mode === "feeds" || onlyShopee)
            ? feeds
            : [],
        onlyShopee,
        batch,
        exact,
        lookup ? Promise.resolve([lookup.scan]) : prepared,
      );
      if (current.current === controller) {
        if (plan && catalogs.length) {
          if (publicError) result.issues.unshift(publicError);
          const missing = plan.markets.filter(
            (m) =>
              !plan.selected.some((f) => f.market === m) &&
              !targets.includes(m),
          );
          result.issues.unshift(
            (batch
              ? "Đã thử đọc danh mục " +
                catalogs.map((f) => f.market).join(", ") +
                " cùng kết quả công khai. "
              : publicError
                ? "Đã chuyển sang danh mục đã kết nối. "
                : "Đã chọn danh mục theo yêu cầu. ") +
              (missing.length
                ? "Chưa có danh mục " + missing.join(", ") + ". "
                : "") +
              "Giá và hoa hồng do nguồn cung cấp, cần kiểm tra lại trên sàn.",
          );
        }
        if (trial) setText(trial.keyword);
        show(result);
        if (result.shopeeStatus)
          setApiState(
            result.shopeeStatus +
              " · " +
              new Date(result.at).toLocaleTimeString("vi-VN"),
          );
        if (files || access || mode || history)
          window.requestAnimationFrame(() =>
            document
              .getElementById("offer-status")
              ?.scrollIntoView({ block: "start" }),
          );
      }
    } catch (err) {
      if (current.current === controller) {
        if (trial && !quick) throw err;
        notice(err instanceof Error ? err.message : "Không thể tìm hàng.");
        requestAnimationFrame(() => jump("finder-message"));
      }
    } finally {
      clearTimeout(timer);
      if (current.current === controller) run(false);
    }
  }
  const readPublic: Trial = (request) =>
    search(
      undefined,
      "saved",
      request.market === "both" ? undefined : request.market,
      request,
    );
  const shared = sharedListing(text);
  async function readShared(file?: File) {
    if (!shared || shared.short || busy) return;
    try {
      await search(undefined, "saved", shared.market, {
        market: shared.market,
        keyword: "",
        address: shared.url,
        file,
      });
    } catch (error) {
      notice(
        error instanceof Error ? error.message : "Không đọc được sản phẩm.",
      );
    }
  }
  const allRows = report
    ? shortlist(report.offers, products, report.q, report.at)
    : [];
  const rows = topicFilter
    ? allRows.filter((r) => r.topic === topicFilter)
    : allRows;
  const localBatch =
    report?.localOnly &&
    !report.scans &&
    !report.shopeeOnly &&
    report.catalog &&
    report.offers.length > 0 &&
    (report.publicMarket || report.offers.every((o) => o.shopee));
  function refilter() {
    if (!report) return;
    try {
      const q = parseRequest(text);
      const at = Date.now();
      const offers = report.offers.filter(
        (o) => !o.shopee?.ends || o.shopee.ends > at,
      );
      show({
        ...report,
        offers,
        q,
        at,
        issues:
          offers.length === report.offers.length
            ? report.issues
            : [...report.issues, "Đã bỏ ưu đãi hết hạn."],
      });
      notice("");
      requestAnimationFrame(() => jump("offer-status"));
    } catch (e) {
      notice((e as Error).message);
    }
  }
  const saved =
    selected &&
    products.find((p) => p.code === selected.code && p.url === selected.url);
  const resultProps = {
    workspace: beginner,
    prepare,
    team,
    maxPrice: report?.q.max,
    stock: products,
    rows,
    approve: (p: Product) => {
      approve(p);
      select(p);
    },
  };
  return (
    <section id="finder" className="finder scroll-mt-20">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (shared) void readShared();
          else if (localBatch) refilter();
          else void search();
        }}
      >
        <div className="flex items-center gap-3">
          <i>
            <Radar />
          </i>
          <div>
            <strong>THỊ TRƯỜNG VIỆT NAM</strong>
            <h2>Chọn nguồn hàng</h2>
          </div>
        </div>
        <div
          role="group"
          aria-label="Nguồn tìm hàng"
          className="markets-filter hunt-sources"
        >
          {huntModes.map((mode) => (
            <button
              key={mode}
              type="button"
              className="min-h-11 rounded-lg"
              aria-pressed={huntMode === mode}
              disabled={busy}
              onClick={() => {
                setHuntMode(mode);
                filterTopic("");
                inform(undefined);
                show(undefined);
                notice(
                  rememberMode(mode) ? "" : "Chỉ nhớ lựa chọn trong phiên này.",
                );
              }}
            >
              {mode === "Cả hai" ? "Shopee + Lazada" : mode}
            </button>
          ))}
        </div>
        {!shared && (
          <>
            <div className="grid gap-2">
              {needsCatalog ? (
                <button
                  type="button"
                  className="primary w-full"
                  disabled={busy || !feeds}
                  onClick={() => setupMarket(huntMode)}
                >
                  <Store /> Kết nối {huntMode}
                </button>
              ) : (
                <button
                  type="button"
                  className="primary w-full"
                  disabled={busy || (!feeds && !feedReadFailed)}
                  onClick={() => {
                    setText("");
                    void search(undefined, "auto");
                  }}
                >
                  <Radar /> Săn tự động
                </button>
              )}
              <small>{autoHint}</small>
              {!needsCatalog && (
                <small>
                  Xếp hạng theo quy tắc. Cần số bán hai tuần để xác nhận tăng
                  trưởng.
                </small>
              )}
            </div>
            <div className="hunt-divider">Hoặc tìm theo yêu cầu</div>
          </>
        )}
        <input
          type="search"
          aria-label="Yêu cầu tìm hàng"
          placeholder={
            catalogOnly(huntMode)
              ? "Nhập tên và mức giá"
              : "Tên hàng, giá hoặc liên kết"
          }
          value={text}
          disabled={busy}
          maxLength={140}
          autoComplete="off"
          onPaste={(e) => {
            const raw = e.clipboardData.getData("text/plain");
            if (!/https?:\/\//i.test(raw)) return;
            e.preventDefault();
            const parsed = sharedListing(raw);
            show(undefined);
            filterTopic("");
            inform(undefined);
            setText(parsed?.url ?? "");
            notice(
              parsed
                ? ""
                : "Hãy dán một liên kết sản phẩm Shopee hoặc Lazada hợp lệ.",
            );
          }}
          onChange={(e) => {
            setText(e.target.value);
            filterTopic("");
            inform(undefined);
            if (!localBatch || /https?:/i.test(e.target.value)) show(undefined);
            notice("");
          }}
        />
        {message && (
          <p role="alert" id="finder-message">
            {message}
          </p>
        )}
        {shared ? (
          <div className="team-result grid gap-2 min-w-0">
            <a href={shared.url} target="_blank" rel="noreferrer">
              Mở sản phẩm trên {shared.market} ↗
            </a>
            {shared.market === "Shopee" &&
              shopeeFeed &&
              "url" in shopeeFeed && (
                <LinkPreview
                  key={shared.url + ":" + shopeeFeed.at}
                  link={shared.url}
                  feed={shopeeFeed}
                  disabled={busy}
                  reset={() => {
                    show(undefined);
                    notice("");
                  }}
                  confirm={(lookup) =>
                    void search(
                      undefined,
                      "feeds",
                      "Shopee",
                      undefined,
                      lookup.ids,
                      lookup,
                    )
                  }
                />
              )}
            {shared.short ? (
              <>
                <p>
                  Liên kết rút gọn chưa có mã sản phẩm. Nếu danh mục chưa khớp,
                  mở trang trong Safari rồi sao chép địa chỉ đầy đủ và dán lại
                  vào ô tìm hàng.
                </p>
                <ShortSource
                  key={shared.url}
                  market={shared.market}
                  short={shared.url}
                  feed={shopeeFeed}
                  reset={() => {
                    show(undefined);
                    notice("");
                  }}
                  disabled={busy}
                  archive={(file, p) =>
                    readPublic({
                      market: shared.market,
                      keyword: "",
                      file,
                      address: p.url,
                    })
                  }
                  catalog={(file, p) =>
                    search(
                      file ? [file] : undefined,
                      file ? "shopee" : "feeds",
                      "Shopee",
                      undefined,
                      listingIds(p.code),
                    )
                  }
                />
              </>
            ) : (
              <>
                <button
                  type="submit"
                  className="primary w-full"
                  disabled={busy}
                >
                  {busy ? "Đang đọc…" : "Đọc sản phẩm " + shared.market}
                </button>
                <small>
                  Chỉ đọc trang sản phẩm trên {shared.market}, bỏ tham số theo
                  dõi. Nếu không đọc được, lưu trang bằng Safari rồi chọn tệp
                  bên dưới.
                </small>
                <label>
                  Đối chiếu bản lưu {shared.market}
                  <input
                    type="file"
                    disabled={busy}
                    accept=".webarchive,.html,.htm"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void readShared(file);
                    }}
                  />
                </label>
              </>
            )}
            <button
              type="button"
              className="accent"
              disabled={busy}
              onClick={() => {
                setText("");
                notice("");
              }}
            >
              Xóa liên kết
            </button>
          </div>
        ) : (
          <>
            {quickInfo && !busy && (
              <div className="team-result grid gap-2" id="quick-hunt">
                {(quickInfo.topics?.length
                  ? quickInfo.topics
                  : [undefined]
                ).map((topic) => {
                  const term = topic?.title ?? quickInfo.term;
                  return (
                    <div key={term} className="grid gap-1">
                      {topic && (
                        <>
                          <b>
                            {term} · +{topic.growth}%
                          </b>
                          <small>
                            Wikipedia · {topic.before} → {topic.now} lượt đọc
                            qua hai tuần đến {topic.end}. Chưa xác minh tăng
                            lượt bán.
                          </small>
                        </>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {quickInfo.markets.map((name) => (
                          <a
                            href={searchAddress(name, term)}
                            target="_blank"
                            rel="noreferrer"
                            key={name}
                            className="inline-flex items-center min-h-11"
                          >
                            Mở “{term}” trên {name} ↗
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {message && (
                  <button
                    type="button"
                    className="accent"
                    onClick={() => setupMarket(quickInfo.markets[0], true)}
                  >
                    Dùng bản lưu Safari hoặc dán sản phẩm
                  </button>
                )}
              </div>
            )}
            {localBatch && (
              <button className="accent w-full" type="submit">
                Lọc lại trên danh sách {report.publicMarket || "Shopee"} vừa đọc
              </button>
            )}
            <button
              className="primary w-full hunt-manual"
              type={localBatch ? "button" : "submit"}
              onClick={localBatch ? () => void search() : undefined}
              disabled={
                busy ||
                needsCatalog ||
                (!feeds && !feedReadFailed && huntMode !== "Tổng hợp")
              }
            >
              <Search className={busy ? "animate-spin" : ""} />
              {busy ? "Đang tìm…" : "Tìm hàng"}
            </button>
            {!catalogOnly(huntMode) && (
              <small>
                {huntMode === "Tổng hợp"
                  ? "Tìm chung có thể gửi từ khóa đến Wikipedia và Tiki. Ghi tên sàn để tìm trên Shopee hoặc Lazada khi chưa có nguồn."
                  : huntMode === "Shopee" && access
                    ? "Từ khóa gửi qua API Shopee."
                    : "Tìm theo tên trên trang công khai. Khi bị chặn, thử danh mục đã nối."}
              </small>
            )}
            {!catalogOnly(huntMode) && (
              <LocalPagesInput
                mode={huntMode}
                keyword={text}
                busy={busy}
                trial={readPublic}
              />
            )}
            <details className="hunt-options">
              <summary>
                <Settings2 /> Bộ lọc và nguồn nâng cao
              </summary>
              <div className="grid gap-2">
                <button
                  type="button"
                  className="accent w-full min-h-11"
                  disabled={busy || !feeds}
                  onClick={() => void search(undefined, "growth")}
                >
                  <TrendingUp /> Tìm hàng tăng lượt bán
                </button>
                <small>
                  So sánh hai tuần từ nguồn đã nối. Có thể để trống ô tìm kiếm.
                </small>
                <button
                  type="button"
                  className="accent w-full min-h-11"
                  disabled={busy || !feeds}
                  onClick={() =>
                    feeds?.length
                      ? void search(undefined, "feeds")
                      : setupMarket("Shopee")
                  }
                >
                  {feeds?.length
                    ? "Quét danh mục đã lưu (" + feeds.length + " sàn)"
                    : "Thiết lập nguồn hàng 4 sàn"}{" "}
                  →
                </button>
                {!!feeds?.length && (
                  <button
                    type="button"
                    className="accent min-h-11 w-full"
                    disabled={busy}
                    onClick={() => jump("nguon-san")}
                  >
                    Trung tâm nguồn hàng →
                  </button>
                )}
                <div className="shopee-run">
                  <div className="row">
                    <b>Săn hàng Shopee</b>
                    <button
                      className="accent"
                      type="button"
                      disabled={busy}
                      onClick={() => jump("shopee-affiliate")}
                    >
                      Hồ sơ và API →
                    </button>
                  </div>
                  <small>
                    {shopeeFeed
                      ? "url" in shopeeFeed
                        ? "URL đã lưu · " + new URL(shopeeFeed.url).hostname
                        : "Tệp trên máy · " +
                          shopeeFeed.count +
                          " mục · " +
                          new Date(shopeeFeed.at).toLocaleDateString("vi-VN")
                      : "Chưa lưu danh mục Shopee"}
                  </small>
                  <small>
                    {access
                      ? apiState || "Đã bật API · Chưa kiểm tra quyền đọc"
                      : privateHost(location.origin)
                        ? "API chưa bật"
                        : "API cần máy chủ riêng"}
                  </small>
                  <button
                    className="primary w-full"
                    type="button"
                    disabled={busy}
                    onClick={() => void search(undefined, "shopee")}
                  >
                    Săn riêng Shopee
                  </button>
                  <small>
                    Chỉ quét API đã bật, danh mục Shopee và mốc đã lưu. Không
                    gửi từ khóa đến Tiki hay Wikipedia.
                  </small>
                  <button
                    type="button"
                    className="accent w-full"
                    disabled={busy || !feeds}
                    onClick={() => setupMarket("Shopee")}
                  >
                    {shopeeFeed
                      ? "Quản lý nguồn Shopee"
                      : "Thêm tệp hoặc URL Shopee"}
                  </button>
                </div>
              </div>
            </details>
          </>
        )}
      </form>
      <PricePinsPanel
        state={pricePins}
        busy={busy}
        trial={readPublic}
        notice={notice}
      />
      <LiveCheck />
      <MarketHub
        trial={readPublic}
        suggestedTerm={quickInfo?.topics?.[0]?.title ?? quickInfo?.term}
        key={hubKey}
        initial={initial}
        stock={products}
        feeds={feeds ?? []}
        disabled={busy || !feeds}
        change={(next) => {
          updateFeeds(next);
          show(undefined);
          notice("");
        }}
        growth={(market) => void search(undefined, "growth", market)}
        search={(market) => void search(undefined, "feeds", market)}
      />
      <ShopeePanel
        lookup={(ids, file) =>
          void search(
            file ? [file] : undefined,
            "shopee",
            undefined,
            undefined,
            ids,
          )
        }
        feed={shopeeFeed}
        setup={() => setupMarket("Shopee")}
        hunt={() => void search(undefined, "shopee")}
        beginner={{ ...beginner, code: firstCode, pick: pickFirst }}
        query={text}
        access={access}
        connect={(next) => {
          connect(next);
          setApiState("");
          show(undefined);
          notice("");
          if (next)
            requestAnimationFrame(() =>
              document.getElementById("shopee-affiliate")?.scrollIntoView(),
            );
        }}
        busy={busy}
        status={apiState}
        reportCheck={setApiState}
        trends={() => void search(undefined, "topics")}
        weeks={{
          history,
          busy,
          refresh: (next) => {
            setHistory(next);
            show(undefined);
            notice("");
          },
          view: () => void search(undefined, "saved"),
        }}
        scanPage={() =>
          document.querySelector<HTMLInputElement>("#shopee-page-file")?.click()
        }
        files={() => {
          jump("supplier-files");
          document
            .querySelector<HTMLInputElement>("#supplier-files input")
            ?.click();
        }}
        share={() => jump("share-source")}
      />
      <input
        hidden
        type="file"
        id="shopee-page-file"
        aria-label="Chọn trang Shopee đã lưu"
        accept=".webarchive,.html,.htm,application/x-webarchive,text/html"
        disabled={busy}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (file) void search([file]);
        }}
      />
      <Sources
        primary={primary}
        partners={partners}
        setPartners={setPartners}
      />
      <details className="finder-help" id="supplier-files">
        <summary>Phân tích tệp nhà cung cấp</summary>
        <p>
          Dùng tiêu chí ở trên cho tối đa 5 tệp CSV hoặc JSON. Tệp được đọc trên
          thiết bị. Ảnh tải từ nguồn khi hiển thị.
        </p>
        <small>
          Cần mã, tên, giá và liên kết HTTPS. Để đo tăng trưởng, dùng đủ ba cột
          số bán và ngày kết thúc theo mẫu. Định dạng ngày YYYY-MM-DD.
        </small>
        <a
          download="danh-muc-tuan.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              "\uFEFFMã sản phẩm,Tên sản phẩm,Giá bán,Ngành hàng,Nhà bán,Hoa hồng,Link sản phẩm,Ảnh sản phẩm,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\r\n",
            )
          }
        >
          Tải mẫu cột theo tuần
        </a>
        <label>
          Chọn tệp để phân tích
          <input
            type="file"
            multiple
            disabled={busy}
            accept=".csv,.json,text/csv,application/json"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) void search(files);
            }}
          />
        </label>
      </details>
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
          Thử nhập “tai nghe có lượt bán tăng”. Bộ lọc “Lượt bán tăng” cần hai
          tuần liên tiếp kết thúc trong 7 ngày đã qua theo giờ Việt Nam. Tuần
          trước có ít nhất 10 lượt bán, tuần sau tăng tối thiểu 5 lượt và 10%.
        </p>
        <p>
          Khi đủ điều kiện, ứng dụng thử tìm trên Tiki theo từ khóa hoặc hai chủ
          đề tăng cao nhất. Nếu không có chủ đề tăng, ứng dụng thử nhóm điện gia
          dụng. Chưa lấy hoa hồng từ Tiki.
        </p>
      </details>

      {saved && (
        <div id="approved-offer">
          <ContentAssignment key={saved.code} {...beginner} p={saved} />
          {eligibleShopee(saved) && (
            <button
              className="accent w-full"
              onClick={() => {
                pickFirst(saved.code);
                jump("shopee-affiliate");
                requestAnimationFrame(() =>
                  document
                    .getElementById("first-offer")
                    ?.scrollIntoView({ block: "start" }),
                );
              }}
            >
              Kiểm tra hoa hồng · {saved.code}
            </button>
          )}
          <button className="primary w-full" onClick={() => team(saved.code)}>
            Giao việc cho 7 nhân viên AI
          </button>
          <button
            className="accent w-full"
            onClick={() => campaign(saved.code)}
          >
            Đã duyệt {saved.code} · Mở chiến dịch →
          </button>
        </div>
      )}
      {report && (
        <div className="space-y-3" key={report.at}>
          <div role="status" id="offer-status" className="scroll-mt-20">
            <h2>
              {topicsOnly
                ? "Gợi ý để tìm trên Shopee"
                : report.loadedProducts
                  ? rows.length + " sản phẩm mới phù hợp"
                  : "Chưa có dữ liệu sản phẩm"}
            </h2>
            <small>
              {[
                report.exactCode || report.q.term || "Tự động",
                report.q.market,
                report.q.salesOnly ? "Lượt bán tăng" : "",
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
            {quickInfo?.topics?.map((topic) => (
              <small key={topic.title}>
                {topic.title} · Wikipedia tăng {topic.growth}% trong 7 ngày so
                với 7 ngày trước. Đây là tín hiệu quan tâm, chưa phải lượt bán.
              </small>
            ))}
            {quickInfo?.topics && quickInfo.topics.length > 1 && (
              <div
                role="group"
                aria-label="Lọc chủ đề"
                className="flex flex-wrap gap-2 my-2"
              >
                {["", ...quickInfo.topics.map((t) => t.title)].map((title) => {
                  const count = title
                    ? allRows.filter((r) => r.topic === title).length
                    : allRows.length;
                  return (
                    <button
                      type="button"
                      key={title}
                      className={
                        (topicFilter === title ? "primary" : "accent") +
                        " min-h-11"
                      }
                      aria-pressed={topicFilter === title}
                      onClick={() => filterTopic(title)}
                    >
                      {title || "Tất cả"} ({count})
                    </button>
                  );
                })}
              </div>
            )}
            {report.issues.map((m, i) => (
              <small key={i + "-" + m}>{m}</small>
            ))}
            {report.q.salesOnly && (
              <small>
                Tuần trước từ 10 lượt bán, tuần sau tăng ít nhất 5 lượt và 10%.
                Chỉ xét kỳ đã kết thúc trong 7 ngày qua.
              </small>
            )}
            {report.q.salesOnly &&
              !report.shopeeOnly &&
              !report.localOnly &&
              !report.loadedProducts && (
                <button
                  className="accent w-full"
                  onClick={() =>
                    setupMarket(
                      feedMarkets.find(
                        (m) => normalize(m) === report.q.market,
                      ) ?? "Shopee",
                    )
                  }
                >
                  Chọn nguồn để tìm theo lượt bán →
                </button>
              )}
            {(report.priceCount > 0 ||
              report.shopeeOnly ||
              report.tracking ||
              report.partnerTracking) && (
              <div className="shopee-receipt">
                {report.shopeeOnly && report.loadedProducts && (
                  <p>
                    {report.offers.length} mục từ nguồn · {rows.length} mục mới
                    sau khi lọc và loại trùng kho.
                  </p>
                )}
                {report.priceCount > 0 && (
                  <small>
                    Đã ghi nhận giá trực tuyến cho {report.priceCount} mục. Mở
                    Lịch sử giá trên thẻ sản phẩm để xem.
                  </small>
                )}
                {report.tracking && (
                  <small>
                    Đã ghi {report.tracking.count} mốc bộ đếm trực tuyến Shopee
                    · {report.tracking.matched} mục đủ hai tuần ·{" "}
                    {report.tracking.resets} mục có bộ đếm giảm.
                  </small>
                )}
                {report.partnerTracking && (
                  <small>
                    {report.partnerTracking.markets} ·{" "}
                    {report.partnerTracking.added} mốc mới hoặc cập nhật ·{" "}
                    {report.partnerTracking.matched} mục đủ hai tuần ·{" "}
                    {report.partnerTracking.resets} bộ đếm giảm ·{" "}
                    {report.partnerTracking.skipped} mốc bỏ qua do quá 24 giờ,
                    sai thời gian hoặc mâu thuẫn.
                  </small>
                )}
                {(report.tracking || report.partnerTracking) && (
                  <small>
                    Quét lại cùng giờ mỗi ngày. Chỉ ước tính tăng trưởng từ ba
                    ngày đã kết thúc cách nhau 7 ngày. Tổng đã bán riêng lẻ
                    không chứng minh xu hướng.
                  </small>
                )}
                {(report.priceCount > 0 ||
                  report.tracking ||
                  report.partnerTracking) && (
                  <button
                    className="accent w-full"
                    onClick={async () => {
                      if (
                        !confirm(
                          "Xóa lịch sử giá và các mốc bộ đếm tự động của Shopee, Lazada và TikTok Shop trên thiết bị? Kho và mốc từ tệp vẫn được giữ.",
                        )
                      )
                        return;
                      try {
                        await Promise.all([
                          clearPrices(),
                          clearCounters(),
                          clearPartnerCounters(),
                        ]);
                        show(undefined);
                        notice("Đã xóa mốc bộ đếm tự động.");
                        jump("finder");
                      } catch {
                        notice("Không xóa được mốc bộ đếm.");
                      }
                    }}
                  >
                    Xóa mốc tự động
                  </button>
                )}
                {!report.loadedProducts && (
                  <div>
                    <button
                      className="accent w-full"
                      onClick={() => setupMarket("Shopee")}
                    >
                      Thiết lập danh mục Shopee →
                    </button>
                    <button
                      className="accent w-full"
                      onClick={() =>
                        document
                          .querySelector<HTMLInputElement>("#shopee-page-file")
                          ?.click()
                      }
                    >
                      Đọc trang Shopee đã lưu từ Safari
                    </button>
                    <small>
                      Chọn tệp WebArchive hoặc HTML công khai có thông tin sản
                      phẩm. Ảnh tải từ nguồn.
                    </small>
                  </div>
                )}
              </div>
            )}
            {!report.scans &&
              !report.shopeeOnly &&
              !topicsOnly &&
              !report.catalog &&
              !report.shopeeStatus &&
              (!rows.length || report.q.minimum != null) && (
                <small>
                  Chưa nối danh mục. Cần nguồn đối tác để lọc số bán theo tuần,
                  hoa hồng hoặc lấy sản phẩm Shopee, Lazada, TikTok Shop hay
                  Droppii.
                </small>
              )}
          </div>
          {report.publicMarket && (
            <PublicAlerts
              {...beginner}
              campaign={campaign}
              offers={report.publicOffers}
              unavailable={report.unavailable}
              at={report.at}
            />
          )}
          {report.scans ? (
            <FeedReport
              {...resultProps}
              scans={report.scans}
              pages={report.publicPages}
              setup={setupMarket}
            />
          ) : (
            <MarketResults
              key={topicFilter}
              openResearchTask={openResearchTask}
              {...resultProps}
              publicTrial={!!report.publicMarket}
              pricePins={report.publicMarket ? pricePins : undefined}
            />
          )}
          {!report.localOnly && !report.shopeeOnly && !report.q.salesOnly && (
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
              {topicsOnly && !report.signals.length && (
                <div className="market-links mt-3">
                  <small>
                    Chọn nhóm để tự xem trên Shopee. Các nhóm này chưa có tín
                    hiệu tăng.
                  </small>
                  {[
                    "Gia dụng",
                    "Công nghệ",
                    "Làm đẹp",
                    "Thể thao",
                    "Thời trang",
                  ].map((name) => (
                    <a
                      key={name}
                      target="_blank"
                      rel="noreferrer"
                      href={shopping[0].search + encodeURIComponent(name)}
                    >
                      {name}
                      <ArrowUpRight />
                    </a>
                  ))}
                </div>
              )}
              {report.signals.slice(0, 5).map((s) => (
                <details key={s.title} open={topicsOnly || undefined}>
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
          )}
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
