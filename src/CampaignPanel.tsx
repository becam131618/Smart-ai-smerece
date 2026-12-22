import { useState } from "react";
import type { CampaignRows } from "./campaignDesk";
import type { Visit } from "./DraftActions";
import type { Data } from "./model";
import { Photo } from "./Photo";
import { salesText } from "./marketEvidence";

export function CampaignPanel({
  data,
  rows,
  go,
}: {
  data: Data;
  rows: CampaignRows;
  go: Visit;
}) {
  const [filter, choose] = useState("all");
  const [limit, more] = useState(4);
  const list = rows.filter(
    (r) =>
      filter === "all" ||
      (filter === "work"
        ? r.rank < 4
        : filter === "sales"
          ? r.sales?.qualified
          : r.jobs.some((t) => t.agent === Number(filter))),
  );
  return (
    <div className="grid grid-cols-1 gap-3 mt-3">
      {rows.length === 0 ? (
        <>
          <small>
            Chưa có chiến dịch. Chọn sản phẩm hoặc dùng bài đã duyệt để bắt đầu.
          </small>
          <button className="primary" onClick={() => go(5)}>
            Mở Marketing
          </button>
        </>
      ) : (
        <>
          <label>
            Lọc chiến dịch
            <select
              value={filter}
              onChange={(e) => {
                choose(e.target.value);
                more(4);
              }}
            >
              <option value="all">Tất cả · {rows.length}</option>
              <option value="work">
                Cần xử lý · {rows.filter((r) => r.rank < 4).length}
              </option>
              <option value="sales">
                Lượt bán tăng · {rows.filter((r) => r.sales?.qualified).length}
              </option>
              {data.agents.map((a, i) => (
                <option key={i} value={i}>
                  Việc của {a.name}
                </option>
              ))}
            </select>
          </label>
          <small>
            Ưu tiên thông tin cần kiểm tra, lịch mô phỏng và việc chờ duyệt.
            Lượt bán theo tuần của sản phẩm do nguồn cung cấp, chưa phản ánh
            hiệu quả chiến dịch.
          </small>
          {!list.length && <p>Không có chiến dịch khớp bộ lọc.</p>}
          {list
            .slice(0, limit)
            .map(
              ({
                id,
                first,
                product,
                start,
                approved,
                problem,
                missing,
                next,
                jobs,
                sales,
                unplanned,
              }) => (
                <article
                  key={id}
                  className="grid grid-cols-1 gap-2 border-t border-slate-400/20 pt-3 break-words"
                >
                  <div className="with-photo">
                    {product && product.name === first.name && (
                      <Photo p={product} compact />
                    )}
                    <div className="min-w-0">
                      <b>
                        {first.sample ? "Mẫu · " : ""}
                        {first.name}
                      </b>
                      <small>
                        {first.code} ·{" "}
                        {new Date(start).toLocaleString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · {approved}/4 đã duyệt
                      </small>
                      {sales?.qualified && (
                        <small className="accent">
                          Lượt bán tăng · {salesText(sales)} · Kỳ đến{" "}
                          {sales.end}
                        </small>
                      )}
                    </div>
                  </div>
                  {problem && <b>{problem}</b>}
                  {next && (
                    <button
                      className="accent text-left"
                      onClick={() => go(6, next.post.id)}
                    >
                      {next.post.channel} · {next.status} ·{" "}
                      {new Date(next.post.at).toLocaleString("vi-VN")}
                    </button>
                  )}
                  {!problem && missing && (
                    <button
                      className="primary"
                      onClick={() => go(4, missing.id)}
                    >
                      Duyệt nội dung · {missing.format}
                    </button>
                  )}
                  {jobs.length > 0 && (
                    <details>
                      <summary>
                        {jobs.length} nhiệm vụ mở ·{" "}
                        {[
                          ...new Set(
                            jobs.map((t) => data.agents[t.agent].name),
                          ),
                        ].join(", ")}
                      </summary>
                      {jobs.map((t) => (
                        <button
                          key={t.id}
                          className="desk-task"
                          onClick={() => go(1, t.id)}
                        >
                          <span className="min-w-0">
                            {t.title}
                            <small>
                              {data.agents[t.agent].name} ·{" "}
                              {!data.agents[t.agent].active
                                ? "Tạm dừng"
                                : (t.review ?? t.stage)}
                            </small>
                          </span>
                        </button>
                      ))}
                    </details>
                  )}
                  <button
                    className="accent"
                    onClick={() => go(5, "campaign:" + id, first.code)}
                  >
                    Mở chiến dịch
                    {unplanned.length
                      ? " · " + unplanned.length + " bài chưa đặt lịch"
                      : ""}{" "}
                    →
                  </button>
                </article>
              ),
            )}
          {list.length > limit && (
            <button className="accent" onClick={() => more(limit + 4)}>
              Xem thêm chiến dịch
            </button>
          )}
        </>
      )}
    </div>
  );
}
