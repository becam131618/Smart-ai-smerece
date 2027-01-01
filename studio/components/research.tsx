import Link from "next/link";
import { transaction, type Space } from "@/lib/db";
import { research } from "@/lib/research-actions";
import { analyse, signals, units, comparePrices } from "@/lib/research";
import type { Profile } from "@/lib/observations";

export function PriceRange({ rows }: { rows: Profile[] }) {
  const p = comparePrices(rows);
  if (!p)
    return (
      <small>Chưa đủ căn cứ so sánh trực tiếp đơn vị hoặc điều kiện giá.</small>
    );
  if (p.conflict)
    return <small>Mâu thuẫn giá cùng ngày · cần đối chiếu.</small>;
  const fmt = (v: number) =>
    v.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  return (
    <small>
      Trong trang này · 1 điểm bán · {p.n} ngày từ {p.start} đến {p.end} ·{" "}
      {p.low}–{p.high} {rows[0].currency} · trung vị {fmt(p.median)} · trung
      bình {fmt(p.mean)} · biên độ {fmt(p.spread)} ·{" "}
      {p.delta === null
        ? "Chưa đủ mốc tính biến động"
        : "Thay đổi cuối so với đầu " + fmt(p.delta)}
    </small>
  );
}

export async function Research({
  data,
  goals,
  prices,
  source,
  status,
}: {
  data: Space;
  prices: { id: string; record: Profile; current: boolean }[];
  goals: Space["goals"];
  source: boolean;
  status?: string;
}) {
  const scope = data.user.office_id;
  const reports = await transaction(async (db, user) => {
    if (!scope || user?.office_id !== scope || user.id !== data.user.id)
      return [];
    return (
      await db.query(
        `select r.id,r.status,r.payload->'research' as doc,r.task_version,r.started,r.goal,r.payload->>'mode' as mode,g.title,
 array(select o.record from studio.market_observations o where o.office_id=r.office_id and o.profile=pin.profile and o.version<=pin.version order by o.version desc limit 50) prices
 from studio.execution_runs r join studio.objectives g on g.id=r.goal and g.office_id=r.office_id
 left join studio.market_observations pin on pin.id=r.observation and pin.office_id=r.office_id
 where r.office_id=$1 and r.tool='market.report' and r.tool_version=1 and (not $2 or r.status='approved')
 order by r.started desc limit 10`,
        [scope, source],
      )
    ).rows;
  });
  if (source && !reports.length) return null;
  return (
    <section
      id="research"
      className="panel stack"
      style={{ overflowWrap: "anywhere" }}
    >
      <h2>{source ? "Bàn giao nghiên cứu" : "Cơ hội tại Việt Nam"}</h2>
      {!source && (
        <>
          {status && (
            <p role="status">
              {status === "review"
                ? "Đã gửi báo cáo chờ duyệt."
                : status === "invalid"
                  ? "Kiểm tra ngày, đơn vị và định dạng chuỗi."
                  : "Không thể trình. Kiểm tra quyền, phiên bản, mục tiêu hỗn hợp hoặc hạn mức."}
            </p>
          )}
          {goals.length ? (
            <form className="stack" action={research}>
              <input type="hidden" name="scope" value={scope!} />
              <label>
                Mục tiêu và hình thức đã duyệt
                <select name="researchGoal">
                  {goals.map((g) => (
                    <option key={g.id} value={g.id + ":" + g.version}>
                      {g.mode} · {g.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nhóm sản phẩm
                <input name="group" required minLength={2} maxLength={100} />
              </label>
              <label>
                So sánh hai kỳ liên tiếp
                <select name="period">
                  {[7, 30, 90, 365].map((n) => (
                    <option value={n} key={n}>
                      {n} ngày
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ngày công bố chung nếu biết
                <input type="date" name="published" />
              </label>
              <label>
                Tín hiệu Việt Nam · mỗi dòng một chuỗi
                <textarea
                  required
                  rows={4}
                  name="signals"
                  maxLength={6000}
                  placeholder="Từ khóa;loại;nguồn;tham chiếu bản xuất;ngày đầu;giá trị từng ngày"
                />
              </label>
              <small>
                Tối đa 12 dòng, 6.000 byte. Dùng YYYY-MM-DD, tách số nguyên bằng
                dấu phẩy, ghi ? cho ngày thiếu. Riêng rank ghi năm và một thứ
                hạng. Mỗi tham chiếu xác định một thang đo và phạm vi. Chỉ nhập
                dữ liệu có quyền sử dụng, không nhập bí mật.
              </small>
              <small>
                {Object.entries(units)
                  .map(([k, v]) => k + " = " + v)
                  .join(" · ")}
              </small>
              <label>
                Giá tham chiếu theo quy cách · Open Prices VN
                <select name="priceRef">
                  <option value="">Chưa có hồ sơ tương ứng</option>
                  {prices
                    .filter(
                      ({ record: q, current }) =>
                        current &&
                        q.source === "open-prices" &&
                        q.currency === "VND" &&
                        q.region?.toUpperCase() === "VN" &&
                        q.unit,
                    )
                    .map(({ id, record: q }) => (
                      <option key={id} value={id}>
                        {q.name} · {q.pack} · {q.supplier} · {q.observed}
                      </option>
                    ))}
                </select>
              </label>
              <button>Phân tích và trình duyệt</button>
            </form>
          ) : (
            <Link href="?m=director#objectives">
              Duyệt kế hoạch thủ công có hình thức bán và hai bước Thị trường →
              Nguồn hàng
            </Link>
          )}
        </>
      )}
      {!reports.length && <p>Chưa đủ dữ liệu phân tích.</p>}
      {reports.map((r) => {
        const parsed = signals.safeParse(r.doc);
        if (!parsed.success) return null;
        const x = parsed.data,
          a = analyse(x, r.mode);
        return (
          <article key={r.id} className="stack">
            <b>
              {r.title} ·{" "}
              {r.status === "approved"
                ? "Đã duyệt bàn giao"
                : r.status === "review"
                  ? "Chờ duyệt"
                  : "Không bàn giao"}
            </b>
            <p>{a.text}</p>
            <small>
              Mã nghiên cứu {r.id} · bước v{r.task_version + 1} · công thức v1 ·
              nhập tay {r.started.toISOString()} · công bố{" "}
              {x.published ?? "chưa ghi nhận"} · hai kỳ {x.days} ngày
            </small>
            {a.leads.map((term, i) => (
              <small key={term}>
                Cơ hội cần khảo sát {r.id}/{i + 1} · {term} ·{" "}
                {a.rows
                  .filter(
                    (s) =>
                      s.term === term &&
                      s.trend?.direction === "tăng" &&
                      !s.stale,
                  )
                  .map((s) => units[s.metric])
                  .join(", ")}
              </small>
            ))}
            {r.prices.length ? (
              <details>
                <summary>
                  Giá tham chiếu do người nghiên cứu chọn · {r.prices[0].name} ·{" "}
                  {r.prices[0].pack}
                </summary>
                <p>Open Prices · Open Food Facts · ODbL · {r.prices[0].url}</p>
                <PriceRange rows={r.prices} />
              </details>
            ) : (
              <small>Thiếu khoảng giá tương thích tại Việt Nam.</small>
            )}
            <small>
              {a.rows.some((s) => s.metric === "sellers")
                ? "Cạnh tranh chỉ xét số nhà bán trong mẫu."
                : "Thiếu số nhà bán để đối chiếu cạnh tranh."}
            </small>
            {a.rows.map((s, i) => {
              const vals = s.values.slice(-2 * x.days) as number[],
                max = Math.max(1, ...vals);
              return (
                <details key={i}>
                  <summary>
                    {s.term} · {units[s.metric]} ·{" "}
                    {s.metric === "rank"
                      ? s.start.slice(0, 4) + " #" + s.values[0]
                      : s.start + " – " + s.end}{" "}
                    · {s.stale ? "Cũ tại thời điểm lập · " : ""}
                    {!a.conflict && s.trend
                      ? s.trend.direction
                      : "Chưa kết luận"}
                  </summary>
                  <p>
                    {s.source} · {s.basis} · có {s.count}/{s.values.length} mốc
                    · {s.values.map((v) => v ?? "?").join(", ")}
                  </p>
                  {!a.conflict && s.trend && (
                    <>
                      <p>
                        Trung bình kỳ trước {s.trend.previous.toFixed(2)} → kỳ
                        sau {s.trend.current.toFixed(2)}{" "}
                        {s.repeat
                          ? "· Cùng chiều cách 365 ngày, cần kiểm tra mùa vụ"
                          : ""}
                      </p>
                      <svg
                        width="100%"
                        viewBox="0 0 300 64"
                        role="img"
                        aria-label={"Hai kỳ " + s.term}
                      >
                        <polyline
                          fill="none"
                          stroke="currentColor"
                          points={vals
                            .map(
                              (v, j) =>
                                (j * 300) / (vals.length - 1) +
                                "," +
                                (62 - (60 * v) / max),
                            )
                            .join(" ")}
                        />
                      </svg>
                    </>
                  )}
                </details>
              );
            })}
            <small>
              Chỉ dùng nội bộ. Độ phủ theo bản nhập. Chưa xác minh độc lập giá,
              mức cạnh tranh hoặc nhu cầu mua. Hạng và chỉ số quan tâm không đo
              doanh số.
            </small>
            <Link href={"?m=director#goal-" + r.goal}>
              Xem phiên bản và kiểm duyệt
            </Link>
          </article>
        );
      })}
    </section>
  );
}
