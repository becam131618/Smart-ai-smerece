import { useState } from "react";
import type { Props, Task } from "./model";
import type { CampaignVisit } from "./CampaignLinks";
import { Photo } from "./Photo";
import {
  plannedStart,
  resumeCampaign,
  stockedProduct,
} from "./proposalCampaign";
import { localTime } from "./time";
import { campaignIssue } from "./campaignStart";

export function StockHandoff({
  data,
  task,
  save,
  go,
}: Props & { task: Task; go: CampaignVisit }) {
  const [start, schedule] = useState(() => localTime(plannedStart(Date.now())));
  const [error, tell] = useState("");
  const p = stockedProduct(data, task);
  if (!p) return null;
  const existing = data.drafts.find(
    (d) => d.code === p.code && d.campaign,
  )?.campaign;
  if (existing)
    return (
      <button
        type="button"
        className="accent min-h-11"
        onClick={() => go(5, "campaign:" + existing.id, p.code)}
      >
        Mở chiến dịch hiện có · {p.code}
      </button>
    );
  if (!data.tasks.includes(task))
    return <small>Lưu thay đổi nhiệm vụ trước khi bàn giao.</small>;
  const paused = [0, 2, 3, 4]
    .filter((i) => !data.agents[i].active)
    .map((i) => data.agents[i].name);
  const blocker =
    campaignIssue(p, Date.now()) ||
    (paused.length ? "Cần bật lại nhân viên · " + paused.join(", ") : "");
  function launch() {
    try {
      const patch = resumeCampaign(
        data,
        task,
        Date.now(),
        new Date(start).getTime(),
      );
      save(patch);
      go(5, "campaign:" + patch.drafts[0].id, patch.drafts[0].code);
    } catch (e) {
      tell(e instanceof Error ? e.message : "Không thể bàn giao.");
    }
  }
  return (
    <section
      aria-label="Bàn giao từ kho"
      className="team-result grid min-w-0 gap-3 my-3"
    >
      <b>Giao tiếp cho Nội dung và Marketing</b>
      <div className="flex gap-3 items-center min-w-0">
        <Photo p={p} compact />
        <div className="min-w-0 break-words">
          {p.name}
          <small>
            {p.code} · {p.price.toLocaleString("vi-VN")} ₫{" "}
            {p.seller && " · " + p.seller}
          </small>
        </div>
      </div>
      <a href={p.url} target="_blank" rel="noreferrer">
        Kiểm tra giá và phân loại trên sàn ↗
      </a>
      {blocker ? (
        <small>{blocker}</small>
      ) : (
        <>
          <small>
            Dùng giá hiện tại trong kho để soạn nháp theo mẫu cho Facebook,
            TikTok, YouTube Shorts và tư vấn. Kế hoạch 3 ngày cần bạn duyệt.
            Chưa lên lịch hay đăng bài.
          </small>
          <label>
            Giờ dự kiến ngày đầu
            <input
              type="datetime-local"
              value={start}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              onChange={(e) => {
                schedule(e.target.value);
                tell("");
              }}
            />
          </label>
          {error && <small role="alert">{error}</small>}
          <button className="primary min-h-11" type="button" onClick={launch}>
            Tạo 4 bản nháp và giao việc
          </button>
        </>
      )}
    </section>
  );
}
