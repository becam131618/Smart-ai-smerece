import { tool } from "@/lib/execution";
import { executeDraft } from "@/lib/execution-actions";
import type { Objective } from "@/lib/operations";
import type { User } from "@/lib/db";

const states: Record<string, string> = {
  running: "Đang xử lý",
  review: "Đã kiểm tra cấu trúc · chờ duyệt",
  failed: "Không đạt",
  timeout: "Hết giờ",
  stale: "Mất hiệu lực",
  cancelled: "Đã hủy",
  approved: "Đã duyệt",
  rejected: "Đã trả lại",
};
const errors: Record<string, string> = {
  denied: "Quyền thay đổi",
  invalid: "Kiểm tra dữ liệu và hình thức",
  offline: "Không nhận được phản hồi",
  quality: "Bản sinh chưa đạt, không thể chuyển tiếp",
  missing: "Thiếu đầu vào đã duyệt",
  timeout: "Quá thời gian",
};
export function ExecutionPanel({ g, user }: { g: Objective; user: User }) {
  const step = g.steps[g.position],
    entry = tool(step.kind);
  const can = entry?.permissions.every((p) => user.permissions.includes(p));
  const initial = g.position === 0;
  const inherited = g.executions.some(
    (x) => x.step === g.steps[g.position - 1]?.id && x.status === "approved",
  );
  const previous = g.steps[g.position - 1]?.kind;
  const needsParent =
    (step.kind === "strategy" && previous !== "analysis") ||
    (step.kind === "content" && previous !== "strategy") ||
    (["sales", "calendar"].includes(step.kind) &&
      !["content", "calendar"].includes(previous));
  const website = g.department === "web";
  return (
    <>
      {g.state === "ready" &&
        entry &&
        (!can ? (
          <small>
            Chạy công cụ cần quyền sử dụng công cụ
            {website ? "" : " và đọc tài chính"}.
          </small>
        ) : needsParent || (!initial && !inherited) ? (
          <small>
            Chưa có hồ sơ cấu trúc phù hợp đã duyệt. Hãy tiếp tục bằng bước thủ
            công.
          </small>
        ) : (
          <details className="panel">
            <summary>Thực thi · {entry.name}</summary>
            <form action={executeDraft} className="stack">
              <input type="hidden" name="scope" value={user.office_id!} />
              <input type="hidden" name="goal" value={g.id} />
              <input type="hidden" name="version" value={g.version} />
              <p>
                {entry.description} · {step.attempts}/3 lượt · Chỉ tạo nháp.
              </p>
              {initial ? (
                <>
                  <label>
                    Nguồn dữ liệu
                    <select name="origin">
                      <option value="user">Tự cung cấp</option>
                      <option value="fixture">Mẫu thử</option>
                    </select>
                  </label>
                  <label>
                    Hồ sơ JSON, tối đa 8 KiB, không nhập bí mật
                    <textarea
                      rows={9}
                      required
                      name="payload"
                      defaultValue={JSON.stringify(
                        website
                          ? { source: "", site: "", audience: "", pages: [] }
                          : {
                              source: "",
                              asOf: "",
                              mode: g.mode ?? "",
                              audience: "",
                              products: [
                                {
                                  name: "",
                                  supplier: "",
                                  price: null,
                                  cost: null,
                                  other: null,
                                  rate: null,
                                },
                              ],
                              orders: null,
                              ads: null,
                            },
                        null,
                        2,
                      )}
                    />
                  </label>
                  {!website && (
                    <small>
                      Ngày YYYY-MM-DD. Bán hàng: price là giá, cost là vốn,
                      other là chi phí mỗi đơn (VND), rate là % phí. Affiliate:
                      bỏ cost, thêm terms là điều kiện, rate là % hoa hồng.
                      orders là số đơn dự kiến, ads là tổng ngân sách dự kiến.
                      Tối đa 5 sản phẩm, dùng sản phẩm đầu để soạn nháp.
                      observations tùy chọn là số câu hỏi từng ngày.
                    </small>
                  )}
                </>
              ) : (
                <small>Dùng hồ sơ từ bước đã duyệt.</small>
              )}
              <button name="execute" value="run">
                Chạy công cụ theo quy tắc
              </button>
              {step.kind === "content" && tool("content", true)?.available && (
                <>
                  <small>
                    Qwen 1.5B chỉ soạn câu mở đầu cho sách, bút, trà, túi vải,
                    đèn bàn, khăn len hoặc bình nước.
                  </small>
                  <button name="execute" value="generate">
                    Soạn câu mở đầu bằng AI cục bộ
                  </button>
                </>
              )}
            </form>
          </details>
        ))}
      {g.executions.length > 0 && (
        <details open className="panel">
          <summary>Lịch sử thực thi ({g.executions.length})</summary>
          {g.executions.map((x) => (
            <section key={x.id}>
              <strong>
                {x.tool} · {states[x.status]}
              </strong>
              <p>
                {x.origin === "fixture" ? "Mẫu thử" : "Người dùng cung cấp"} ·
                chưa xác minh · v{x.task_version} · {x.model ?? "Quy tắc"} ·{" "}
                {x.ms ?? "—"} ms
              </p>
              {x.error_code && <p role="alert">{errors[x.error_code]}</p>}
              {x.model && (
                <small>
                  Token vào / ra · {x.tokens_in ?? "—"} / {x.tokens_out ?? "—"}
                </small>
              )}
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {x.text}
              </p>
            </section>
          ))}
        </details>
      )}
    </>
  );
}
