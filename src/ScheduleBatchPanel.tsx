import { useLayoutEffect, useRef, useState } from "react";
import { readLocalPages } from "./localPages";
import {
  scheduleTargets,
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
}: Props & {
  busy: boolean;
  run: (v: boolean) => void;
  select: (code: string) => void;
  now: number;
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
  const targets = scheduleTargets(data);
  if (targets.length < 2) return null;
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
      aria-label="Kiểm tra hàng loạt"
      className="grid gap-2 min-w-0 rounded-xl bg-teal-500/10 p-3"
    >
      <b>Kiểm tra hàng loạt</b>
      <small>
        Ưu tiên lịch gần nhất trên Shopee và Lazada có liên kết đầy đủ. Giá khác
        kho, hết hàng hoặc hết hạn sẽ hủy duyệt lịch liên quan.
      </small>
      <button
        type="button"
        className="primary min-h-11"
        disabled={busy}
        onClick={() => scan()}
      >
        <ListChecks />
        Kiểm tra {targets.length} sản phẩm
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
