import { CampaignLinks, type CampaignVisit } from "./CampaignLinks";
import { ProposalReview } from "./ProposalReview";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { roles, type Props } from "./model";
import { approveResult, reviewInfo } from "./operations";
import { Photo } from "./Photo";

export function DeskReview({
  data,
  save,
  id,
  close,
  open,
  go,
}: Props & {
  id: string;
  go: CampaignVisit;
  close: () => void;
  open: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, tell] = useState("");
  const info = reviewInfo(data, id);
  if (!info) return null;
  const { task, team, next, blocked } = info;
  async function approve() {
    if (busy) return;
    setBusy(true);
    try {
      const patch = await approveResult(data, id);
      await save(patch);
      close();
    } catch (e) {
      tell(e instanceof Error ? e.message : "Chưa thể duyệt kết quả.");
      setBusy(false);
    }
  }
  return (
    <div className="overlay">
      <div
        className="modal desk-review"
        role="dialog"
        aria-modal="true"
        aria-label="Duyệt kết quả"
      >
        <div className="row">
          <h2>
            {data.agents[task.agent].name} · {roles[task.agent]}
          </h2>
          <button disabled={busy} title="Đóng kết quả" onClick={close}>
            <X />
          </button>
        </div>
        {team && (
          <div className="flex gap-3 items-center my-3">
            <Photo
              compact
              p={data.products.find((p) => p.code === team.product.code)}
            />
            <b>
              {team.product.name}
              <small>
                {team.product.code} · Bước {task.agent + 1}/7
              </small>
            </b>
          </div>
        )}
        <h3>{task.title}</h3>
        <p className="team-result my-3">{task.result}</p>
        <CampaignLinks task={task} data={data} go={go} />
        {task.proposal && (
          <ProposalReview
            go={go}
            key={task.id}
            data={data}
            task={task}
            save={save}
            close={close}
          />
        )}
        <small>Chỉ duyệt nhiệm vụ nội bộ. Không đăng bài hoặc gửi tin.</small>
        {(error || blocked) && <p role="alert">{error || blocked}</p>}
        {!blocked && (
          <button
            className="primary w-full my-2"
            disabled={busy}
            onClick={approve}
          >
            <Check />
            {next
              ? "Duyệt và chuyển cho " + next.name
              : task.proposal
                ? "Hoàn thành không nhập kho"
                : "Duyệt và hoàn thành"}
          </button>
        )}
        <button className="accent w-full" disabled={busy} onClick={open}>
          {team ? "Mở quy trình và yêu cầu sửa" : "Mở nhiệm vụ để chỉnh sửa"}
        </button>
      </div>
    </div>
  );
}
