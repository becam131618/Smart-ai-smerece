import { Download, Check } from "lucide-react";
import { formats, type Draft, type Product } from "./model";
import { packState } from "./contentPack";
import { recover } from "./workspace";
import { Photo } from "./Photo";

export function PackReview({
  draft,
  drafts,
  product,
  show,
  dirty,
}: {
  draft: Draft;
  drafts: Draft[];
  product?: Product;
  show: (d: Draft) => void;
  dirty: boolean;
}) {
  const { items, approved, text } = packState(draft, drafts, product);
  const pending =
    dirty || items.some((d) => d.id !== draft.id && recover(d) !== d.body);
  const ready = text && !pending;
  function download() {
    if (!text || pending) return;
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "noi-dung-" + draft.code + ".txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return (
    <div className="pack-review mb-4">
      <div className="flex gap-3 items-center">
        <Photo p={product} compact />
        <div>
          <b>Bộ nội dung · {draft.code}</b>
          <small>
            Đã duyệt {approved.length}/{formats.length} mục
          </small>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3 sm:grid-cols-3">
        {items.map((d) => (
          <button
            key={d.id}
            className={d.id === draft.id ? "primary" : "accent"}
            aria-pressed={d.id === draft.id}
            onClick={() => show(d)}
          >
            {approved.includes(d) && <Check aria-label="Đã duyệt" size={15} />}
            {d.format}
          </button>
        ))}
      </div>
      {ready ? (
        <button className="primary mt-3 w-full" onClick={download}>
          <Download />
          Tải bộ nội dung (.txt)
        </button>
      ) : (
        <small className="mt-2">
          {items.length !== formats.length
            ? "Bộ thiếu mục đã xóa. Tạo bộ mới để xuất đầy đủ."
            : pending
              ? "Lưu hoặc bỏ các chỉnh sửa tạm trước khi tải."
              : "Duyệt đủ 7 mục còn khớp với kho để tải bộ văn bản."}
        </small>
      )}
    </div>
  );
}
