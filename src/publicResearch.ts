import { salesSignal, salesText } from "./marketEvidence";
import type { Offer } from "./discovery";
import type { Data, Task } from "./model";
import { identify } from "./scout";

// A five-star scale is the default for schema.org AggregateRating.
export function publicRating(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const r = input as Record<string, unknown>;
  const decimal = (n: unknown) =>
    (typeof n === "number" || typeof n === "string") &&
    /^\d+(?:\.\d+)?$/.test(String(n))
      ? Number(n)
      : NaN;
  const rating = decimal(r.ratingValue),
    reviews = decimal(r.ratingCount ?? r.reviewCount);
  if (
    (r.bestRating != null && decimal(r.bestRating) !== 5) ||
    (r.worstRating != null && decimal(r.worstRating) !== 1) ||
    !(rating >= 1 && rating <= 5) ||
    !Number.isSafeInteger(reviews) ||
    reviews < 1
  )
    return;
  return { rating, reviews };
}

export function researchNote(
  { p, rating, reviews, sold, source, salesSource, change }: Offer,
  at = Date.now(),
) {
  const sales = salesSignal(p.weeklySales, at);
  const rated = rating != null && !!reviews;
  const concern = rated && rating < 4.5;
  const supported = rated && reviews >= 20;
  const level = concern
    ? 0
    : sales?.qualified
      ? 4
      : supported
        ? 3
        : sold || rated || sales?.fresh
          ? 2
          : 1;
  const label = [
    "Kiểm tra phản hồi xấu",
    "Thiếu dữ liệu sức mua",
    "Cần kiểm chứng thêm",
    "Ưu tiên xem phản hồi",
    "Lượt bán tăng",
  ][level];
  const lines = [
    label + " · " + (source || identify(p.url).market),
    p.name + " · " + p.price.toLocaleString("vi-VN") + " ₫",
    rated
      ? rating +
        "/5 từ " +
        reviews.toLocaleString("vi-VN") +
        " đánh giá. " +
        (concern
          ? "Điểm dưới 4,5. Xem lý do người mua chấm thấp."
          : supported
            ? "Đạt mốc 4,5/5 và ít nhất 20 đánh giá."
            : "Chưa đủ 20 đánh giá.")
      : "Thiếu điểm kèm số đánh giá.",
    sold == null
      ? "Chưa rõ số đã bán."
      : "Trang ghi đã bán " +
        sold.toLocaleString("vi-VN") +
        ". Chưa rõ khoảng thời gian.",
    sales?.fresh
      ? [
          salesSource,
          sales.reason,
          salesText(sales),
          "Hai tuần đến " + sales.end,
        ]
          .filter(Boolean)
          .join(" · ")
      : "Chưa đủ số bán hai tuần để kết luận xu hướng.",
    ...(change ? [change] : []),
    "Chưa xác minh hoa hồng.",
    "Đối chiếu phân loại, giá sau phí, uy tín shop và điều kiện tiếp thị trước khi duyệt.",
  ];
  return { label, level, result: lines.join("\n") };
}
export function rankPublic<T extends Offer>(rows: T[]) {
  return rows
    .map((item) => ({ item, level: researchNote(item).level }))
    .sort(
      (a, b) =>
        b.level - a.level ||
        (b.item.reviews ?? 0) - (a.item.reviews ?? 0) ||
        (b.item.sold ?? 0) - (a.item.sold ?? 0),
    )
    .map((r) => r.item);
}
export function openResearch(data: Data, item: Offer) {
  const key = identify(item.p.url).key;
  return data.tasks.find(
    (t) =>
      t.publicListing &&
      identify(t.publicListing.url).key === key &&
      t.stage !== "Hoàn thành",
  );
}
export function assignResearch(data: Data, item: Offer, now: number) {
  const { p } = item;
  if (
    !data.agents[1].active ||
    !p.photo ||
    p.origin !== "Danh mục" ||
    !p.url ||
    openResearch(data, item)
  )
    return;
  const { market, code } = identify(p.url);
  if (!code || !["Shopee", "Lazada"].includes(market)) return;
  const time = new Date(now).toLocaleString("vi-VN");
  const task: Task = {
    id: "public:" + crypto.randomUUID(),
    agent: 1,
    title: "Nghiên cứu " + market + " · " + p.name + " · " + code,
    stage: "Đang làm",
    time,
    review: "Chờ duyệt",
    result: researchNote(item, now).result,
    publicListing: {
      code,
      name: p.name,
      category: p.category,
      price: p.price,
      url: p.url,
      photo: p.photo,
    },
  };
  return {
    tasks: [task, ...data.tasks],
    agents: data.agents.map((agent, i) =>
      i !== 1
        ? agent
        : {
            ...agent,
            history: [
              time + " · Đã lập báo cáo · " + task.title,
              ...agent.history,
            ],
          },
    ),
  };
}
