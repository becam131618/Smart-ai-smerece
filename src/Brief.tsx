import { Assist } from "./Assist";
import { researchPrompt } from "./assist";
import { useState } from "react";
import { briefing } from "./briefing";
import { compose, current } from "./content";
import type { Props } from "./model";
const cash = (v: number) => v.toLocaleString("vi-VN") + " ₫";
export function Brief({
  data,
  save,
  editDraft,
}: Props & { editDraft: (id: string) => void }) {
  const [sample, toggle] = useState(false);
  const [input, set] = useState("");
  const agent = data.agents[1];
  const cost = Number(input);
  const valid = Number.isSafeInteger(cost) && cost >= 0;
  const report = briefing(data.products, sample, cost);
  return (
    <section className="break-words">
      <details>
        <summary>Báo cáo nghiên cứu · {agent.name}</summary>
        {!agent.active ? (
          <p>Nhân viên nghiên cứu đang nghỉ. Bật lại trong Văn phòng AI.</p>
        ) : (
          <>
            <p className="my-2">
              Phân tích kho theo quy tắc. Ưu tiên điểm nghiên cứu, sau đó hoa
              hồng mỗi đơn. Chưa lấy dữ liệu trực tiếp từ sàn.
            </p>
            <button className="accent" onClick={() => toggle(!sample)}>
              {sample ? "Quay lại kho đã nhập" : "Xem báo cáo mẫu"}
            </button>
            <h3>
              {sample ? "Mô phỏng · Kho mẫu" : "Kho đã nhập"} · {report.scored}/
              {report.total} đã chấm
            </h3>
            {report.total > 0 && (
              <Assist prompt={() => researchPrompt(report, sample)} />
            )}
            {!report.total ? (
              <p>Thêm sản phẩm vào kho từ kết quả quét hoặc nhập thủ công.</p>
            ) : (
              <>
                <label>
                  Chi phí dự kiến mỗi đơn (₫)
                  <input
                    inputMode="numeric"
                    placeholder="0"
                    value={input}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
                {!valid && <p role="alert">Nhập số nguyên không âm.</p>}
                <small>
                  Ước tính nếu đơn được ghi nhận. Chưa tính trần hoa hồng, hoàn
                  đơn hoặc các chi phí khác. Chi phí chỉ dùng cho lần xem này.
                </small>
                {report.top.map(
                  ({ p, rating, rate, gross, source, balance, idea }) => {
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
                        <b>
                          {p.name} · {p.code}
                        </b>
                        <p>
                          {cash(p.price)} · {p.category}
                        </p>
                        {r && rating ? (
                          <p>
                            Điểm {rating.total}/100 · Lượt tìm {r.before} →{" "}
                            {r.now} ({rating.trend}) · Cạnh tranh{" "}
                            {r.competition}/100 · Uy tín {r.trust}/100
                          </p>
                        ) : (
                          <p>
                            Thiếu điểm nghiên cứu. Chấm điểm bên dưới để đánh
                            giá nhu cầu.
                          </p>
                        )}
                        {gross === null ? (
                          <p>Chưa có tỷ lệ hoa hồng.</p>
                        ) : (
                          <>
                            <p>
                              Hoa hồng {rate}% theo {source} · {cash(gross)}/đơn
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
                        {p.affiliate &&
                          r &&
                          p.affiliate.rate !== r.commission && (
                            <p>
                              Tỷ lệ trên phiếu chấm khác liên kết. Kiểm tra lại
                              điểm trước khi chọn.
                            </p>
                          )}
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
                      </article>
                    );
                  },
                )}
              </>
            )}
          </>
        )}
      </details>
    </section>
  );
}
