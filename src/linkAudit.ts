import { identify, markets } from "./marketIdentity";
import type { Product } from "./model";

type Verdict = "blocked" | "manual" | "matched" | "missing";

function platform(label: string) {
  const key = label.toLowerCase().replaceAll(/\s+/g, "");
  return markets.find(
    (m) =>
      m.name.toLowerCase().replaceAll(" ", "") === key ||
      (key === "tiktok" && m.prefix === "TT"),
  )?.name;
}

function variant(url: string, market: string) {
  const params = new URL(url).searchParams;
  const keys: Record<string, string[]> = {
    Tiki: ["spid"],
    Shopee: ["modelid", "model_id"],
    "TikTok Shop": ["sku_id"],
  };
  return [
    ...new Set(
      (keys[market] ?? []).flatMap((key) => params.getAll(key)).filter(Boolean),
    ),
  ];
}

// Local comparison only. A matching listing cannot establish attribution or commission rights.
export function auditLink(p: Product, at = Date.now()) {
  const source = p.url ? identify(p.url) : undefined;
  const target = p.affiliate ? identify(p.affiliate.url) : undefined;
  const expected =
    source?.code ||
    (/^(?:SH-\d+-\d+|LZ-\d+(?:-\d+)?|TT-\d+|TK-\d+)$/.test(p.code)
      ? p.code
      : "");
  const actual = target?.code ?? "";
  const expired = !!p.shopeeInfo?.ends && p.shopeeInfo.ends <= at;
  const verdict = (status: Verdict, message: string) => ({
    status,
    message,
    expected,
    actual,
    expired,
  });
  if (expired)
    return verdict(
      "blocked",
      "Ưu đãi Shopee đã hết hạn. Cập nhật nguồn trước khi dùng.",
    );
  if (!p.affiliate || !target)
    return verdict("missing", "Chưa gắn liên kết tiếp thị");
  const originMarket =
    platform(source?.market ?? "") ??
    markets.find((m) => expected.startsWith(m.prefix + "-"))?.name;
  const destination =
    platform(target.market) ??
    (target.market === "shope.ee" ? "Shopee" : undefined);
  const declared = platform(p.affiliate.network);
  if (new Set([originMarket, destination, declared].filter(Boolean)).size > 1)
    return verdict(
      "blocked",
      "Sàn của liên kết, nền tảng và nguồn hàng không khớp.",
    );
  if (p.url && new URL(p.url).href === new URL(p.affiliate.url).href)
    return verdict(
      "blocked",
      "Liên kết trùng đường dẫn gốc. Hãy lấy link tiếp thị riêng.",
    );
  if (!actual || !expected)
    return verdict(
      "manual",
      "Chưa đủ mã để đối chiếu. Mở liên kết và kiểm tra sản phẩm, nhà bán, phân loại.",
    );
  if (actual !== expected) {
    if (
      actual.startsWith("LZ-") &&
      actual.split("-")[1] === expected.split("-")[1] &&
      [actual, expected].some((c) => c.split("-").length === 2)
    )
      return verdict(
        "manual",
        "Trùng mã hàng Lazada nhưng thiếu mã phân loại. Kiểm tra thủ công.",
      );
    return verdict("blocked", "Mã trên liên kết khác sản phẩm trong kho.");
  }
  if (!source?.code)
    return verdict(
      "manual",
      "Khớp mã kho nhưng thiếu đường dẫn nguồn đầy đủ để đối chiếu.",
    );
  const before = variant(p.url, source.market),
    after = variant(p.affiliate.url, source.market);
  if (
    before.length > 1 ||
    after.length > 1 ||
    (before.length && after.length && before[0] !== after[0])
  )
    return verdict(
      "blocked",
      "Mã phân loại trên liên kết không khớp hoặc bị lặp với giá trị khác.",
    );
  if (before.length !== after.length)
    return verdict(
      "manual",
      "Thiếu mã phân loại ở một đường dẫn. Kiểm tra thủ công.",
    );
  return verdict("matched", "Khớp mã sản phẩm trên hai đường dẫn.");
}
