import { RepairSource } from "./RepairSource";
import { failureHelp } from "./sourceFailure";
import { listingAddress } from "./shopeePage";
import { draftMarket } from "./draftCheck";
import { useLayoutEffect, useRef, useState } from "react";
import { readLocalPages } from "./localPages";
import {
  scheduleTargets,
  retryTargets,
  readTargets,
  mergeReadings,
  type Reading,
} from "./scheduleBatch";
import type { Props } from "./model";
import { scheduleIssue } from "./scheduleCheck";
import { ListChecks, ChevronRight } from "lucide-react";

export function ScheduleBatchPanel({
  data,
  save,
  busy,
  run,
  select,
  now,
  retry = false,
}: Props & {
  busy: boolean;
  run: (v: boolean) => void;
  select: (code: string) => void;
  now: number;
  retry?: boolean;
}) {
  const [results, show] = useState<Reading[]>([]);
  const [status, tell] = useState("");
  const [progress, count] = useState<number>();
  const live = useRef<Props | null>(null);
  const stop = useRef<AbortController | null>(null);
  useLayoutEffect(() => {
    live.current = { data, save };
    return () => {
      live.current = null;
    };
  }, [data, save]);
  useLayoutEffect(() => () => stop.current?.abort(), []);
  const [editing, edit] = useState<string>();
  const [choice, choose] = useState("");
  const options = retry ? retryTargets(data) : scheduleTargets(data);
  const selected = options.find((p) => p.code === choice);
  const targets = selected ? [selected] : options;
  const failures = new Map(data.scheduleFailures.map((f) => [f.code, f]));
  if (retry ? !options.length && !status : targets.length < 2) return null;
  const repair = options.find((p) => p.code === editing);
  if (retry && repair)
    return (
      <RepairSource
        data={data}
        save={save}
        p={repair}
        close={(message) => {
          edit(undefined);
          if (message) {
            choose("");
            show([]);
            tell(message);
          }
        }}
      />
    );
  const title = retry ? "Thử lại nguồn lỗi" : "Kiểm tra hàng loạt";
  async function scan(files?: File[]) {
    if (busy) return;
    const controller = new AbortController();
    stop.current = controller;
    run(true);
    show([]);
    tell("");
    count(0);
    try {
      const local = files
        ? await readLocalPages({ markets: ["Shopee", "Lazada"], input: files })
        : undefined;
      const readings = await readTargets(
        targets,
        controller.signal,
        count,
        local?.batches,
      );
      const latest = live.current;
      if (!latest) return;
      const { patch, results } = mergeReadings(
        latest.data,
        readings,
        Date.now(),
      );
      if (patch) latest.save(patch);
      if (selected && results[0]?.check) choose("");
      show(results);
      const successes = results.filter((r) => r.check).length;
      tell(
        [
          controller.signal.aborted ? "Đã dừng." : "",
          "Đã đọc " + successes + "/" + targets.length + " sản phẩm.",
          successes < targets.length
            ? "Mục chưa đọc được giữ nguyên kết quả cũ."
            : "",
          ...(local?.warnings ?? []),
        ].join(" "),
      );
    } catch (e) {
      tell((e as Error).message + " Giữ nguyên kết quả trước đó.");
    } finally {
      stop.current = null;
      count(undefined);
      run(false);
    }
  }
  return (
    <div
      role="region"
      aria-label={title}
      className="grid gap-2 min-w-0 rounded-xl bg-teal-500/10 p-3"
    >
      <b>{title}</b>
      {targets.length > 0 && (
        <>
          {retry && (
            <label className="min-w-0">
              Nguồn chưa đọc được
              <select
                disabled={busy}
                value={selected?.code ?? ""}
                onChange={(e) => {
                  choose(e.target.value);
                  show([]);
                  tell("");
                }}
              >
                <option value="">Tất cả nguồn lỗi ({options.length})</option>
                {options.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {retry && (
            <>
              {targets.map((p) => {
                const failure = failures.get(p.code);
                if (!failure) return null;
                const help = failureHelp(failure.reason);
                const market = draftMarket(p);
                const link = market && listingAddress(market, p.url);
                return (
                  <details
                    key={p.code + "-" + targets.length}
                    open={targets.length === 1}
                    className="break-words"
                  >
                    <summary className="min-h-11">
                      {p.code} · {help.title}
                    </summary>
                    <small>
                      {p.name} · {new Date(failure.at).toLocaleString("vi-VN")}
                    </small>
                    <p className="my-2">{help.action}</p>
                    {link && (
                      <a
                        className="inline-flex items-center min-h-11"
                        href={link.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Mở sản phẩm trên {market} ↗
                      </a>
                    )}
                    <button
                      type="button"
                      className="accent w-full min-h-11"
                      disabled={busy}
                      onClick={() => edit(p.code)}
                    >
                      Sửa liên kết nguồn
                    </button>
                  </details>
                );
              })}
              <details>
                <summary className="min-h-11">
                  Cách lưu trang trên iPhone
                </summary>
                <p>
                  Mở trang sản phẩm công khai trong Safari. Chờ ảnh và giá hiện
                  đủ, chọn Chia sẻ → Tùy chọn → Kho lưu trữ web (nếu có) → Lưu
                  vào Tệp. Chọn bản lưu bên dưới để đối chiếu.
                </p>
              </details>
            </>
          )}
          <small>
            {retry
              ? "Chỉ đọc lại nguồn gặp lỗi."
              : "Ưu tiên lịch gần nhất trên Shopee và Lazada có liên kết đầy đủ."}{" "}
            Giá khác kho, hết hàng hoặc hết hạn sẽ hủy duyệt lịch liên quan.
          </small>
          <button
            type="button"
            className="primary min-h-11"
            disabled={busy}
            onClick={() => scan()}
          >
            <ListChecks />
            {retry
              ? "Thử lại " + targets.length + " nguồn lỗi"
              : "Kiểm tra " + targets.length + " sản phẩm"}
          </button>
          {progress !== undefined ? (
            <>
              <small role="status">
                Đã xử lý {progress}/{targets.length} · Giữ trang này mở
              </small>
              <button
                className="accent min-h-11"
                onClick={() => stop.current?.abort()}
              >
                Dừng sau trang hiện tại
              </button>
            </>
          ) : (
            <label className="min-w-0">
              Chọn tối đa 5 bản lưu Safari
              <input
                type="file"
                multiple
                disabled={busy}
                accept=".html,.htm,.webarchive"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (files.length) void scan(files);
                }}
              />
            </label>
          )}
        </>
      )}
      {status && (
        <p role="status" className="break-words">
          {status}
        </p>
      )}
      {results.map(({ p, check, error }) => {
        const blocked = data.posts.filter(
          (x) => x.source.code === p.code && scheduleIssue(data, x, now),
        );
        const detail =
          error ??
          (blocked.length
            ? blocked.length +
              " lịch tạm dừng · " +
              scheduleIssue(data, blocked[0], now)
            : "Giá khớp kho · " +
              (check?.stock === "in"
                ? "Nguồn ghi còn hàng"
                : "Chưa rõ tồn kho"));
        return (
          <button
            key={p.code}
            disabled={busy}
            className="desk-task"
            onClick={() => {
              select(p.code);
              if (!retry)
                requestAnimationFrame(() =>
                  document
                    .getElementById("schedule-detail")
                    ?.scrollIntoView({ block: "center" }),
                );
            }}
          >
            <span className="grow min-w-0 break-words">
              <b>
                {p.code} · {p.name}
              </b>
              <small>{detail}</small>
            </span>
            <ChevronRight className="shrink-0" />
          </button>
        );
      })}
    </div>
  );
}
