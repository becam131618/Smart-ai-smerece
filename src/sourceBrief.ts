import { proposalFor, reportText } from "./proposal";
import type { Proposal } from "./model";
import { rateOf } from "./catalog";
import type { Feed, Market } from "./marketFeeds";
import { salesSignal, vietnamDay } from "./marketEvidence";
import type { Data, Task } from "./model";
import { summarizeSource } from "./sourceCheck";
import { updateIssue } from "./sourceFreshness";
import type { Results } from "./sourceOverview";
import type { Watch } from "./watch";

// Keep URL checks in this tab only. Replacing a feed invalidates its result.
type Reading = { feed: Feed; at: number; result: NonNullable<Results[Market]> };
const session = new Map<Market, Reading>();
export function rememberChecks(feeds: Feed[], results: Results, at: number) {
  for (const f of feeds) {
    const result = results[f.market];
    if (result && "url" in f) session.set(f.market, { feed: f, result, at });
    else session.delete(f.market);
  }
}
export function forgetCheck(market: Market) {
  session.delete(market);
}
function recentCheck(feed: Feed, now: number) {
  const last = session.get(feed.market);
  if (
    last &&
    last.feed.at === feed.at &&
    "url" in last.feed &&
    "url" in feed &&
    last.feed.url === feed.url &&
    last.at <= now &&
    vietnamDay(last.at) === vietnamDay(now)
  )
    return last;
}

function reading(feed: Feed, watch: Watch | undefined, now: number) {
  if ("items" in feed) return { feed, items: feed.items, at: feed.at };
  const last = recentCheck(feed, now);
  if (watch?.config.mode === "feeds") {
    const entry = watch.sources?.[feed.market];
    const single =
      !watch.sources &&
      watch.feedKey === JSON.stringify([[feed.market, feed.url]]);
    const at = watch.failedAt ?? watch.at;
    if (
      (single || entry?.url === feed.url) &&
      at >= feed.at &&
      at >= (last?.at ?? 0)
    ) {
      if (watch.failedAt || entry?.failed)
        return {
          error:
            "Lần quét hằng ngày không đọc được nguồn. Kiểm tra URL và quyền truy cập.",
        };
      const snapshot = single ? watch : entry?.snapshot;
      if (snapshot && snapshot.at === watch.at)
        return { feed, at: snapshot.at, items: snapshot.offers };
    }
  }
  return last?.result;
}
export function sourceBrief(
  feeds: Feed[],
  watch: Watch | undefined,
  stock: Data["products"],
  now: number,
) {
  return feeds
    .map((feed) => {
      const market = feed.market;
      const read = reading(feed, watch, now);
      function action(
        priority: number,
        title: string,
        detail: string,
        proposal?: Proposal,
      ) {
        return { market, priority, title, detail, proposal };
      }
      if (!read)
        return action(
          3,
          "Kiểm tra danh mục",
          "Chưa có kết quả kiểm tra URL hôm nay trong phiên này. Mở nguồn để kiểm tra hoặc bật theo dõi.",
        );
      if ("error" in read) return action(0, "Khắc phục lỗi nguồn", read.error);
      if (read.at > now || vietnamDay(read.at) !== vietnamDay(now))
        return action(
          1,
          "Cập nhật danh mục",
          "items" in feed
            ? "Nhập tệp mới cho hôm nay."
            : "Quét lại URL để cập nhật dữ liệu hôm nay.",
        );
      const { active, outside } = summarizeSource(read, stock, now);
      if (!active.length)
        return action(1, "Thay danh mục", "Không còn sản phẩm hiệu lực.");
      if (!outside.length)
        return action(6, "Đã có trong kho", "Chưa có sản phẩm mới cần duyệt.");
      const current = outside.filter((o) => !updateIssue(o.p, read.at, now));
      const rising = current
        .filter(
          (o) =>
            (rateOf(o.p) ?? 0) > 0 &&
            salesSignal(o.p.weeklySales, now)?.qualified,
        )
        .sort((a, b) => b.p.weeklySales!.current - a.p.weeklySales!.current);
      const top = rising[0]?.p;
      if (top?.weeklySales) {
        const proposal = proposalFor(rising[0], read.at);
        if (!proposal)
          return action(
            1,
            "Kiểm tra sản phẩm",
            "Thiếu ảnh gốc hoặc dữ liệu sản phẩm không hợp lệ.",
          );
        return action(
          2,
          "Đánh giá " + top.code + " · " + top.name,
          rising.length +
            " sản phẩm ngoài kho tăng lượt bán và có hoa hồng. " +
            top.weeklySales.previous +
            " → " +
            top.weeklySales.current +
            " lượt/tuần · " +
            rateOf(top) +
            "% theo nguồn. Đối chiếu giá và điều kiện trước khi duyệt.",
          proposal,
        );
      }
      if (current.length < outside.length)
        return action(
          1,
          "Đối chiếu giá và hoa hồng",
          outside.length -
            current.length +
            " mục có thời điểm cập nhật cũ hoặc không hợp lệ.",
        );
      if (!current.some((o) => (rateOf(o.p) ?? 0) > 0))
        return action(
          4,
          "Kiểm tra hoa hồng",
          "Chưa thấy tỷ lệ dương ở sản phẩm ngoài kho.",
        );
      if (!current.some((o) => salesSignal(o.p.weeklySales, now)?.fresh))
        return action(
          4,
          "Bổ sung số bán",
          "Cần hai tuần gần đây để xét tăng trưởng. Kiểm tra các cột tuần hoặc tích lũy mốc từ URL.",
        );
      return action(
        6,
        "Đã kiểm tra",
        "Chưa có sản phẩm mới vừa tăng lượt bán vừa có hoa hồng.",
      );
    })
    .sort((a, b) => a.priority - b.priority);
}
type Row = ReturnType<typeof sourceBrief>[number];
export const taskTitle = (row: Row) => row.market + " · " + row.title;
export function sourceAssignment(data: Data, row: Row, now: number) {
  const title = taskTitle(row);
  if (
    !data.agents[0].active ||
    !data.agents[1].active ||
    row.priority >= 6 ||
    data.tasks.some((t) => t.title === title && t.stage !== "Hoàn thành")
  )
    return;
  const time = new Date(now).toLocaleString("vi-VN");
  const task: Task = {
    id: "source:" + row.market + ":" + crypto.randomUUID(),
    title,
    time,
    agent: 1,
    proposal: row.proposal,
    stage: row.proposal ? "Đang làm" : "Chờ xử lý",
    review: row.proposal ? "Chờ duyệt" : undefined,
    result: row.proposal ? reportText(row.proposal, now) : "",
  };
  return {
    tasks: [task, ...data.tasks],
    agents: data.agents.map((a, i) =>
      i > 1
        ? a
        : {
            ...a,
            history: [
              time +
                " · " +
                (i === 0
                  ? "Điều phối"
                  : row.proposal
                    ? "Đã phân tích, chờ duyệt"
                    : "Nhận việc") +
                " · " +
                title,
              ...a.history,
            ],
          },
    ),
  };
}
