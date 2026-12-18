import { useState } from "react";
import { FileDown } from "lucide-react";

import type { Product } from "./model";

export function ImportPage({ preview }: { preview: (p: Product) => void }) {
  const [busy, wait] = useState(false);
  const [message, show] = useState("");
  async function importPage(file: File) {
    wait(true);
    show("");
    try {
      const { archiveProduct } = await import("./webarchive");
      preview(await archiveProduct(file));
    } catch (err) {
      show(
        err instanceof Error && err.constructor === Error
          ? err.message
          : "Không đọc được trang. Hãy chọn bản lưu trang sản phẩm có địa chỉ HTTPS.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details className="safari-source">
      <summary>
        <FileDown aria-hidden="true" />
        Nhập trang từ Safari
      </summary>
      <small>
        Chọn bản lưu của một trang sản phẩm công khai. Tệp được đọc trên máy.
        Ảnh sẽ tải từ nguồn.
      </small>
      <label className="primary cursor-pointer flex items-center justify-center min-h-11 rounded-lg focus-within:ring-2">
        Chọn bản lưu trang
        <input
          disabled={busy}
          type="file"
          className="sr-only"
          accept=".webarchive,application/x-webarchive,.htm,.html,text/html"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void importPage(file);
          }}
        />
      </label>
      {busy && <p role="status">Đang đọc trang…</p>}
      {message && <p role="alert">{message}</p>}
      <ol className="list-decimal ml-5 space-y-2 my-3">
        <li>Mở trang chi tiết trong Safari, chờ ảnh và giá hiện ra.</li>
        <li>
          Chọn <b>Chia sẻ → Tùy chọn → Kho lưu trữ web</b> (Web Archive) nếu có,
          rồi <b>Lưu vào Tệp</b>.
        </li>
        <li>
          Chọn tệp ở trên. Kiểm tra đúng sản phẩm, ảnh và giá trước khi lưu.
        </li>
      </ol>
    </details>
  );
}
