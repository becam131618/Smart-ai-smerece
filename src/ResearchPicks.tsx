import { useState } from "react";
import type { Props } from "./model";
import type { Offer } from "./discovery";
import { Photo } from "./Photo";
import { money } from "./services";
import { researchPicks, assignPicks } from "./researchSelection";

export function ResearchPicks({
  data,
  save,
  rows,
  open,
}: Props & { rows: Offer[]; open: (id: string) => void }) {
  const [excluded, skip] = useState<string[]>([]);
  const [error, tell] = useState("");
  const picks = researchPicks(data, rows, Date.now());
  const agent = data.agents[1];
  const pending = picks.filter((p) => !p.task);
  const selected = pending.filter((p) => !excluded.includes(p.code));
  function assign() {
    const patch = assignPicks(
      data,
      selected.map((p) => p.item),
      Date.now(),
    );
    if (!patch)
      return tell("Dữ liệu đã thay đổi. Hãy tìm lại trước khi giao việc.");
    tell("");
    save(
      patch,
      "Đã giao " +
        selected.length +
        " sản phẩm cho " +
        agent.name +
        ". Báo cáo đang chờ duyệt.",
    );
  }
  if (!rows.length) return null;
  if (!picks.length)
    return (
      <p className="team-result">
        Chưa có sản phẩm đủ căn cứ để ưu tiên. Giá thấp hoặc tổng đã bán riêng
        lẻ chưa cho biết xu hướng.
      </p>
    );
  return (
    <section className="team-result grid gap-3" aria-label="Đề xuất nghiên cứu">
      <b>Ưu tiên nghiên cứu · {picks.length} sản phẩm</b>
      <small>
        Chọn theo quy tắc từ kết quả đang lọc. Đánh giá tốt chưa chứng minh lượt
        bán tăng. Hoa hồng chưa xác minh.
      </small>
      {picks.map(({ item: { p }, market, code, reason, task }) => (
        <div className="with-photo" key={code}>
          <Photo p={p} compact />
          <div className="min-w-0 break-words">
            <a href={p.url} target="_blank" rel="noreferrer">
              {p.name} ↗
            </a>
            <small>
              {market} · {code} · {money(p)}
            </small>
            <div>{reason}</div>
            {task ? (
              <button className="accent min-h-11" onClick={() => open(task.id)}>
                Mở nhiệm vụ đã giao
              </button>
            ) : (
              agent.active && (
                <label className="flex items-center gap-2 min-h-11">
                  <input
                    type="checkbox"
                    aria-label={"Chọn " + code}
                    checked={!excluded.includes(code)}
                    onChange={(e) =>
                      skip(
                        e.target.checked
                          ? excluded.filter((c) => c !== code)
                          : [...excluded, code],
                      )
                    }
                  />
                  Chọn nghiên cứu
                </label>
              )
            )}
          </div>
        </div>
      ))}
      {pending.length > 0 &&
        (agent.active ? (
          <>
            <small>
              {agent.name} sẽ lập một báo cáo chờ duyệt cho mỗi mục. Chưa nhập
              kho.
            </small>
            <button
              className="primary w-full"
              disabled={!selected.length}
              onClick={assign}
            >
              Giao nghiên cứu {selected.length} sản phẩm
            </button>
          </>
        ) : (
          <small>Nhân viên nghiên cứu đang tạm dừng.</small>
        ))}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
