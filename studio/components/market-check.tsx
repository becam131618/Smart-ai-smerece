"use client";

import { useState } from "react";
import { probeMarkets } from "@/lib/tool-actions";

export function MarketCheck({ edit }: { edit: boolean }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof probeMarkets>>>();
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    setResult(undefined);
    try {
      setResult(await probeMarkets());
    } catch {
      setResult(null);
    } finally {
      setBusy(false);
    }
  }
  return <section className="panel stack" aria-label="Kiểm tra nguồn hàng" style={{gridColumn:"1 / -1"}}>
    <h3>Nguồn hàng công khai</h3>
    <p>Tìm “tai nghe” trên Shopee, Lazada và Tiki. Đối chiếu mã, giá và ảnh của một sản phẩm mỗi sàn. Kết quả chỉ áp dụng cho lần thử này.</p>
    {edit ? <>
      <button type="button" className="primary" disabled={busy} onClick={run}>
        {busy ? "Đang kiểm tra ba sàn…" : "Kiểm tra ba sàn"}
      </button>
      <div role="status" className="stack">
        {result === null && <small>Kiểm tra quyền quản lý và tải lại trang để thử lại.</small>}
        {result && <>
          <small>Giờ Việt Nam · {new Date(result.at).toLocaleString("vi-VN", { timeZone:"Asia/Ho_Chi_Minh" })}</small>
          <div className="cards">
            {result.rows.map(row => <div className="entry stack" key={row.market}>
              <strong>{row.market}</strong>
              <span>{row.message}</span>
              {row.link && <a href={row.link} target="_blank" rel="noreferrer">Mở sản phẩm ↗</a>}
            </div>)}
          </div>
        </>}
      </div>
    </> : <small>Chỉ quản lý có thể kiểm tra nguồn hàng.</small>}
  </section>;
}
