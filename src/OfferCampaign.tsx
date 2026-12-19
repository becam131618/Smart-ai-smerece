import { useRef, useState, useEffect } from "react";
import { Photo } from "./Photo";
import { StartTeam } from "./TeamDesk";
import { renderDraft } from "./content";
import { planTeam, teamDrafts } from "./handoff";
import { campaignIssue, startOfferCampaign } from "./campaignStart";
import { salesSignal, salesText } from "./marketEvidence";
import { updateIssue } from "./sourceFreshness";
import { rateOf } from "./catalog";
import { money } from "./services";
import type { Plan } from "./director";
import type { Product, Props } from "./model";

export function OfferCampaign({
  data,
  save,
  product: p,
  close,
  team,
}: Props & {
  product: Product;
  close: () => void;
  team: (code: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [plan, setPlan] = useState<Plan>();
  const [error, tell] = useState("");
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    let active = true;
    const issue = campaignIssue(p, Date.now());
    if (issue) tell(issue);
    else
      planTeam(p)
        .then((result) => {
          if (active) setPlan(result);
        })
        .catch((e) => {
          if (active) tell(e.message);
        });
    return () => {
      active = false;
      node.close();
    };
  }, [p]);
  const now = Date.now();
  const signal = salesSignal(p.weeklySales, now);
  const rate = rateOf(p);
  return (
    <dialog
      className="offer-review campaign-preview"
      ref={dialog}
      onCancel={close}
      aria-label="Xem trước chiến dịch"
    >
      <div className="row">
        <h2>Xem trước chiến dịch</h2>
        <button className="accent" onClick={close}>
          Quay lại
        </button>
      </div>
      <div className="with-photo my-3">
        <Photo p={p} compact />
        <div>
          <b>{p.name}</b>
          <small>
            {p.code} · {money(p)}
          </small>
          <small>
            {rate == null
              ? "Nguồn chưa nêu hoa hồng"
              : (p.shopeeInfo ? "Hoa hồng tối đa " : "Hoa hồng tham khảo ") +
                rate.toLocaleString("vi-VN") +
                "%"}
          </small>
        </div>
      </div>
      <div className="rounded-xl bg-slate-400/10 p-3">
        {p.url && (
          <a
            className="accent inline-flex items-center min-h-11"
            target="_blank"
            rel="noreferrer"
            href={p.url}
          >
            Đối chiếu sản phẩm gốc ↗
          </a>
        )}
        <div>
          <b>{signal?.reason ?? "Chưa đủ dữ liệu xu hướng"}</b>
        </div>
        <small>
          {salesText(signal)}
          {signal && " · đến " + signal.end}
        </small>
        <small>
          {updateIssue(p, now, now) ||
            (!p.sourceUpdatedAt && "Chưa rõ giờ cập nhật giá và hoa hồng.")}
        </small>
        <small>
          {p.affiliate
            ? "Đã chọn liên kết tiếp thị. Kiểm tra quyền hưởng trước khi đăng."
            : "Chưa gắn liên kết tiếp thị."}
        </small>
      </div>
      {plan && (
        <>
          <details className="mt-3">
            <summary>Phân công 7 nhân viên</summary>
            {plan.steps.map((step) => (
              <p key={step.agent} className="py-1">
                {step.agent + 1}. {data.agents[step.agent].name} · {step.title}
              </p>
            ))}
          </details>
          <small>
            Quy trình mô phỏng theo mẫu. Bạn duyệt từng bước. Hai bản nháp được
            lưu khi đội nội dung nhận việc ở bước 4. Không tự đăng bài.
          </small>
          <StartTeam
            product={p}
            plan={plan}
            now={now}
            preview={(brief) =>
              teamDrafts(plan, brief).map((d) => (
                <details key={d.format}>
                  <summary>Xem thử · {d.format}</summary>
                  <p className="whitespace-pre-wrap break-words text-sm mt-2">
                    {renderDraft(d)}
                  </p>
                </details>
              ))
            }
            start={(brief) => {
              try {
                const patch = startOfferCampaign(data, plan, brief);
                save(patch);
                team(p.code);
              } catch (e) {
                tell((e as Error).message);
              }
            }}
          />
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
