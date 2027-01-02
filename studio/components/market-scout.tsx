import Link from "next/link";
import { transaction, type Space } from "@/lib/db";
import { chooseMarket } from "@/lib/research-actions";
import { scout, matches, interests, type Filters } from "@/lib/market-scout";
import {
  periods,
  productFields,
  units,
  windowOf,
  type Signals,
} from "@/lib/research";

export function ProductFacts({ doc }: { doc: Signals }) {
  const s = doc.series[0],
    d = s.notes;
  return (
    <div className="stack">
      {s.ref && <small>Mã bằng chứng gốc · {s.ref}</small>}
      <small>{doc.category} · Việt Nam · Chưa xác minh độc lập</small>
      {Object.entries(productFields).map(([k, v]) => (
        <small key={k}>
          {v} · {d?.[k] ?? "Chưa ghi nhận"}
        </small>
      ))}
      <small>
        {s.metric === "quote" ? "Giá báo (chưa rõ loại)" : "Giá bán tham khảo"}{" "}
        · {d?.price ? d.price + " VND" : "chưa có"} · Giá nhập ·{" "}
        {d?.cost ? d.cost + " VND" : "chưa có"} · Hoa hồng ·{" "}
        {d?.commission == null ? "chưa rõ" : d.commission + "% khai báo"}
      </small>
      {doc.series.map((r, i) => (
        <div key={i}>
          <p>
            {r.term} · {units[r.metric]} · {r.source} · {r.basis}
          </p>
          {periods.map((n) => {
            const w = windowOf(r, doc.asOf, n);
            return (
              <p key={n}>
                {n} ngày ·{" "}
                {w
                  ? w.start +
                    " – " +
                    w.end +
                    " · " +
                    (w.mean === null
                      ? "Đặc điểm khai báo"
                      : w.count + " mốc, TB " + Number(w.mean.toFixed(2))) +
                    " · " +
                    (w.trend?.direction ?? "chưa đủ kỳ")
                  : "Chưa có dữ liệu"}
              </p>
            );
          })}
        </div>
      ))}
      <small>
        Thiếu xác minh doanh số, cạnh tranh và tổng chi phí. Lượt xem, lượt tìm
        và đơn hàng được xét riêng.
      </small>
    </div>
  );
}

export async function MarketScout({
  data,
  filter = {},
  home = false,
}: {
  data: Space;
  filter?: Filters;
  home?: boolean;
}) {
  const scope = data.user.office_id;
  const days = filter.span === "7" ? 7 : filter.span === "30" ? 30 : 90;
  const result = await transaction(async (db, u) => {
    if (!scope || u?.office_id !== scope || u.id !== data.user.id) return null;
    const {
      rows: [w],
    } = await db.query(
      `select to_char(now() at time zone 'UTC','YYYY-MM-DD') today,enabled,refs,refreshed
 from (select 1) s left join studio.market_watch on office_id=$1`,
      [scope],
    );
    if (home && !w.enabled) return null;
    const list = await scout(db, scope, w.today, days, home ? w.refs : null);
    const { rows: picks } = await db.query(
      "select candidate,state,goal from studio.market_picks where office_id=$1 and candidate=any($2::text[])",
      [scope, list.map((c) => c.key)],
    );
    const states = new Map(picks.map((p) => [p.candidate, p]));
    return {
      w,
      states,
      list: list
        .filter(
          (c) => matches(c, filter) && states.get(c.key)?.state !== "ignored",
        )
        .sort(
          (a, b) =>
            Number(states.get(b.key)?.state === "saved") -
            Number(states.get(a.key)?.state === "saved"),
        ),
    };
  });
  if (!result || !scope)
    return home ? (
      <Link href="?m=market#scout">Tìm sản phẩm tiềm năng tại Việt Nam</Link>
    ) : null;
  const { w, states, list } = result;
  return (
    <div
      className="panel stack"
      id="scout"
      style={{ overflowWrap: "anywhere" }}
    >
      <h2>Đề xuất sản phẩm · Việt Nam</h2>
      <small>
        Rà soát theo quy tắc trên báo cáo đã duyệt và báo giá VN của văn phòng.
        Chưa có quyền tự quét sàn hoặc xác nhận nhu cầu mua.
      </small>
      {home ? (
        <Link href="?m=market#scout">Xem tất cả và quản lý tự tìm</Link>
      ) : (
        <>
          <form action={chooseMarket}>
            <input type="hidden" name="scope" value={scope} />
            <button name="choice" value={w.enabled ? "off" : "on"}>
              {w.enabled ? "Tắt" : "Bật"} tự tìm mỗi ngày
            </button>
          </form>
          <form action="/office" className="stack">
            <input type="hidden" name="m" value="market" />
            <label>
              Tìm theo mục tiêu
              <select name="intent" defaultValue={filter.intent}>
                {Object.entries(interests).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Khoảng thời gian
              <select name="span" defaultValue={days}>
                {periods.map((n) => (
                  <option key={n} value={n}>
                    {n} ngày
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hình thức
              <select name="sale" defaultValue={filter.sale}>
                <option value="">Tất cả</option>
                <option value="Bán hàng">Tự bán hàng</option>
                <option>Affiliate</option>
              </select>
            </label>
            <label>
              Chỉ định sản phẩm hoặc nhóm (tùy chọn)
              <input
                name="productQuery"
                maxLength={100}
                defaultValue={filter.productQuery}
              />
            </label>
            <button>Tìm sản phẩm</button>
          </form>
        </>
      )}
      {w.enabled && (
        <small>
          {w.refreshed
            ? "Lần quét nội bộ gần nhất · " + w.refreshed.toISOString()
            : "Đã bật yêu cầu. Chờ công cụ và worker được kích hoạt."}
        </small>
      )}
      {!list.length && (
        <p>
          Chưa có ứng viên phù hợp. Cần báo cáo có tín hiệu gần đây hoặc báo giá
          ghi rõ VN.
        </p>
      )}
      {list.slice(0, home ? 3 : 30).map((c) => {
        const state = states.get(c.key);
        return (
          <article key={c.key} className="stack">
            <b>
              {c.doc.series[0].term} ·{" "}
              {state?.state === "saved"
                ? "Đã lưu"
                : state?.goal
                  ? "Đã chọn"
                  : "Ứng viên cần nghiên cứu"}
            </b>
            <small>
              {c.doc.category} · {c.reasons.join(" · ")}
            </small>
            <details>
              <summary>Xem chi tiết</summary>
              <ProductFacts doc={c.doc} />
            </details>
            {state?.goal ? (
              <Link href={"?m=director#goal-" + state.goal}>
                Theo dõi kế hoạch
              </Link>
            ) : (
              <form action={chooseMarket} className="stack">
                <input type="hidden" name="scope" value={scope} />
                <input type="hidden" name="candidate" value={c.key} />
                <input type="hidden" name="asOf" value={w.today} />
                <input type="hidden" name="span" value={days} />
                <div>
                  {!state && (
                    <button name="choice" value="saved">
                      Lưu sản phẩm
                    </button>
                  )}{" "}
                  <button name="choice" value="ignored">
                    Bỏ qua
                  </button>
                </div>
                <details>
                  <summary>Lựa chọn kinh doanh</summary>
                  <label>
                    Hình thức
                    <select
                      name="sale"
                      defaultValue={c.mode || filter.sale || "Bán hàng"}
                    >
                      {c.mode ? (
                        <option>{c.mode}</option>
                      ) : (
                        <>
                          <option value="Bán hàng">Tự bán hàng</option>
                          <option>Affiliate</option>
                        </>
                      )}
                    </select>
                  </label>
                  <p>
                    Duyệt hồ sơ và kế hoạch nội bộ từ tìm nguồn đến phân tích,
                    Marketing, nội dung và bán hàng. Dừng khi thiếu dữ liệu hoặc
                    quyền. Không cho phép chi tiền hay đăng bài.
                  </p>
                  <button name="choice" value="selected">
                    Duyệt và chuyển Nguồn hàng
                  </button>
                </details>
              </form>
            )}
          </article>
        );
      })}
    </div>
  );
}
