import { useState } from "react";
import { assignContent, pendingContent } from "./contentAssignment";
import type { Product, Props } from "./model";
import { offerFormats, type OfferFormat } from "./offerDraft";

export function ContentAssignment({
  data,
  save,
  p,
  openDraft,
}: Props & { p: Product; openDraft: (id: string) => void }) {
  const [error, tell] = useState("");
  const agent = data.agents[3];
  if (!p.url || p.origin === "Mẫu" || p.research?.sample) return null;
  function start(format: OfferFormat) {
    try {
      const patch = assignContent(data, p, format, Date.now());
      save(patch, "Đã ghi nhiệm vụ và tạo bản nháp chờ duyệt.");
      openDraft(patch.drafts[0].id);
    } catch (e) {
      tell((e as Error).message);
    }
  }
  return (
    <details className="my-2 min-w-0">
      <summary className="accent cursor-pointer min-h-11">
        Giao viết nội dung
      </summary>
      <small>
        {agent.name} · {p.code} · {p.name}
      </small>
      <small>
        Soạn theo mẫu trên thiết bị, ghi nhiệm vụ và mở bản nháp để bạn duyệt.
        Không tự đăng bài.
      </small>
      {!agent.active && <p>Nhân viên nội dung đang tạm dừng.</p>}
      {offerFormats.map((format) => {
        const draft = pendingContent(data, p, format);
        if (!draft && !agent.active) return null;
        return (
          <button
            type="button"
            key={format}
            className="primary w-full mt-2"
            onClick={() => (draft ? openDraft(draft.id) : start(format))}
          >
            {draft ? "Mở nháp" : "Giao soạn"} · {format}
          </button>
        );
      })}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
