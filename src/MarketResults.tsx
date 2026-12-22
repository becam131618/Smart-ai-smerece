import { affiliatePicks } from "./affiliatePicks";
import { priceDrops } from "./priceDrops";
import { PriceTimeline } from "./PriceTimeline";
import { ResearchPicks } from "./ResearchPicks";
import type { PinState } from "./PricePinsPanel";
import { ResearchCard } from "./ResearchCard";
import { rankPublic } from "./publicResearch";
import { pricePicks } from "./publicMarket";
import type { Prepare } from "./offerDraft";
import { OfferDraftActions } from "./OfferDraftActions";
import { analyzeShopee, prioritizeShopee } from "./shopeeAnalysis";
import { ShopeeReview } from "./ShopeeReview";
import { useState } from "react";
import { ArrowUpRight, GitCompareArrows } from "lucide-react";
import { Photo } from "./Photo";
import { money } from "./services";
import { identify, payout } from "./scout";
import { rateOf } from "./catalog";
import { salesText } from "./marketEvidence";
import type { Candidate } from "./discovery";
import { OfferCampaign } from "./OfferCampaign";
import type { Product, Props } from "./model";

function priceLabel(row: Candidate) {
  const { p, shopee } = row;
  return shopee && shopee.max > p.price
    ? p.price.toLocaleString("vi-VN") +
        " – " +
        shopee.max.toLocaleString("vi-VN") +
        " ₫"
    : money(p);
}
function seller(p: Product) {
  return p.seller || p.research?.supplier || "Chưa rõ nhà bán";
}
function commission(p: Product) {
  const rate = rateOf(p);
  return rate == null
    ? "Chưa rõ"
    : rate.toLocaleString("vi-VN", { maximumFractionDigits: 6 }) +
        "% · khoảng " +
        payout(p).toLocaleString("vi-VN") +
        " ₫";
}

function Pair({
  pair,
  approve,
  reset,
}: {
  pair: Candidate[];
  approve: (p: Product) => void;
  reset: () => void;
}) {
  const [a, b] = pair;
  const samePeriod =
    !!a.sales?.fresh && !!b.sales?.fresh && a.sales.end === b.sales.end;
  const gap = Math.abs(a.p.price - b.p.price);
  return (
    <div className="market-pair">
      <div className="row">
        <b>So sánh hai lựa chọn</b>
        <button className="accent" onClick={reset}>
          Bỏ chọn
        </button>
      </div>
      <small>
        Kiểm tra cùng phiên bản, số lượng và phí vận chuyển. Hoa hồng chỉ là ước
        tính cho một sản phẩm.
      </small>
      <div className="grid grid-cols-2 gap-3 mt-3">
        {pair.map(({ p, sales, source, shopee }, index) => (
          <div key={p.url} className="min-w-0">
            <Photo p={p} />
            <b className="block">{p.name}</b>
            <small>
              {identify(p.url).market} · {seller(p)}
            </small>
            <small>{source}</small>
            <div className="mt-2">
              <b>{priceLabel(pair[index])}</b>
            </div>
            <small>Hoa hồng{shopee ? " tối đa" : ""}</small>
            {commission(p)}
            <small>Lượt bán theo tuần</small>
            {salesText(sales)}
            {sales && (
              <small>
                Đến {sales.end} · {sales.reason}
              </small>
            )}
            <a href={p.url} target="_blank" rel="noreferrer">
              Xem nguồn <ArrowUpRight />
            </a>
            <button className="primary w-full" onClick={() => approve(p)}>
              Chọn vào kho
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3">
        {a.shopee || b.shopee ? "So sánh theo giá thấp nhất. " : ""}
        {gap
          ? "Chênh " + gap.toLocaleString("vi-VN") + " ₫ trước phí."
          : "Giá niêm yết bằng nhau."}{" "}
        {samePeriod
          ? "Số bán cùng kỳ theo hai nguồn."
          : "Chưa đủ số bán mới cùng kỳ để đối chiếu."}
      </p>
    </div>
  );
}
export function MarketResults({
  openResearchTask,
  publicTrial,
  pricePins,
  workspace,
  prepare,
  rows,
  stock,
  team,
  maxPrice,
  approve,
}: {
  openResearchTask?: (id: string) => void;
  publicTrial?: boolean;
  pricePins?: PinState;
  workspace: Props;
  prepare: Prepare;
  rows: Candidate[];
  stock: Product[];
  team: (code: string) => void;
  maxPrice?: number;
  approve: (p: Product) => void;
}) {
  const [campaign, preview] = useState<Product>();
  const [pending, setPending] = useState<Candidate>();
  const [limit, more] = useState(4);
  const [picked, select] = useState<string[]>([]);
  const [risingOnly, filter] = useState(false);
  const [onlyShopee, focus] = useState(false);
  const shopeeRows = prioritizeShopee(rows);
  const ranked = onlyShopee || shopeeRows.length === rows.length;
  const base = publicTrial
    ? rankPublic(onlyShopee ? shopeeRows : rows)
    : ranked
      ? shopeeRows
      : rows;
  const growing = base.filter((r) => r.sales?.qualified);
  const list = risingOnly ? growing : base;
  function choose(p: Product) {
    const item = rows.find((row) => row.p === p);
    if (item?.shopee) {
      setPending(item);
      return;
    }
    save(p);
  }
  function save(p: Product, openTeam = false) {
    setPending(undefined);
    select([]);
    approve(p);
    if (openTeam) return team(p.code);
    window.requestAnimationFrame(() =>
      document
        .getElementById("approved-offer")
        ?.scrollIntoView({ block: "center" }),
    );
  }
  function compare(url: string) {
    if (picked.includes(url)) select(picked.filter((item) => item !== url));
    else {
      select([...picked, url]);
      if (picked.length === 1)
        window.requestAnimationFrame(() =>
          document
            .getElementById("comparison")
            ?.scrollIntoView({ block: "start" }),
        );
    }
  }
  if (!rows.length) return null;
  const focusButton = !!shopeeRows.length &&
    shopeeRows.length !== rows.length && (
      <button
        className="accent w-full"
        onClick={() => {
          focus(!onlyShopee);
          select([]);
          filter(false);
          more(4);
        }}
      >
        {onlyShopee ? "Xem mọi nguồn" : "Xếp hạng riêng Shopee"}
      </button>
    );
  const picks = affiliatePicks(list);
  const readyCount = picks.filter((x) => x.ready).length;
  const drops = priceDrops(list);
  const cheapest = publicTrial ? pricePicks(list) : [];
  const pair = rows.filter((row) => picked.includes(row.p.url));
  return (
    <>
      {pending && (
        <ShopeeReview
          preview={preview}
          prepare={prepare}
          item={pending}
          stock={stock}
          maxPrice={maxPrice}
          close={() => setPending(undefined)}
          approve={save}
        />
      )}
      {campaign && (
        <OfferCampaign
          {...workspace}
          product={campaign}
          close={() => preview(undefined)}
          team={team}
        />
      )}
      {picks.length > 0 && (
        <section
          className="team-result grid gap-2"
          aria-label="Sản phẩm tăng lượt bán"
        >
          <b>
            Tăng lượt bán ·{" "}
            {readyCount
              ? readyCount + " gợi ý tiếp thị"
              : "Cần bổ sung dữ liệu"}
          </b>
          <details>
            <summary className="min-h-11 cursor-pointer">
              Vì sao chọn những sản phẩm này?
            </summary>
            <small>
              So sánh hai tuần liên tiếp, kỳ mới nhất kết thúc trong 7 ngày qua.
              Tuần trước có ít nhất 10 lượt bán, tuần sau tăng ít nhất 5 lượt và
              10%. Ưu tiên điểm từ 4,5/5 và hoa hồng dương. Trong từng nhóm, xét
              số lượt tăng thêm, hoa hồng ước tính mỗi sản phẩm rồi điểm đánh
              giá. Kiểm tra phân loại và quyền nhận hoa hồng trước khi quảng bá.
            </small>
          </details>
          {picks.map(({ index, sales, ready, rating, rate }) => {
            const row = list[index];
            const { p } = row;
            return (
              <div key={p.url} className="with-photo">
                <Photo p={p} compact />
                <div className="min-w-0 break-words">
                  <b>{p.name}</b>
                  <small>
                    {identify(p.url).market} · {priceLabel(row)}
                  </small>
                  <strong className="accent">
                    {salesText(sales)} lượt bán
                  </strong>
                  <small>
                    Kỳ đến {sales.end} ·{" "}
                    {row.salesSource || row.source || "Số liệu từ nguồn hàng"}
                  </small>
                  <small>
                    {rating == null
                      ? "Thiếu điểm đánh giá"
                      : rating.toLocaleString("vi-VN") + "/5"}{" "}
                    ·{" "}
                    {rate == null
                      ? "Thiếu hoa hồng"
                      : (row.shopee ? "Hoa hồng tối đa " : "Hoa hồng ") +
                        commission(p)}
                  </small>
                  <button
                    className="accent min-h-11"
                    onClick={() => {
                      more(Math.max(limit, index + 1));
                      requestAnimationFrame(() => {
                        const card = document.getElementById(
                          "market-row-" + index,
                        );
                        card?.focus({ preventScroll: true });
                        card?.scrollIntoView({ block: "start" });
                      });
                    }}
                  >
                    {ready ? "Xem sản phẩm đề xuất" : "Cần kiểm tra thêm"}
                  </button>
                </div>
              </div>
            );
          })}
          {picks.length >= 2 && (
            <button
              className="primary"
              onClick={() => {
                select(picks.slice(0, 2).map(({ index }) => list[index].p.url));
                requestAnimationFrame(() =>
                  document.getElementById("comparison")?.scrollIntoView(),
                );
              }}
            >
              So sánh hai sản phẩm tăng lượt bán
            </button>
          )}
          <small>Số liệu chưa đối soát. Hoa hồng chỉ là ước tính.</small>
        </section>
      )}
      {drops.length > 0 && (
        <section className="team-result grid gap-2">
          <b>Giá giảm đáng xem hôm nay</b>
          <small>
            Giá thấp hơn mọi mốc đã lưu trong 7 ngày trước và thấp hơn trung vị
            ít nhất 5%. Ưu tiên lượt bán tăng theo tuần, sau đó xét mức giảm.
            Kiểm tra lại phân loại và hoa hồng.
          </small>
          {drops.map(({ index, median, count, drop, growing }) => {
            const { p } = list[index];
            return (
              <div className="with-photo" key={p.url}>
                <Photo p={p} compact />
                <div className="min-w-0 break-words">
                  <b>
                    {p.name} · {money(p)}
                  </b>
                  <small>
                    {identify(p.url).market} · Giảm{" "}
                    {(100 * drop).toLocaleString("vi-VN", {
                      maximumFractionDigits: 1,
                    })}
                    % so với trung vị {median.toLocaleString("vi-VN")} ₫ của{" "}
                    {count} ngày có dữ liệu.
                  </small>
                  <small>
                    {growing
                      ? "Lượt bán tăng theo tuần"
                      : "Chưa xác nhận sức mua tăng"}
                  </small>
                  <button
                    className="accent min-h-11"
                    onClick={() => {
                      more(Math.max(limit, index + 1));
                      requestAnimationFrame(() => {
                        const panel =
                          document.querySelector<HTMLDetailsElement>(
                            "#market-row-" + index + " .price-history",
                          );
                        if (panel) {
                          panel.open = true;
                          panel
                            .querySelector("summary")
                            ?.focus({ preventScroll: true });
                          panel.scrollIntoView({ block: "center" });
                        }
                      });
                    }}
                  >
                    Đối chiếu giá
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}
      {publicTrial && openResearchTask && (
        <ResearchPicks {...workspace} rows={list} open={openResearchTask} />
      )}
      {cheapest.length > 0 && (
        <div className="team-result grid gap-2">
          <b>Giá thấp nhất trong kết quả từng sàn</b>
          {cheapest.map(({ p }) => (
            <div className="with-photo" key={p.url}>
              <Photo p={p} compact />
              <div className="min-w-0 break-words">
                <b>
                  {identify(p.url).market} · {money(p)}
                </b>
                <a href={p.url} target="_blank" rel="noreferrer">
                  {p.name} ↗
                </a>
                <button className="accent" onClick={() => choose(p)}>
                  {identify(p.url).market === "Shopee"
                    ? "Xem để duyệt"
                    : "Duyệt vào kho Lazada"}
                </button>
              </div>
            </div>
          ))}
          <small>
            Giá chưa gồm phí. Có thể khác mẫu hoặc phân loại. Giá thấp chưa
            chứng minh sức mua.
          </small>
          {cheapest.length === 2 && (
            <button
              className="primary"
              onClick={() => {
                select(cheapest.map((row) => row.p.url));
                requestAnimationFrame(() =>
                  document.getElementById("comparison")?.scrollIntoView(),
                );
              }}
            >
              So sánh hai mức giá
            </button>
          )}
        </div>
      )}
      {publicTrial && (
        <div className="shopee-analysis">
          <b>Nghiên cứu thị trường · {base.length} sản phẩm</b>
          <small>
            Ưu tiên lượt bán tăng đủ ngưỡng, sau đó xét điểm từ 4,5/5 với ít
            nhất 20 đánh giá. Loại khỏi đề xuất nếu lượt bán giảm hoặc điểm dưới
            4,5. Vẫn có thể giao nghiên cứu từng sản phẩm.
          </small>
          {focusButton}
        </div>
      )}
      {!publicTrial && (!!shopeeRows.length || onlyShopee) && (
        <div className="shopee-analysis">
          <b>Phân tích Shopee · {shopeeRows.length} sản phẩm</b>
          <p>
            {shopeeRows.filter((r) => analyzeShopee(r)?.priority === 3).length}{" "}
            ưu tiên đối chiếu ·{" "}
            {shopeeRows.filter((r) => r.sales?.qualified).length} tăng theo tuần
          </p>
          {focusButton}
          <details>
            <summary>Cách chọn sản phẩm ưu tiên</summary>
            <small>
              Ưu tiên khi số bán hai tuần gần đây tăng đủ ngưỡng, điểm sản phẩm
              từ 4,5/5 và hoa hồng lớn hơn 0%. Trong mỗi nhóm, xét lần lượt số
              bán tăng thêm, điểm, tỷ lệ hoa hồng và số đã bán. Điểm dưới 4,5
              được xếp sau để kiểm tra. Các ngưỡng này chỉ giúp sàng lọc.
            </small>
          </details>
        </div>
      )}
      <div className="markets-filter">
        <button
          aria-pressed={!risingOnly}
          onClick={() => {
            filter(false);
            select([]);
          }}
        >
          Tất cả · {base.length}
        </button>
        <button
          aria-pressed={risingOnly}
          onClick={() => {
            filter(true);
            select([]);
          }}
        >
          Lượt bán tăng · {growing.length}
        </button>
      </div>
      <small>
        {publicTrial
          ? base.some((r) => r.sales?.fresh)
            ? "Khớp số bán hai tuần trên thiết bị cho " +
              base.filter((r) => r.sales?.fresh).length +
              "/" +
              base.length +
              " sản phẩm. Ưu tiên lượt bán tăng, xếp sau cùng nếu điểm dưới 4,5."
            : "Chưa khớp số bán hai tuần. Có thể bổ sung tệp trong Nguồn sàn."
          : ranked
            ? "Đã xếp theo tiêu chí Shopee."
            : "Ưu tiên lượt bán tăng theo tuần, sau đó xét lượt tìm và điểm nghiên cứu."}{" "}
        Số liệu do nguồn cung cấp, chưa đối soát.
      </small>
      {!list.length && (
        <p>Chưa có sản phẩm đạt ngưỡng tăng với hai tuần dữ liệu mới.</p>
      )}
      <div id="comparison" className="scroll-mt-20">
        {pair.length === 2 ? (
          <Pair pair={pair} approve={choose} reset={() => select([])} />
        ) : pair.length === 1 ? (
          <div className="row">
            <small>Đã chọn {pair[0].p.name}. Chọn thêm một sản phẩm.</small>
            <button onClick={() => select([])}>Hủy</button>
          </div>
        ) : null}
      </div>
      {list
        .slice(0, limit)
        .map(
          (
            {
              p,
              sold,
              rating,
              reviews,
              score,
              rising,
              source,
              sales,
              originalCode,
              change,
              shopee,
            },
            index,
          ) => (
            <div
              className="offer scroll-mt-20"
              tabIndex={-1}
              id={"market-row-" + index}
              key={p.url}
            >
              <div className="with-photo">
                <Photo p={p} />
                <div>
                  <b>{p.name}</b>
                  <small>
                    {identify(p.url).market} · {originalCode}
                  </small>
                  {originalCode !== p.code && (
                    <small>Trùng mã · Mã kho {p.code}</small>
                  )}
                  <b>{priceLabel(list[index])}</b>
                </div>
              </div>
              {source && <small>Nguồn {source}</small>}
              {pricePins && (
                <>
                  <button
                    type="button"
                    className="accent min-h-11 w-full"
                    disabled={
                      pricePins.pending ||
                      pricePins.pins.length >= 5 ||
                      pricePins.pins.some((v) => v.p.code === originalCode)
                    }
                    onClick={() => void pricePins.change(p)}
                  >
                    {pricePins.pins.some((v) => v.p.code === originalCode)
                      ? "Đang theo dõi giá"
                      : pricePins.pins.length >= 5
                        ? "Đã theo dõi đủ 5 sản phẩm"
                        : "Theo dõi giá"}
                  </button>
                  {pricePins.error && (
                    <small role="alert">{pricePins.error}</small>
                  )}
                </>
              )}
              {publicTrial && openResearchTask ? (
                <ResearchCard
                  {...workspace}
                  open={openResearchTask}
                  item={list[index]}
                />
              ) : (
                shopee && <Assessment item={list[index]} />
              )}
              <small>
                {seller(p)} · Hoa hồng {shopee ? "tối đa " : ""}
                {commission(p)}
              </small>
              {list[index].timeline && (
                <PriceTimeline points={list[index].timeline!} />
              )}
              {change && <p className="sales-evidence">{change}</p>}
              {sold != null && (
                <small>
                  Đã bán {sold.toLocaleString("vi-VN")} theo{" "}
                  {shopee
                    ? source?.startsWith("Trang Shopee")
                      ? source.includes("Tìm công khai")
                        ? "trang Shopee công khai"
                        : source.endsWith("Nội dung đã dán")
                          ? "nội dung Shopee đã dán"
                          : "trang Shopee đã lưu"
                      : source?.includes("API")
                        ? "API Shopee"
                        : source?.includes("URL vừa đọc")
                          ? "danh mục URL Shopee"
                          : "tệp Shopee"
                    : source || "Tiki"}
                </small>
              )}
              {rating != null && (!!reviews || shopee) && (
                <small>
                  {rating}/5 {reviews ? " · " + reviews + " đánh giá" : ""}
                </small>
              )}
              {sales ? (
                <div
                  className={
                    sales.qualified ? "sales-evidence rising" : "sales-evidence"
                  }
                >
                  <b>{sales.reason}</b>
                  {list[index].salesSource && (
                    <small>{list[index].salesSource}</small>
                  )}
                  <div>{salesText(sales)}</div>
                  <small>Lượt bán 7 ngày trước → 7 ngày đến {sales.end}</small>
                </div>
              ) : (
                <small>Chưa có số bán hai tuần.</small>
              )}
              {score && p.research && (
                <p>
                  {score.total}/100 · Lượt tìm theo danh mục {p.research.before}{" "}
                  → {p.research.now} ({score.trend}).{" "}
                  {rising
                    ? "Lượt tìm tăng."
                    : "Cần kiểm tra xu hướng tìm kiếm."}
                </p>
              )}
              <div className="row mt-2">
                <a target="_blank" rel="noreferrer" href={p.url}>
                  Xem nguồn
                  <ArrowUpRight />
                </a>
                <button className="primary" onClick={() => choose(p)}>
                  Duyệt vào kho
                </button>
              </div>
              {!shopee && (
                <>
                  <button
                    className="accent w-full min-h-11"
                    onClick={() => preview(p)}
                  >
                    Xem trước chiến dịch
                  </button>
                  <OfferDraftActions choose={(format) => prepare(p, format)} />
                </>
              )}
              {list.length > 1 && (
                <button
                  className="accent w-full"
                  aria-pressed={picked.includes(p.url)}
                  onClick={() =>
                    pair.length === 2 && !picked.includes(p.url)
                      ? document.getElementById("comparison")?.scrollIntoView()
                      : compare(p.url)
                  }
                >
                  <GitCompareArrows />
                  {picked.includes(p.url)
                    ? "Bỏ khỏi so sánh"
                    : pair.length === 2
                      ? "Xem bảng so sánh"
                      : "Chọn so sánh"}
                </button>
              )}
            </div>
          ),
        )}
      {list.length > limit && (
        <button className="accent" onClick={() => more(limit + 4)}>
          Xem thêm sản phẩm
        </button>
      )}
    </>
  );
}

function Assessment({ item }: { item: Candidate }) {
  const assessment = analyzeShopee(item);
  if (!assessment) return null;
  return (
    <details className="offer-analysis">
      <summary>{assessment.label}</summary>
      {assessment.reasons.map((reason) => (
        <small key={reason}>{reason}</small>
      ))}
    </details>
  );
}
