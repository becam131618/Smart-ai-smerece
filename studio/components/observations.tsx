import { Research, PriceRange } from "./research";
import Link from "next/link";
import { transaction, type Space } from "@/lib/db";
import { observe } from "@/lib/market-actions";
import type { Profile } from "@/lib/observations";
const notices: Record<string, string> = {
  review: "Đã trình Giám đốc duyệt bước thị trường.",
  ok: "Đã lưu quan sát.",
  empty: "Không tìm thấy trong lô hiện tại.",
  limited: "Đã chạm hạn mức. Không tự thử lại.",
  offline: "Không đọc được nguồn. Không thay giá cũ.",
  failed: "Không thể lưu. Kiểm tra URL, quyền, phiên bản và hạn mức.",
  invalid: "Kiểm tra định dạng, giá, từ khóa và ngày.",
};
const labels: Record<string, string> = {
  variant: "biến thể",
  category: "danh mục",
  brand: "thương hiệu",
  region: "khu vực",
  store: "mã nơi bán",
  terms: "điều kiện Affiliate",
  unit: "đơn vị",
  list: "giá niêm yết",
  stock: "tồn kho",
  sales: "doanh số",
  rating: "đánh giá",
  reviews: "lượt đánh giá",
  commission: "hoa hồng",
  affiliateEligibility: "tư cách Affiliate",
};
const inputs = [
  ["url", "URL HTTPS không chứa tham số"],
  ["product", "Mã sản phẩm nguồn"],
  ["name", "Tên sản phẩm"],
  ["supplier", "Nhà cung cấp"],
  ["pack", "Quy cách đóng gói"],
  ["price", "Giá theo báo giá"],
  ["observed", "Ngày quan sát (UTC)"],
  ["proof", "Bằng chứng hoặc số báo giá"],
  ["store", "Mã nơi bán"],
  ["variant", "Biến thể"],
  ["unit", "Đơn vị"],
  ["category", "Danh mục"],
  ["terms", "Điều kiện Affiliate khai báo"],
  ["region", "Thị trường (ghi VN nếu có căn cứ)"],
];
export async function Observations({
  data,
  m,
  filter,
}: {
  data: Space;
  m: string;
  filter: {
    study?: string;
    collection?: string;
    lookup?: string;
    originFilter?: string;
  };
}) {
  const scope = data.user.office_id;
  const term =
    typeof filter.lookup === "string" ? filter.lookup.slice(0, 80) : "";
  const src =
    filter.originFilter === "user" || filter.originFilter === "open-prices"
      ? filter.originFilter
      : "";
  const info = await transaction(async (db, user) => {
    if (!user || !scope || user.id !== data.user.id || user.office_id !== scope)
      return null;
    const last = (
      await db.query(
        "select finished,outcome from studio.market_batches where source='open-prices' and office_id=$1 order by started desc limit 1",
        [scope],
      )
    ).rows[0];
    const rows =
      m === "tools"
        ? []
        : (
            await db.query<{
              id: string;
              record: Profile;
              collected: Date;
              version: number;
              profile: string;
              current: boolean;
              stale: boolean;
              accepted: boolean;
              target: string | null;
            }>(
              `
 select o.*,(o.record->>'observed')::date < (now() at time zone 'UTC')::date-7 as stale,(select r.goal from studio.execution_runs r where r.observation=o.id and r.tool='market.review' and r.status in ('approved','review') order by started desc limit 1) target,not exists(select from studio.market_observations n where n.profile=o.profile and n.version>o.version) as current,
 exists(select from studio.execution_runs r where r.observation=o.id and r.tool='market.review' and r.status='approved') accepted
 from studio.market_observations o where o.office_id=$1 and ($2='' or o.source=$2)
 and strpos(lower(concat_ws(' ',o.record->>'name',o.record->>'product',o.record->>'supplier')),lower($3))>0
 order by collected desc limit 50`,
              [scope, src, term],
            )
          ).rows;
    return { last, rows };
  });
  if (!info) return null;
  const status = (
    <small>
      Open Prices · Open Food Facts · ODbL ·{" "}
      {info.last?.finished
        ? info.last.finished.toISOString() +
          " · " +
          ({ ok: "Đã đọc", empty: "Đã đọc, không khớp", limited: "Hạn mức" }[
            String(info.last.outcome)
          ] ?? "Lỗi nguồn")
        : "Chưa có lần đọc hoàn tất"}
    </small>
  );
  if (m === "tools")
    return (
      <section className="panel stack">
        {status}
        <Link href="?m=market#observations">Xem dữ liệu giá</Link>
      </section>
    );
  const goals = data.goals.filter(
    (g) =>
      g.department === "business" &&
      g.state === "ready" &&
      !g.automatic &&
      g.position === 0 &&
      g.steps[0].kind === "market" &&
      g.steps[1]?.kind === "source" &&
      g.mode,
  );
  return (
    <>
      {(m === "market" || m === "source") && (
        <Research
          data={data}
          goals={goals}
          prices={info.rows}
          source={m === "source"}
          status={filter.study}
        />
      )}
      <details id="observations" className="panel stack" open={m === "market"}>
        <summary>Hồ sơ và lịch sử giá</summary>
        {status}
        {m === "market" && (
          <>
            {typeof filter.collection === "string" &&
              Object.hasOwn(notices, filter.collection) && (
                <p role="status">{notices[filter.collection]}</p>
              )}
            <form className="stack" action={observe}>
              <input type="hidden" name="scope" value={scope!} />
              <label>
                Từ khóa trong 100 quan sát mới theo mã
                <input
                  name="keyword"
                  minLength={2}
                  maxLength={100}
                  required
                  placeholder="Ví dụ: coffee"
                />
              </label>
              <small>
                Tối đa 20 hồ sơ đủ trường mỗi lần. Giá công bố theo ngày và quy
                cách, không phải báo giá trực tiếp.
              </small>
              <button name="operation" value="open-prices">
                Đọc Open Prices
              </button>
            </form>
            <details>
              <summary>Nhập báo giá thủ công</summary>
              <form className="stack" action={observe}>
                <input type="hidden" name="scope" value={scope!} />
                <small>
                  Chỉ nhập dữ liệu được phép. Không nhập bí mật hoặc thông tin
                  cá nhân. Tám trường đầu bắt buộc.
                </small>
                {inputs.map(([k, v], i) => (
                  <label key={k}>
                    {v}
                    <input
                      name={k}
                      required={i < 8}
                      maxLength={k === "url" ? 350 : 160}
                      type={
                        k === "url" ? "url" : k === "observed" ? "date" : "text"
                      }
                    />
                  </label>
                ))}
                <label>
                  Tiền tệ
                  <select name="currency">
                    {["VND", "USD", "EUR", "GBP", "CAD", "CHF", "AUD"].map(
                      (c) => (
                        <option key={c}>{c}</option>
                      ),
                    )}
                  </select>
                </label>
                <button name="operation" value="user">
                  Lưu báo giá
                </button>
              </form>
            </details>
          </>
        )}
        <form className="stack" action="/office">
          <input type="hidden" name="m" value={m} />
          <label>
            Lọc theo tên, mã hoặc nơi bán
            <input name="lookup" defaultValue={term} maxLength={80} />
          </label>
          <label>
            Nguồn
            <select name="originFilter" defaultValue={src}>
              <option value="">Tất cả</option>
              <option value="user">Khai báo</option>
              <option value="open-prices">Open Prices</option>
            </select>
          </label>
          <button>Lọc 50 quan sát gần nhất</button>
        </form>
        {!info.rows.length && <p>Chưa có hồ sơ phù hợp.</p>}
        {info.rows.map(
          ({
            id,
            record: r,
            collected,
            version,
            current,
            stale,
            accepted,
            target,
            profile,
          }) => (
            <section
              key={id}
              className="stack"
              style={{ overflowWrap: "anywhere" }}
            >
              <b>
                {r.name} · {r.price} {r.currency} · {r.pack}
              </b>
              <small>
                {r.supplier} · {r.product} · {r.observed} · v{version}{" "}
                {current ? "" : "· Lịch sử"} {stale ? "· Cũ trên 7 ngày" : ""}
              </small>
              <p>
                {r.source === "user" ? "Người dùng khai báo" : "Nguồn công bố"}{" "}
                · {accepted ? "Đã duyệt bàn giao" : "Chưa duyệt"} · Chưa xác
                minh độc lập
              </p>
              <details>
                <PriceRange
                  rows={info.rows
                    .filter((o) => o.profile === profile)
                    .map((o) => o.record)}
                />
                <summary>Xem bằng chứng</summary>
                <p>
                  {r.proof} · {r.url}
                </p>
                <p>
                  {r.restriction} · {r.status} · adapter v{r.adapter}
                </p>
                <p>
                  Mã hồ sơ {profile} · {profileLabel(r)} · Thu thập{" "}
                  {collected.toISOString()}
                </p>
                <p>Thiếu {r.missing.map((k) => labels[k] ?? k).join(", ")}</p>
                <p>SHA-256 · {r.checksum}</p>
              </details>
              {target && (
                <Link href={"/office?m=director#goal-" + target}>
                  Xem mục tiêu và bước bàn giao
                </Link>
              )}
              {m === "market" &&
                current &&
                (goals.length ? (
                  <form className="stack" action={observe}>
                    <input type="hidden" name="scope" value={scope!} />
                    <input type="hidden" name="obs" value={id} />
                    <label>
                      Mục tiêu đã duyệt
                      <select name="target">
                        {goals.map((g) => (
                          <option key={g.id} value={g.id + ":" + g.version}>
                            {g.mode} · {g.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button name="operation" value="submit">
                      Trình duyệt hồ sơ
                    </button>
                  </form>
                ) : (
                  <Link href="/office?m=director#objectives">
                    Tạo hoặc duyệt kế hoạch kinh doanh có hình thức bán
                  </Link>
                ))}
            </section>
          ),
        )}
      </details>
    </>
  );
}
function profileLabel(r: Profile) {
  return [r.store, r.variant, r.unit, r.brand, r.category, r.region, r.terms]
    .filter(Boolean)
    .join(" · ");
}
