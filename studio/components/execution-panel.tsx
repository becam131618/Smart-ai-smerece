import Link from "next/link";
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
  restart: "Ủy quyền đã dừng sau khi khởi động lại. Hãy kiểm tra trước khi bật lại.",
  quota: "Chờ hạn mức hoặc xử lý dung lượng",
  manual: "Bước tiếp theo cần làm thủ công",
  interrupted: "Đã dừng lượt, kiểm tra số lần thử khi tiếp tục",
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
  const inherited = !/market\.(review|report)/.test(step.input?.text ?? "") && ["rules", "ai"].includes(step.input?.provider ?? "");
  const href = (page: number) =>
    "/office?" +
    new URLSearchParams({
      m: "director",
      history: g.id,
      ...g.historyFilter,
      page: String(page),
    }) +
    "#goal-" +
    g.id;
  const previous = g.steps[g.position - 1]?.kind;
  const needsParent =
    (step.kind === "strategy" && previous !== "analysis") ||
    (step.kind === "content" && previous !== "strategy") ||
    (["sales", "calendar"].includes(step.kind) &&
      !["content", "calendar"].includes(previous));
  const website = g.department === "web";
  return (
    <>
      <small>
        {g.automatic ? "Tự động có kiểm soát" : "Thủ công"} · Worker{" "}
        {g.alive ? "có tín hiệu" : "chưa có tín hiệu mới"}
        {g.heartbeat && " · " + g.heartbeat.toLocaleString("vi-VN")}
      </small>
      {!g.dispatch_ready && <p>Điều phối nền đang khóa. Cần quản trị viên xác nhận môi trường trước khi bật.</p>}
      {g.problem && errors[g.problem] && <p>{errors[g.problem]}</p>}
      {g.automatic && (
        <form action={executeDraft}>
          <input type="hidden" name="scope" value={user.office_id!} />
          <input type="hidden" name="goal" value={g.id} />
          <input type="hidden" name="version" value={g.version} />
          <p>
            {g.state === "ready"
              ? "Trong hàng đợi"
              : g.state === "running"
                ? g.lease && g.lease > new Date()
                  ? "Worker đang giữ việc"
                  : "Chờ thu hồi lượt hết hạn"
                : g.state === "review"
                  ? "Chờ người duyệt"
                  : "Chờ điều kiện"}
          </p>
          <button name="execute" value="off">
            Tắt tự động
          </button>
        </form>
      )}
      {!g.automatic &&
        g.state === "ready" &&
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
              <small>
                Chỉ chạy công cụ theo quy tắc. Từng kết quả vẫn cần người duyệt.
              </small>
              {g.dispatch_ready && <button name="execute" value="auto">
                Bật tự động cho mục tiêu này
              </button>}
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
      {Number(g.history_count) > 0 && (
        <details open className="panel">
          <summary>Lịch sử thực thi ({g.history_count})</summary>
          <small>
            Dữ liệu lịch sử được phép xem ·{" "}
            {Math.ceil(Number(g.visible_bytes) / 1024)} KiB
          </small>
          <form action={"/office#goal-" + g.id} method="get" className="stack">
            <input type="hidden" name="m" value="director" />
            <input type="hidden" name="history" value={g.id} />
            <label>
              Trạng thái
              <select name="runState" defaultValue={g.historyFilter.runState}>
                <option value="">Tất cả</option>
                {Object.entries(states).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Bước
              <select name="step" defaultValue={g.historyFilter.step}>
                <option value="">Tất cả</option>
                {g.steps.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    {i + 1}. {tool(s.kind)?.name ?? "Thủ công"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Từ ngày
              <input
                name="since"
                type="date"
                defaultValue={g.historyFilter.since}
              />
            </label>
            <button>Lọc lịch sử</button>
          </form>
          {g.historyPage > 1 && (
            <Link href={href(g.historyPage - 1)}>Trang trước</Link>
          )}{" "}
          · Trang {g.historyPage} ·{" "}
          {g.executions.length > 5 && (
            <Link href={href(g.historyPage + 1)}>Trang sau</Link>
          )}
          {!g.executions.length && <p>Không có lượt phù hợp.</p>}
          {g.executions.slice(0, 5).map((x) => (
            <section key={x.id}>
              <strong>
                {x.tool} · {states[x.status]}
              </strong>
              <p>
                {new Date(x.started).toLocaleString("vi-VN")} ·{" "}
                {x.background ? "Worker" : "Thủ công"} ·{" "}
                {x.tool==="market.review" ? "Hồ sơ tham chiếu" : x.origin === "fixture" ? "Mẫu thử" : "Người dùng cung cấp"} ·
                chưa xác minh · v{x.task_version} · {x.model ?? "Quy tắc"} ·{" "}
                {x.ms ?? "—"} ms
              </p>
              {x.tool==="market.review" && <Link href="/office?m=source#observations">Đối chiếu bằng chứng nguồn</Link>}
              {x.tool==="market.report" && <Link href="/office?m=market#research">Đối chiếu báo cáo thị trường</Link>}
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
