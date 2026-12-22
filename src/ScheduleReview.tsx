import { failureKind, failureHelp } from "./sourceFailure";
import { mergeReadings } from "./scheduleBatch";
import { ScheduleBatchPanel } from "./ScheduleBatchPanel";
import { useLayoutEffect, useRef, useState } from "react";
import type { Props } from "./model";
import { draftMarket } from "./draftCheck";
import { lastCheck, reviewSchedule, scheduleIssue } from "./scheduleCheck";
import { identify } from "./marketIdentity";
import { publicBatch } from "./publicMarket";
import { deadline } from "./stockReview";
import { money } from "./services";

export function ScheduleReview({
  data,
  save,
  now,
  sourceCode,
}: Props & { now: number; sourceCode?: string }) {
  const [code, pick] = useState(sourceCode ?? "");
  const [batchBusy, setBatchBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const [busy, run] = useState(false);
  const [error, tell] = useState("");
  const live = useRef<Props | null>(null);
  useLayoutEffect(() => {
    live.current = { data, save };
    return () => {
      live.current = null;
    };
  }, [data, save]);
  const pending = data.posts.filter((x) => x.completed === undefined);
  const codes = new Set(pending.map((x) => x.source.code));
  const products = data.products.filter(
    (p) => codes.has(p.code) && draftMarket(p),
  );
  const p = products.find((x) => x.code === code) ?? products[0];
  if (!p) return null;
  const market = draftMarket(p);
  const check = lastCheck(data, p);
  const failure = data.scheduleFailures.find(
    (f) => f.code === p.code && f.url === p.url,
  );
  const guidance = failure && failureHelp(failure.reason);
  const related = pending.filter((x) => x.source.code === p.code);
  const blocked = related.filter((x) => scheduleIssue(data, x, now));
  async function read(file?: File) {
    if (!market) return;
    run(true);
    tell("");
    try {
      const batch = await publicBatch(market, "", file, undefined, p.url);
      const latest = live.current;
      if (!latest) return;
      refresh((v) => v + 1);
      latest.save(reviewSchedule(latest.data, p, batch, Date.now(), !!file));
    } catch (e) {
      const latest = live.current;
      if (!file && latest) {
        const at = Date.now();
        const { patch } = mergeReadings(
          latest.data,
          [
            {
              p,
              failedAt: at,
              reason: failureKind(e),
              error: (e as Error).message,
            },
          ],
          at,
        );
        if (patch) latest.save(patch);
      }
      tell((e as Error).message + " Giữ nguyên kết quả trước đó.");
    } finally {
      run(false);
    }
  }
  return (
    <section
      id="schedule-source"
      aria-label="Rà soát nguồn"
      className="grid gap-3 min-w-0"
    >
      <h2>Rà soát nguồn trước khi đăng</h2>
      <ScheduleBatchPanel
        key={revision}
        data={data}
        save={save}
        now={now}
        busy={busy || batchBusy}
        run={(v) => {
          setBatchBusy(v);
          tell("");
        }}
        select={pick}
      />
      <label id="schedule-detail">
        Sản phẩm trong lịch
        <select
          disabled={busy || batchBusy}
          value={p.code}
          onChange={(e) => {
            pick(e.target.value);
            tell("");
          }}
        >
          {products.map((x) => (
            <option key={x.code} value={x.code}>
              {x.code} · {x.name}
            </option>
          ))}
        </select>
      </label>
      <div>
        <b>
          {market} · Giá kho {money(p)}
        </b>
        <small>
          {related.length} lịch chưa chạy trên mọi kênh ·{" "}
          {related.filter((x) => x.approved).length} đã duyệt
        </small>
      </div>
      {failure && guidance && !error && (
        <div className="team-result">
          <small>Lần đọc lỗi · {deadline(failure.at)}</small>
          <b>{guidance.title}</b>
          <p>{guidance.action}</p>
        </div>
      )}
      <a href={p.url} rel="noreferrer" target="_blank">
        Mở sản phẩm gốc ↗
      </a>
      <small>
        Khi phát hiện giá khác kho, hết hàng hoặc hết hạn, ứng dụng hủy duyệt
        các lịch bị ảnh hưởng. Không sửa kho hay đăng bài.
      </small>
      {identify(p.url).code ? (
        <>
          <button
            className="primary min-h-11"
            disabled={busy || batchBusy}
            onClick={() => read()}
          >
            {busy ? "Đang đọc nguồn…" : "Kiểm tra lại các lịch"}
          </button>
          <label className="min-w-0">
            Hoặc chọn bản lưu Safari mới
            <input
              type="file"
              disabled={busy || batchBusy}
              accept=".html,.htm,.webarchive"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void read(file);
              }}
            />
          </label>
        </>
      ) : (
        <small>Cần liên kết sản phẩm đầy đủ trong kho để đọc nguồn.</small>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="team-result" role="status">
        {check ? (
          <>
            <b>
              {check.archive ? "Đọc bản lưu" : "Đọc trang công khai"} ·{" "}
              {deadline(check.checked)}
            </b>
            <small>
              {check.archive && "Dữ liệu tại thời điểm lưu trang. "}
              {check.price != null &&
                "Giá nguồn " + check.price.toLocaleString("vi-VN") + " ₫ · "}
              {check.stock === "out"
                ? "Hết hàng hoặc ngừng bán"
                : check.stock === "in"
                  ? "Nguồn ghi còn hàng"
                  : "Chưa rõ tồn kho"}
            </small>
            <small>
              {check.until != null
                ? "Giá hết hiệu lực " + deadline(check.until)
                : "Chưa rõ hạn giá"}
            </small>
          </>
        ) : (
          <small>Chưa đọc nguồn trong lịch đăng.</small>
        )}
        <small>
          {p.shopeeInfo?.ends != null
            ? "Ưu đãi kết thúc " + deadline(p.shopeeInfo.ends)
            : "Chưa rõ hạn ưu đãi"}
        </small>
        {blocked.length > 0 && (
          <b>{blocked.length} lịch tạm dừng · Cần kiểm tra nguồn</b>
        )}
        {blocked.map((x) => (
          <small key={x.id}>
            {x.channel} · {deadline(x.at)} · {scheduleIssue(data, x, now)}
          </small>
        ))}
      </div>
    </section>
  );
}
