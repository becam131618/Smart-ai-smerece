import { useEffect, useState } from "react";
import type { Feed } from "./marketFeeds";
import { lookupIssue, lookupLink, type LinkLookup } from "./linkLookup";
import { Photo } from "./Photo";
import { money } from "./services";

export function LinkPreview({
  feed,
  link,
  disabled,
  confirm,
  reset,
}: {
  feed: Feed;
  link: string;
  disabled: boolean;
  confirm: (result: LinkLookup) => void;
  reset: () => void;
}) {
  const [result, show] = useState<LinkLookup>();
  const [error, tell] = useState("");
  const [revision, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    const delay = window.setTimeout(() => {
      timer = window.setTimeout(() => {
        controller.abort();
        tell("Quá thời gian đọc danh mục.");
      }, 12000);
      lookupLink(feed, link, controller.signal)
        .then((value) => {
          if (!controller.signal.aborted) show(value);
        })
        .catch((e: unknown) => {
          if (!controller.signal.aborted)
            tell(e instanceof Error ? e.message : "Chưa đọc được danh mục.");
        })
        .finally(() => clearTimeout(timer));
    }, 450);
    return () => {
      clearTimeout(delay);
      clearTimeout(timer);
      controller.abort();
    };
  }, [feed, link, revision]);
  const issue = result ? lookupIssue(result, Date.now()) : "";
  const p = result?.row.p;
  return (
    <section
      aria-label="Đối chiếu URL Shopee"
      className="grid grid-cols-1 gap-2 break-words"
    >
      <b>Danh mục Shopee trực tuyến</b>
      {!result && !error && (
        <small role="status">Đang đối chiếu trên thiết bị…</small>
      )}
      {result && p && (
        <>
          <div className="with-photo">
            <Photo p={p} compact />
            <div className="min-w-0">
              <b>{p.name}</b>
              <small>
                {p.code} · {money(p)}
              </small>
              <small>
                {p.feedCommission == null
                  ? "Chưa rõ hoa hồng"
                  : "Hoa hồng theo nguồn " +
                    p.feedCommission.toLocaleString("vi-VN") +
                    "%"}
              </small>
            </div>
          </div>
          <small>
            Đọc lúc {new Date(result.at).toLocaleTimeString("vi-VN")} ·{" "}
            {p.sourceUpdatedAt
              ? "Nguồn cập nhật " +
                new Date(p.sourceUpdatedAt).toLocaleString("vi-VN")
              : "Chưa rõ giờ nguồn cập nhật"}
          </small>
          <a href={p.url} target="_blank" rel="noreferrer">
            Đối chiếu trang sản phẩm ↗
          </a>
          <small>
            Khớp trong danh mục đã kết nối. Chưa xác minh đích chuyển hướng hay
            quyền nhận hoa hồng.
          </small>
          {!issue && !error && (
            <button
              type="button"
              className="primary w-full"
              disabled={disabled}
              onClick={() => {
                const problem = lookupIssue(result, Date.now());
                if (problem) return tell(problem);
                confirm(result);
              }}
            >
              Phân tích sản phẩm khớp
            </button>
          )}
        </>
      )}
      {(issue || error) && <small role="alert">{issue || error}</small>}
      {(result || error) && (
        <button
          type="button"
          disabled={disabled}
          className="accent min-h-11"
          onClick={() => {
            reset();
            show(undefined);
            tell("");
            retry((n) => n + 1);
          }}
        >
          Đọc lại danh mục
        </button>
      )}
    </section>
  );
}
