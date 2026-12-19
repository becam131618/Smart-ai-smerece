import { useState, useRef, useEffect } from "react";
import type { Feed } from "./marketFeeds";
import { privateHost, type ShopeeAccess } from "./shopee";
import { checkShopee } from "./shopeeDiagnostic";

export function ShopeeCheck({
  feed,
  access,
  hunt,
  setup,
  busy,
  reportCheck,
}: {
  feed?: Feed;
  access?: ShopeeAccess;
  hunt: () => void;
  setup: () => void;
  busy: boolean;
  reportCheck: (s: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ text: string; ok: boolean }>();
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  async function run(source: Feed | ShopeeAccess) {
    if (active.current) return;
    const task = new AbortController();
    active.current = task;
    const timer = setTimeout(() => task.abort(), 12000);
    setPending(true);
    setResult(undefined);
    const api = "token" in source;
    if (api) reportCheck("");
    try {
      const outcome = await checkShopee(source, task.signal).catch(
        (error: unknown) => ({
          ok: false,
          text:
            error instanceof Error
              ? error.message
              : "Chưa đọc được nguồn Shopee.",
        }),
      );
      if (active.current !== task) return;
      const message = task.signal.aborted
        ? { ok: false, text: "Quá thời gian chờ. Hãy thử lại." }
        : outcome;
      const text =
        (api ? "API" : "Danh mục") +
        " · " +
        new Date().toLocaleTimeString("vi-VN") +
        " · " +
        message.text;
      setResult({ ...message, text });
      if (api) reportCheck(text);
    } finally {
      clearTimeout(timer);
      if (active.current === task) {
        active.current = null;
        setPending(false);
      }
    }
  }
  return (
    <section className="rounded-xl bg-slate-400/10 p-3 my-2 grid gap-2">
      <b>Kiểm tra nguồn Shopee</b>
      {feed ? (
        <button
          className="accent min-h-11"
          disabled={busy || pending}
          onClick={() => void run(feed)}
        >
          Kiểm tra danh mục Shopee
        </button>
      ) : (
        <button className="accent min-h-11" onClick={setup} disabled={busy}>
          Thêm danh mục Shopee từ tệp hoặc URL →
        </button>
      )}
      <small>
        Đọc danh mục không xác nhận quyền API. Thao tác kiểm tra không nhập kho
        hay ghi mốc bán.
      </small>
      {access ? (
        <>
          <button
            className="primary"
            disabled={busy || pending}
            onClick={() => void run(access)}
          >
            Kiểm tra quyền đọc Shopee
          </button>
          <small>
            Gửi một truy vấn tối đa một sản phẩm, không gửi từ khóa. Cần kiểm
            tra riêng quyền hưởng hoa hồng.
          </small>
        </>
      ) : (
        <small>
          {privateHost(location.origin)
            ? "Bật tìm qua Shopee ở mục 4 để kiểm tra API."
            : "Bản web công khai chỉ kiểm tra danh mục. API cần máy chủ riêng."}
        </small>
      )}
      {pending && <small role="status">Đang đọc nguồn…</small>}
      {result && (
        <div role="status" className="break-words">
          <small>{result.text}</small>
          {result.ok && (
            <button className="accent min-h-11" disabled={busy} onClick={hunt}>
              Săn riêng Shopee ngay →
            </button>
          )}
        </div>
      )}
    </section>
  );
}
