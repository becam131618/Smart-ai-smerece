import { plannedStart, proposalCampaign } from "./proposalCampaign";
import { localTime } from "./time";
import type { CampaignVisit } from "./CampaignLinks";
import { useEffect, useRef, useState } from "react";
import { estimate } from "./shopeeAnalysis";
import { loadFeeds } from "./marketFeeds";
import { Photo } from "./Photo";
import { checkSaved, type Check } from "./sourceCheck";
import { matchProposal, reportText, stockDecision, terms } from "./proposal";
import type { Props, Task } from "./model";

export function ProposalReview({
  data,
  task,
  save,
  close,
  go,
}: Props & { task: Task; close: () => void; go: CampaignVisit }) {
  const [review, set] = useState<{
    check: Check;
    match: ReturnType<typeof matchProposal>;
  }>();
  const [handoff, select] = useState(false);
  const [start, schedule] = useState(() => localTime(plannedStart(Date.now())));
  const available = data.agents[3].active && data.agents[4].active;
  const [price, quote] = useState("");
  const [variant, choose] = useState("");
  const [busy, run] = useState(false);
  const [error, tell] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const old = task.proposal;
  if (!old) return null;
  async function verify() {
    const ctrl = new AbortController();
    request.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 15000);
    run(true);
    tell("");
    set(undefined);
    choose("");
    try {
      const feed = (await loadFeeds()).find((f) =>
        task.id.startsWith("source:" + f.market + ":"),
      );
      if (!feed)
        throw Error(
          "Chưa có danh mục trên thiết bị này. Mở nguồn để thiết lập.",
        );
      const check = await checkSaved(feed, ctrl.signal);
      ctrl.signal.throwIfAborted();
      const match = matchProposal(task, check, data.products, Date.now());
      set({ check, match });
      quote(
        match.current.max === match.current.price
          ? String(match.current.price)
          : "",
      );
    } catch (e) {
      tell(
        ctrl.signal.aborted
          ? "Hết thời gian kiểm tra."
          : e instanceof TypeError
            ? "Không tải được nguồn. Kiểm tra mạng và quyền đọc."
            : e instanceof Error
              ? e.message
              : "Không kiểm tra được nguồn.",
      );
    } finally {
      clearTimeout(timer);
      run(false);
    }
  }
  function approve() {
    if (!review) return;
    try {
      if (handoff) {
        const campaign = proposalCampaign(
          data,
          task,
          review.check,
          Date.now(),
          Number(price),
          variant,
          new Date(start).getTime(),
        );
        save(campaign);
        close();
        go(5, "campaign:" + campaign.drafts[0].id, campaign.products[0].code);
        return;
      }
      const patch = stockDecision(
        data,
        task,
        review.check,
        Date.now(),
        Number(price),
        variant,
      );
      save(patch);
      close();
    } catch (e) {
      tell(e instanceof Error ? e.message : "Không thể lưu kho.");
    }
  }
  const current = review?.match.current;
  const ready =
    task.review === "Chờ duyệt" &&
    task.stage !== "Hoàn thành" &&
    task.agent === 1 &&
    data.tasks.includes(task) &&
    data.agents[0].active &&
    data.agents[1].active;
  return (
    <div className="proposal-review grid gap-2 my-3 min-w-0">
      <div className="flex items-center gap-3">
        <Photo p={current ?? old} compact />
        <div className="min-w-0">
          <b>{old.name}</b>
          <a href={current?.url ?? old.url} target="_blank" rel="noreferrer">
            Xem sản phẩm gốc ↗
          </a>
        </div>
      </div>
      <small>Lúc giao việc · {terms(old)}</small>
      {ready ? (
        <>
          <button
            className="accent w-full min-h-11"
            type="button"
            disabled={busy}
            onClick={verify}
          >
            {busy ? "Đang đối chiếu…" : "Đối chiếu nguồn trước khi nhập kho"}
          </button>
          {current && (
            <>
              <b>
                {terms(old) !== terms(current)
                  ? "Giá hoặc hoa hồng đã thay đổi"
                  : "Giá và hoa hồng khớp"}
              </b>
              <small>
                {review && "url" in review.check.feed
                  ? "URL vừa đọc"
                  : "Tệp trên thiết bị"}{" "}
                · {new Date(current.checked).toLocaleString("vi-VN")}
              </small>
              <p className="team-result whitespace-pre-line">
                {reportText(current, current.checked)}
              </p>
              {current.max !== current.price && (
                <>
                  <label>
                    Phân loại đã kiểm tra
                    <input
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.preventDefault();
                      }}
                      value={variant}
                      onChange={(e) => choose(e.target.value)}
                    />
                  </label>
                  <label>
                    Giá phân loại (₫)
                    <input
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.preventDefault();
                      }}
                      inputMode="numeric"
                      value={price}
                      onChange={(e) => quote(e.target.value)}
                    />
                  </label>
                  {Number.isSafeInteger(Number(price)) &&
                    Number(price) >= current.price &&
                    Number(price) <= current.max && (
                      <small>
                        Hoa hồng ước tính theo phân loại ·{" "}
                        {estimate(
                          Number(price),
                          current.feedCommission,
                        )?.toLocaleString("vi-VN")}{" "}
                        ₫
                      </small>
                    )}
                </>
              )}
              <small>
                Hoàn thành nhiệm vụ và lưu thông tin vừa đối chiếu. Liên kết
                tiếp thị cần duyệt riêng.
              </small>
              {available ? (
                <label className="flex gap-2 items-center min-h-11">
                  <input
                    className="shrink-0"
                    type="checkbox"
                    checked={handoff}
                    onChange={(e) => {
                      select(e.target.checked);
                      tell("");
                    }}
                  />
                  Giao thêm cho Nội dung và Marketing
                </label>
              ) : (
                <small>
                  Nhân viên nội dung hoặc Marketing đang tạm dừng. Bạn vẫn có
                  thể lưu kho.
                </small>
              )}
              {handoff && (
                <>
                  <small>
                    {data.agents[3].name} soạn 4 bản nháp theo mẫu.{" "}
                    {data.agents[4].name} lập kế hoạch Facebook, TikTok và
                    YouTube Shorts trong 3 ngày. Chưa đăng, lên lịch hoặc chi
                    tiền.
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
              <button
                type="button"
                className="primary min-h-11"
                onClick={approve}
              >
                {handoff
                  ? "Duyệt, lưu kho và giao việc"
                  : "Duyệt và lưu vào kho"}
              </button>
            </>
          )}
        </>
      ) : (
        task.review === "Chờ duyệt" && (
          <small>
            Lưu thay đổi nhiệm vụ và kiểm tra quyền nhận việc trước khi duyệt
            kho.
          </small>
        )
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
