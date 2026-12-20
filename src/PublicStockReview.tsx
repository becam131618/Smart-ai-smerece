import { useState } from "react";
import type { Task, Props } from "./model";
import type { CampaignVisit } from "./CampaignLinks";
import { plannedStart } from "./proposalCampaign";
import { localTime } from "./time";
import { stockBlocker, publicStock } from "./publicStock";
import { CampaignOptions } from "./CampaignOptions";

export function PublicStockReview({
  task,
  data,
  save,
  go,
  close,
}: Props & { task: Task; go: CampaignVisit; close: () => void }) {
  const [price, quote] = useState("");
  const [variant, choose] = useState("");
  const [seller, name] = useState("");
  const [confirmed, check] = useState(false);
  const [handoff, select] = useState(false);
  const [start, schedule] = useState(() => localTime(plannedStart(Date.now())));
  const [error, tell] = useState("");
  const old = task.publicListing;
  if (!old || task.stage === "Hoàn thành") return null;
  const issue = stockBlocker(data, task);
  if (issue) return <small>{issue}</small>;
  function approve() {
    try {
      const patch = publicStock(
        data,
        task,
        {
          price,
          variant,
          seller,
          confirmed,
          start: handoff ? new Date(start).getTime() : undefined,
        },
        Date.now(),
      );
      save(patch);
      close();
      if (handoff)
        go(5, "campaign:" + patch.drafts[0].id, patch.products[0].code);
    } catch (err) {
      tell(err instanceof Error ? err.message : "Không thể lưu kho.");
    }
  }
  return (
    <details className="team-result my-3">
      <summary>Duyệt báo cáo và nhập kho</summary>
      <div
        className="grid gap-3 min-w-0 mt-3"
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target instanceof HTMLInputElement)
            e.preventDefault();
        }}
      >
        <p className="whitespace-pre-line break-words">{task.result}</p>
        <small>
          Mở nguồn phía trên để kiểm tra mã {old.code}, ảnh, nhà bán và giá hiện
          tại. Giá báo cáo {old.price.toLocaleString("vi-VN")} ₫.
        </small>
        <label>
          Nhà bán (nếu biết)
          <input
            value={seller}
            maxLength={200}
            onChange={(e) => {
              name(e.target.value);
              check(false);
            }}
          />
        </label>
        <label>
          Phân loại đã kiểm tra (nếu có)
          <input
            value={variant}
            maxLength={120}
            onChange={(e) => {
              choose(e.target.value);
              check(false);
            }}
          />
        </label>
        <label>
          Giá vừa kiểm tra (₫)
          <input
            inputMode="numeric"
            placeholder="Ví dụ 250000"
            value={price}
            onChange={(e) => {
              quote(e.target.value);
              check(false);
            }}
          />
        </label>
        {price && Number(price) !== old.price && (
          <small>Giá khác báo cáo. Kho và bản nháp sẽ dùng giá vừa nhập.</small>
        )}
        <label className="flex items-center gap-2 min-h-11">
          <input
            type="checkbox"
            className="shrink-0"
            checked={confirmed}
            onChange={(e) => check(e.target.checked)}
          />
          Tôi đã kiểm tra đúng sản phẩm và giá tại sàn
        </label>
        <CampaignOptions
          data={data}
          handoff={handoff}
          select={(flag) => {
            select(flag);
            tell("");
          }}
          start={start}
          schedule={schedule}
        />
        <small>
          Hoàn thành nhiệm vụ và lưu liên kết gốc. Chưa gắn liên kết tiếp thị.
        </small>
        {error && <p role="alert">{error}</p>}
        <button
          type="button"
          className="primary min-h-11"
          disabled={!confirmed || !price}
          onClick={approve}
        >
          {handoff ? "Duyệt, lưu kho và giao việc" : "Duyệt và lưu vào kho"}
        </button>
      </div>
    </details>
  );
}
