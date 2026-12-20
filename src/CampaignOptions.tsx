import type { Data } from "./model";
export function CampaignOptions({
  data,
  handoff,
  select,
  start,
  schedule,
}: {
  data: Data;
  handoff: boolean;
  select: (flag: boolean) => void;
  start: string;
  schedule: (v: string) => void;
}) {
  const available = data.agents[3].active && data.agents[4].active;
  return (
    <>
      {" "}
      {available ? (
        <label className="flex gap-2 items-center min-h-11">
          <input
            className="shrink-0"
            type="checkbox"
            checked={handoff}
            onChange={(e) => {
              select(e.target.checked);
            }}
          />
          Giao thêm cho Nội dung và Marketing
        </label>
      ) : (
        <small>
          Nhân viên nội dung hoặc Marketing đang tạm dừng. Bạn vẫn có thể lưu
          kho.
        </small>
      )}
      {handoff && (
        <>
          <small>
            {data.agents[3].name} soạn 4 bản nháp theo mẫu.{" "}
            {data.agents[4].name} lập kế hoạch Facebook, TikTok và YouTube
            Shorts trong 3 ngày. Chưa đăng, lên lịch hoặc chi tiền.
          </small>
          <label>
            Giờ dự kiến ngày đầu
            <input
              type="datetime-local"
              value={start}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              onChange={(e) => schedule(e.target.value)}
            />
          </label>
        </>
      )}
    </>
  );
}
