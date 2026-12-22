import type { Data, Task } from "./model";
export type CampaignVisit = (page: number, id?: string, code?: string) => void;
export function CampaignLinks({
  data,
  task,
  go,
}: {
  data: Data;
  task: Task;
  go: CampaignVisit;
}) {
  const id = task.campaignId;
  if (!id) return null;
  const drafts = data.drafts.filter((d) => d.campaign?.id === id);
  const first = drafts[0];
  if (!first) return <small>Bản nháp chiến dịch đã bị xóa.</small>;
  return (
    <div className="grid gap-2 my-3">
      <small>Duyệt nhiệm vụ không tự duyệt bản nháp hoặc thêm lịch đăng.</small>
      <button
        type="button"
        className="accent min-h-11"
        onClick={() => go(5, "campaign:" + id, first.code)}
      >
        Mở chiến dịch · {first.code}
      </button>
      {[3, 5].includes(task.agent) &&
        drafts
          .filter((d) => task.agent === 3 || d.format === "Tư vấn khách hàng")
          .map((d) => (
            <button
              key={d.id}
              type="button"
              className="accent min-h-11"
              onClick={() => go(4, d.id)}
            >
              Xem nháp · {d.format}
            </button>
          ))}
    </div>
  );
}
