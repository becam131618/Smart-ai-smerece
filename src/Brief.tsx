import { Photo } from "./Photo";
import { Assist } from "./Assist";
import { researchPrompt } from "./assist";
import { useState } from "react";
import { briefing, verdicts, type Verdict } from "./briefing";
import { compose, current } from "./content";
import type { Props, Product } from "./model";
const cash = (v: number) => v.toLocaleString("vi-VN") + " ₫";
export function Brief({
  data,
  save,
  editDraft,
  campaign,
  score,
}: Props & {
  campaign: (code: string) => void;
  score: (p: Product) => void;
  editDraft: (id: string) => void;
}) {
  const [sample, toggle] = useState(false);
  const [input, set] = useState("");
  const agent = data.agents[1];
  const cost = Number(input);
  const valid = /^\d*$/.test(input) && Number.isSafeInteger(cost);
  const [filter, select] = useState<Verdict>();
  const [limit, show] = useState(3);
  const report = briefing(
    data.products,
    sample,
    valid && input.trim() ? cost : null,
    filter,
  );
  return (
    <section className="break-words">
      <details>
        <summary>Báo cáo nghiên cứu · {agent.name}</summary>
        {!agent.active ? (
          <p>Nhân viên nghiên cứu đang nghỉ. Bật lại trong Văn phòng AI.</p>
        ) : (
          <>
            <p className="my-2">
              Phân tích kho theo quy tắc. Ưu tiên nhóm đáng thử, sau đó xét điểm
              và hoa hồng mỗi đơn. Chưa lấy dữ liệu trực tiếp từ sàn.
            </p>
            <button
              className="accent"
              onClick={() => {
                toggle(!sample);
                select(undefined);
                show(3);
              }}
            >
              {sample ? "Quay lại kho đã nhập" : "Xem báo cáo mẫu"}
            </button>
            <h3>
              {sample ? "Mô phỏng · Kho mẫu" : "Kho đã nhập"} · {report.scored}/
              {report.total} đã chấm
            </h3>
            {!report.total ? (
              <p>Thêm sản phẩm vào kho từ kết quả quét hoặc nhập thủ công.</p>
            ) : (
              <>
                <label>
                  Chi phí dự kiến mỗi đơn (₫)
                  <input
                    inputMode="numeric"
                    placeholder="Nhập 0 nếu không tốn phí"
                    value={input}
                    onChange={(e) => {
                      set(e.target.value);
                      select(undefined);
                      show(3);
                    }}
                  />
                </label>
                {!valid && <p role="alert">Chỉ nhập chữ số, ví dụ 10000.</p>}
                <small>
                  Ước tính nếu đơn được ghi nhận. Chưa tính trần hoa hồng, hoàn
                  đơn hoặc các chi phí khác. Chi phí chỉ dùng cho lần xem này.
                </small>
                <details className="my-3">
                  <summary>Cách chọn sản phẩm đáng thử</summary>
                  <p>
                    Ngưỡng tham khảo cho người mới. Điểm từ 70, uy tín từ 70,
                    cạnh tranh dưới 60, lượt tìm tăng so với mốc dương và hoa
                    hồng khớp phiếu chấm, cao hơn chi phí. Chưa xác minh dữ liệu
                    hoặc khả năng bán.
                  </p>
                </details>
                <div className="brief-filters grid grid-cols-3 gap-1 mb-3">
                  {verdicts.map((v, i) => (
                    <button
                      key={v}
                      aria-pressed={filter === v}
                      className={
                        filter === v
                          ? "primary"
                          : "bg-teal-500/10 rounded-xl py-2"
                      }
                      onClick={() => {
                        select(filter === v ? undefined : v);
                        show(3);
                      }}
                    >
                      <b className="block">{report.counts[i]}</b>
                      <span className="text-xs">{v}</span>
                    </button>
                  ))}
                </div>
                {filter && (
                  <button
                    className="accent"
                    onClick={() => {
                      select(undefined);
                      show(3);
                    }}
                  >
                    Xem tất cả ({report.total})
                  </button>
                )}
                {report.matches.length ? (
                  <Assist prompt={() => researchPrompt(report, sample)} />
                ) : (
                  <p>Không có sản phẩm trong nhóm này.</p>
                )}
                {report.matches
                  .slice(0, limit)
                  .map(
                    ({
                      p,
                      rating,
                      rate,
                      gross,
                      source,
                      balance,
                      idea,
                      verdict,
                      checks,
                    }) => {
                      const r = p.research;
                      const pending = data.drafts.find(
                        (d) =>
                          !d.approved &&
                          d.format === "Kịch bản TikTok" &&
                          current(d, p),
                      );
                      return (
                        <article
                          key={p.code}
                          className="border-t border-slate-400/20 py-3 space-y-2"
                        >
                          <div className="with-photo">
                            <Photo p={p} />
                            <b>
                              {p.name} · {p.code}
                            </b>
                          </div>
                          <p>
                            {cash(p.price)} · {p.category}
                          </p>
                          {r && rating ? (
                            <p>
                              Điểm {rating.total}/100 · Lượt tìm {r.before} →{" "}
                              {r.now} ({rating.trend}) · Cạnh tranh{" "}
                              {r.competition}/100 · Uy tín {r.trust}/100
                            </p>
                          ) : null}
                          {gross === null ? (
                            <p>Chưa có tỷ lệ hoa hồng.</p>
                          ) : (
                            <>
                              <p>
                                Hoa hồng {rate}% theo {source} · {cash(gross)}
                                /đơn
                              </p>
                              {valid && balance !== null && (
                                <b>
                                  {balance <= 0
                                    ? "Không vượt chi phí"
                                    : "Còn lại sau chi phí"}{" "}
                                  · {cash(balance)}
                                </b>
                              )}
                            </>
                          )}
                          <div
                            className={
                              "rounded-xl p-3 " +
                              (verdict === "Đáng thử"
                                ? "bg-teal-500/10"
                                : verdict === "Tạm hoãn"
                                  ? "bg-orange-500/10"
                                  : "bg-slate-400/10")
                            }
                          >
                            <b>{verdict}</b>
                            {checks.length ? (
                              <ul className="list-disc pl-4">
                                {checks.map((reason) => (
                                  <li key={reason}>{reason}</li>
                                ))}
                              </ul>
                            ) : (
                              <p>
                                Lượt tìm tăng, cạnh tranh dưới 60 và hoa hồng
                                vượt chi phí. Thử nội dung trước khi chi tiền.
                              </p>
                            )}
                            {!p.affiliate && (
                              <small>Chưa gắn liên kết Affiliate.</small>
                            )}
                            <button
                              className="accent block"
                              onClick={() => score(p)}
                            >
                              {r ? "Xem lại phiếu chấm" : "Bổ sung số liệu"}
                            </button>
                          </div>
                          <p>Video · {idea}</p>
                          {pending ? (
                            <>
                              <p>Đã có bản nháp TikTok trong Xưởng nội dung.</p>
                              <button
                                className="accent"
                                onClick={() => editDraft(pending.id)}
                              >
                                Mở bản nháp TikTok
                              </button>
                            </>
                          ) : (
                            <button
                              className="primary"
                              onClick={() => {
                                const draft = compose(
                                  p,
                                  "Kịch bản TikTok",
                                  idea,
                                  "",
                                );
                                save({
                                  drafts: [draft, ...data.drafts],
                                  agents: data.agents.map((a, i) =>
                                    i !== 1
                                      ? a
                                      : {
                                          ...a,
                                          history: [
                                            new Date().toLocaleString("vi-VN") +
                                              " · " +
                                              (sample ? "Mẫu · " : "") +
                                              "Đã duyệt ý tưởng " +
                                              p.code +
                                              " · " +
                                              idea,
                                            ...a.history,
                                          ],
                                        },
                                  ),
                                });
                              }}
                            >
                              Duyệt ý tưởng và tạo nháp
                            </button>
                          )}
                          <button
                            className="accent block"
                            onClick={() => campaign(p.code)}
                          >
                            Mở chiến dịch cho {p.code} →
                          </button>
                        </article>
                      );
                    },
                  )}
                {limit < report.matches.length && (
                  <button className="accent" onClick={() => show(limit + 3)}>
                    Xem thêm sản phẩm
                  </button>
                )}
              </>
            )}
          </>
        )}
      </details>
    </section>
  );
}
