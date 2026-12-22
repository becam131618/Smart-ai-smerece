import type { Candidate, Offer } from "./discovery";
import type { Product } from "./model";
import { salesSignal, salesText } from "./marketEvidence";

export function estimate(price: number, rate?: number) {
  return rate == null ? undefined : Math.round((price * rate) / 100);
}

export function analyzeShopee(item: Candidate) {
  const { sales, rating, p, shopee } = item;
  if (!shopee) return;
  const rate = p.feedCommission;
  const weak = rating != null && rating < 4.5;
  const rising = !!sales?.qualified;
  const hasRate = rate != null && rate > 0;
  const ready = rising && hasRate && !weak && !!rating;
  const label = weak
    ? "Kiểm tra đánh giá"
    : ready
      ? "Ưu tiên đối chiếu"
      : rising
        ? "Có tín hiệu tăng"
        : "Cần kiểm chứng sức mua";
  const reasons = [
    sales?.fresh
      ? sales.reason + " · " + salesText(sales)
      : "Chưa đủ hai tuần mới để kết luận tăng trưởng.",
    rating == null
      ? "Chưa rõ điểm đánh giá sản phẩm."
      : weak
        ? "Điểm sản phẩm dưới 4,5/5. Xem phản hồi của người mua."
        : "Điểm sản phẩm từ 4,5/5. Kiểm tra thêm số đánh giá.",
    !hasRate
      ? "Chưa có mức hoa hồng dương."
      : !shopee.offerLink
        ? "Cần lấy liên kết tiếp thị trong tài khoản của bạn."
        : "Cần kiểm tra tài khoản nhận hoa hồng và đích của liên kết.",
  ];
  return { label, reasons, priority: weak ? 0 : ready ? 3 : rising ? 2 : 1 };
}

export function prioritizeShopee(items: Candidate[]) {
  return items
    .map((item) => ({ item, assessment: analyzeShopee(item) }))
    .filter((row) => row.assessment)
    .sort(
      (a, b) =>
        b.assessment!.priority - a.assessment!.priority ||
        (b.item.sales?.qualified ? b.item.sales.delta : 0) -
          (a.item.sales?.qualified ? a.item.sales.delta : 0) ||
        (b.item.rating ?? 0) - (a.item.rating ?? 0) ||
        (b.item.p.feedCommission ?? -1) - (a.item.p.feedCommission ?? -1) ||
        (b.item.sold ?? -1) - (a.item.sold ?? -1),
    )
    .map(({ item }) => item);
}

export function evidence(item: Offer, checked: number): Product["shopeeInfo"] {
  if (!item.shopee) return;
  return {
    source:
      item.source === "Trang Shopee · Nội dung đã dán"
        ? "Nội dung đã dán"
        : item.source?.startsWith("Trang Shopee · Tìm công khai")
          ? "Trang công khai"
          : item.source?.startsWith("Trang Shopee")
            ? "Trang đã lưu"
            : item.source?.startsWith("Tệp Shopee đã lưu")
              ? "Mốc đã lưu"
              : item.sourceId === "Shopee Affiliate"
                ? "API Shopee"
                : item.sourceId?.startsWith("https://")
                  ? "URL Shopee"
                  : "Tệp Shopee",
    rating: item.rating,
    sold: item.sold,
    checked,
    ends: item.shopee.ends,
  };
}

export function shopeeBrief(p: Product, at: number) {
  const info = p.shopeeInfo;
  if (!info) return;
  const signal = salesSignal(p.weeklySales, at);
  return [
    info.source +
      " · Lưu ngày " +
      new Date(info.checked).toLocaleDateString("vi-VN"),
    info.rating != null
      ? "Điểm sản phẩm " + info.rating.toLocaleString("vi-VN") + "/5"
      : undefined,
    info.sold != null
      ? "Đã bán theo nguồn " + info.sold.toLocaleString("vi-VN")
      : undefined,
    signal?.fresh
      ? "Số bán theo tuần " +
        salesText(signal) +
        " · " +
        signal.reason +
        " đến " +
        signal.end
      : "Chưa đủ số bán hai tuần mới để kết luận tăng trưởng.",
    info.ends
      ? info.ends <= at
        ? "Ưu đãi đã hết hạn. Kiểm tra lại trước khi dùng liên kết."
        : "Ưu đãi đến " + new Date(info.ends).toLocaleString("vi-VN")
      : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
}
