import { useState } from "react";
import { Package, Camera } from "lucide-react";
import type { Product } from "./model";
export function Photo({ p }: { p: Product }) {
  return p.photo ? (
    <img className="thumb" src={p.photo} alt={p.name} loading="lazy" />
  ) : (
    <i>
      <Package />
    </i>
  );
}
async function shrink(file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10000000)
    throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const ratio = Math.min(1, 640 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function PhotoInput({ initial }: { initial?: string }) {
  const [src, set] = useState(initial || ""),
    [busy, wait] = useState(false);
  return (
    <div className="mb-4">
      <label>
        <span className="flex items-center gap-2">
          <Camera />
          Ảnh sản phẩm
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            wait(true);
            try {
              set(await shrink(file));
            } catch {
              alert("Chọn ảnh JPEG, PNG hoặc WebP tối đa 10 MB.");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      <input type="hidden" name="photo" value={src} />
      {busy && <p>Đang xử lý ảnh…</p>}
      {src && (
        <div className="flex gap-3">
          <img className="thumb" alt="Ảnh đã chọn" src={src} />
          <button disabled={busy} type="button" onClick={() => set("")}>
            Gỡ ảnh
          </button>
        </div>
      )}
      <small>Ảnh được thu nhỏ và lưu trong trình duyệt.</small>
    </div>
  );
}
