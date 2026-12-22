import { useState } from "react";
import type { Draft, Props } from "./model";
import type { Visit } from "./DraftActions";
import { plannedStart } from "./proposalCampaign";
import { localTime } from "./schedule";
import { canExpand, expandDraft } from "./draftCampaign";

export function DraftCampaign({
  data,
  draft,
  save,
  go,
}: Props & { draft: Draft; go: Visit }) {
  const [error, tell] = useState("");
  if (draft.campaign)
    return (
      <button
        className="accent min-h-11"
        onClick={() => go(5, "campaign:" + draft.campaign!.id, draft.code)}
      >
        Về chiến dịch · {draft.code}
      </button>
    );
  if (!canExpand(data, draft)) return null;
  return (
    <details className="w-full min-w-0 my-2">
      <summary className="accent min-h-11 cursor-pointer">
        Tạo chiến dịch từ bài đã duyệt
      </summary>
      <small>
        Giữ nguyên {draft.format}. Soạn thêm 3 bản theo mẫu để đủ Facebook,
        TikTok, YouTube Shorts và tư vấn. Giao việc cho Nội dung, Marketing và
        Bán hàng.
      </small>
      <form
        className="grid gap-2 min-w-0"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const start = new Date(
              String(new FormData(e.currentTarget).get("start")),
            ).getTime();
            const patch = expandDraft(data, draft, start, Date.now());
            save(patch, "Đã giao 3 nhiệm vụ. Chưa đăng bài hoặc gửi tin.");
            go(5, "campaign:" + patch.tasks[0].campaignId, draft.code);
          } catch (err) {
            tell((err as Error).message);
          }
        }}
      >
        <label>
          Giờ dự kiến ngày đầu (Facebook)
          <input
            className="min-w-0 w-full"
            type="datetime-local"
            name="start"
            required
            defaultValue={localTime(plannedStart(Date.now()))}
          />
        </label>
        <small>
          TikTok và YouTube Shorts lần lượt vào hai ngày tiếp theo. Chưa đặt
          lịch, đăng bài hay gửi tin.
        </small>
        <button className="primary w-full">Tạo và giao 3 nhiệm vụ</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
