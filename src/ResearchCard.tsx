import type { Offer } from "./discovery";
import type { Props } from "./model";
import { assignResearch, openResearch, researchNote } from "./publicResearch";

export function ResearchCard({
  item,
  data,
  save,
  open,
}: { item: Offer; open: (id: string) => void } & Props) {
  const note = researchNote(item);
  const existing = openResearch(data, item);
  const agent = data.agents[1];
  return (
    <details className="team-result my-2">
      <summary>Nghiên cứu · {note.label}</summary>
      <p className="whitespace-pre-line break-words">{note.result}</p>
      {existing ? (
        <button className="accent w-full" onClick={() => open(existing.id)}>
          Mở báo cáo trong Văn phòng AI
        </button>
      ) : agent.active ? (
        <button
          className="primary w-full"
          onClick={() => {
            const patch = assignResearch(data, item, Date.now());
            if (patch) save(patch, "Đã lưu báo cáo nghiên cứu chờ duyệt.");
          }}
        >
          Giao nghiên cứu cho {agent.name}
        </button>
      ) : (
        <small>Nhân viên nghiên cứu đang tạm dừng.</small>
      )}
      {existing && (
        <small>
          Báo cáo đã lưu có thể khác dữ liệu vừa đọc. Mở Văn phòng sẽ rời kết
          quả tạm.
        </small>
      )}
    </details>
  );
}
