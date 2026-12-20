import { checkSaved, summarizeSource, type Check } from "./sourceCheck";
import type { Feed, Market } from "./marketFeeds";
import type { Product } from "./model";
import { rateOf } from "./catalog";
import { salesSignal, vietnamDay } from "./marketEvidence";
import { updateIssue } from "./sourceFreshness";

export type Results = Partial<Record<Market, Check | { error: string }>>;

export async function checkSources(
  feeds: Feed[],
  signal: AbortSignal,
): Promise<Results> {
  const rows = await Promise.all(
    feeds.map(async (feed) => {
      try {
        return [feed.market, await checkSaved(feed, signal)] as const;
      } catch (e) {
        const error = signal.aborted
          ? "Hết thời gian chờ. Kiểm tra mạng rồi thử lại."
          : e instanceof TypeError
            ? "Kiểm tra mạng và quyền đọc URL từ trình duyệt (CORS)."
            : e instanceof SyntaxError
              ? "Kiểm tra định dạng JSON."
              : e instanceof Error
                ? e.message
                : "Kiểm tra lại nguồn.";
        return [feed.market, { error }] as const;
      }
    }),
  );
  return Object.fromEntries(rows);
}

export function sourceOverview(
  feed: Feed | undefined,
  result: Results[Market],
  stock: Product[],
  now: number,
) {
  if (!feed)
    return {
      label: "Chưa có danh mục",
      guide:
        "Mở trang chính thức để lấy danh mục được cấp quyền, sau đó thêm tệp hoặc URL bên dưới.",
    };
  const kind = "url" in feed ? "URL" : "Tệp";
  if (!result)
    return {
      label: kind + " đã lưu",
      guide: "Kiểm tra nguồn để xem sản phẩm còn hiệu lực, hoa hồng và số bán.",
    };
  if ("error" in result)
    return {
      label: "Lỗi đọc " + kind,
      guide:
        result.error +
        " Nguồn đã lưu vẫn được giữ. Thử kiểm tra lại hoặc thay danh mục.",
      failed: true,
    };
  const { active, outside } = summarizeSource(result, stock, now);
  const rates = outside.filter((o) => (rateOf(o.p) ?? 0) > 0).length;
  const weekly = outside.filter(
    (o) => salesSignal(o.p.weeklySales, now)?.fresh,
  ).length;
  const counters = outside.filter(
    (o) =>
      "url" in feed &&
      o.sold != null &&
      (o.shopee || (o.p.sourceUpdatedAt && !updateIssue(o.p, result.at, now))),
  ).length;
  const stale = outside.filter((o) => updateIssue(o.p, result.at, now)).length;
  const oldFile = "items" in feed && vietnamDay(feed.at) !== vietnamDay(now);
  const notes: string[] = [];
  if (!active.length)
    notes.push("Không còn sản phẩm hiệu lực. Hãy cập nhật danh mục.");
  else if (!outside.length)
    notes.push("Tất cả sản phẩm còn hiệu lực đã có trong kho. Thử nguồn khác.");
  else {
    if (oldFile)
      notes.push("Tệp từ ngày trước. Nhập tệp mới để theo dõi hôm nay.");
    if (stale)
      notes.push(
        stale + " mục cần kiểm tra lại giờ cập nhật, giá và hoa hồng.",
      );
    if (!rates)
      notes.push(
        "Chưa thấy hoa hồng dương. Kiểm tra cột tỷ lệ và điều kiện tại sàn.",
      );
    if (!weekly)
      notes.push(
        counters
          ? "Dùng Tìm hàng mỗi ngày để tích lũy mốc bán từ URL."
          : "Bổ sung số bán hai tuần và ngày kết thúc để lọc tăng trưởng.",
      );
    else notes.push("Chọn Tìm hàng tăng lượt bán để lọc theo tuần.");
  }
  return {
    label: !active.length
      ? "Hết hiệu lực"
      : oldFile
        ? "Tệp cũ"
        : stale
          ? "Cần kiểm tra"
          : kind + " đọc được",
    guide: notes.join(" "),
    active: active.length,
    outside: outside.length,
    rates,
    weekly,
    at: result.at,
  };
}
