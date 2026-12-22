import { useState } from "react";
import { identify } from "./marketIdentity";
import { type Props, type Product, purchase } from "./model";
import { Photo } from "./Photo";
import { publicBatch } from "./publicMarket";
import { inspectReplacement, repairSource, replacement } from "./sourceRepair";
import { money } from "./services";
import { scheduleIssue } from "./scheduleCheck";

export function RepairSource({
  data,
  save,
  p,
  close,
}: Props & { p: Product; close: (message?: string) => void }) {
  const [value, type] = useState("");
  const [busy, run] = useState(false);
  const [error, tell] = useState("");
  const [preview, set] = useState<ReturnType<typeof inspectReplacement>>();
  async function verify(file?: File) {
    run(true);
    tell("");
    set(undefined);
    try {
      const { market, url } = replacement(p, value);
      const batch = await publicBatch(market, "", file, undefined, url);
      set(inspectReplacement(p, url, batch, Date.now(), !!file));
    } catch (e) {
      tell((e as Error).message);
    } finally {
      run(false);
    }
  }
  function commit() {
    if (!preview) return;
    try {
      const now = Date.now();
      const patch = repairSource(data, preview, now);
      const blocked = patch.posts.filter(
        (x) =>
          x.source.code === p.code &&
          scheduleIssue({ ...data, ...patch }, x, now),
      ).length;
      save(patch);
      close(
        "Đã đổi liên kết nguồn · " +
          p.code +
          (blocked ? " · " + blocked + " lịch tạm dừng." : "") +
          (patch.drafts.some((d, i) => d !== data.drafts[i])
            ? " Duyệt lại bản nháp rồi sửa lịch."
            : ""),
      );
    } catch (e) {
      tell((e as Error).message);
      set(undefined);
    }
  }
  return (
    <div
      role="region"
      aria-label="Sửa liên kết nguồn"
      className="team-result grid min-w-0 gap-3 break-words"
    >
      <b>Sửa liên kết nguồn · {p.code}</b>
      <small>
        {p.name} · {money(p)} · {identify(p.url).code}
      </small>
      <a className="break-all" href={p.url} target="_blank" rel="noreferrer">
        {p.url} ↗
      </a>
      <label>
        Liên kết sản phẩm mới
        <input
          type="url"
          inputMode="url"
          autoCapitalize="none"
          disabled={busy}
          value={value}
          onChange={(e) => {
            type(e.target.value);
            tell("");
            set(undefined);
          }}
          placeholder="https://…"
        />
      </label>
      <small>
        Dán đường dẫn đầy đủ sau khi mở sản phẩm trên sàn. Ứng dụng bỏ tham số
        theo dõi.
      </small>
      <button
        type="button"
        className="accent min-h-11"
        disabled={busy || !value.trim()}
        onClick={() => verify()}
      >
        {busy ? "Đang kiểm tra…" : "Kiểm tra liên kết mới"}
      </button>
      <label className="min-w-0">
        Hoặc kiểm tra bằng bản lưu Safari mới
        <input
          type="file"
          accept=".html,.htm,.webarchive"
          disabled={busy || !value.trim()}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void verify(f);
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {preview && (
        <>
          <div className="flex items-center gap-2 min-w-0">
            <Photo p={preview.item} compact />
            <div className="min-w-0">
              <b>{preview.item.name}</b>
              <small>
                {preview.item.code} · {money(preview.item)} ·{" "}
                {preview.check.stock === "in"
                  ? "Nguồn ghi còn hàng"
                  : "Chưa rõ tồn kho"}
              </small>
            </div>
          </div>
          <a
            className="break-all"
            href={preview.check.url}
            target="_blank"
            rel="noreferrer"
          >
            {preview.check.url} ↗
          </a>
          <small>
            {preview.check.archive
              ? "Bản lưu khớp mã. Chưa xác minh truy cập trực tiếp."
              : "Trang công khai khớp mã."}{" "}
            Kiểm tra đúng nhà bán và phân loại trước khi lưu. Giữ nguyên giá kho
            và liên kết tiếp thị.
          </small>
          {p.price !== preview.item.price && (
            <p>Giá nguồn khác kho. Lịch liên quan sẽ tạm dừng.</p>
          )}
          {purchase(p).link !==
            purchase({ ...p, url: preview.check.url }).link && (
            <p>
              Bản nháp dùng liên kết cũ sẽ được cập nhật. Bạn cần duyệt lại và
              sửa lịch chưa chạy.
            </p>
          )}
          <button type="button" className="primary min-h-11" onClick={commit}>
            Xác nhận đổi liên kết
          </button>
        </>
      )}
      <button type="button" className="min-h-11" onClick={() => close()}>
        Hủy sửa
      </button>
    </div>
  );
}
