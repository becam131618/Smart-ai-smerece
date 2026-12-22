import { current } from "./content";
import { draftMarket, sourceFacts } from "./draftCheck";
import { identify } from "./marketIdentity";
import { purchase, type Data, type Product } from "./model";
import type { PublicBatch } from "./publicMarket";
import { applyScheduleChecks } from "./scheduleCheck";
import { listingAddress } from "./shopeePage";
import { matches } from "./teamWork";

function modelId(raw: string) {
  const params = new URL(raw).searchParams;
  const ids = [...params.getAll("modelid"), ...params.getAll("model_id")];
  if (ids.some((id) => !/^\d+$/.test(id)) || new Set(ids).size > 1)
    throw Error("Mã phân loại Shopee không hợp lệ.");
  return ids[0];
}

export function replacement(p: Product, raw: string) {
  const market = draftMarket(p);
  if (!market) throw Error("Chỉ hỗ trợ Shopee và Lazada.");
  const old = listingAddress(market, p.url);
  const next = listingAddress(market, raw);
  if (!old || old.short || !next || next.short)
    throw Error("Dán liên kết HTTPS đầy đủ của sản phẩm trên " + market + ".");
  const id = identify(old.url).code;
  // Reject slugs with an earlier ID that could mask a different listing suffix.
  const suffix =
    market === "Shopee"
      ? /(?:-i\.|\/product\/)(\d+)[./](\d+)\/?$/i
      : /-i(\d+)(?:-s(\d+))?\.html$/i;
  for (const url of [old.url, next.url]) {
    const parts = suffix.exec(new URL(url).pathname);
    const code =
      parts &&
      (market === "Shopee" ? "SH-" : "LZ-") +
        parts.slice(1).filter(Boolean).join("-");
    if (!id || code !== id || identify(url).code !== id)
      throw Error(
        "Khác mã sản phẩm, cửa hàng hoặc phân loại. Giữ nguyên liên kết cũ.",
      );
  }
  if (/^(SH-\d+-\d+|LZ-\d+(-\d+)?)$/.test(p.code) && p.code !== id)
    throw Error("Mã kho và mã nguồn không khớp. Kiểm tra lại trong kho.");
  const url = new URL(next.url);
  if (market === "Shopee") {
    const oldModel = modelId(p.url);
    if (modelId(raw) !== oldModel)
      throw Error("Mã phân loại Shopee phải giữ nguyên.");
    if (oldModel) url.searchParams.set("modelid", oldModel);
  }
  if (url.href === p.url)
    throw Error("Đường dẫn chưa thay đổi. Hãy dùng nút thử lại.");
  if (p.affiliate && url.href === new URL(p.affiliate.url).href)
    throw Error("Liên kết nguồn phải khác liên kết tiếp thị.");
  return { market, id, url: url.href } as const;
}

export function inspectReplacement(
  p: Product,
  raw: string,
  batch: PublicBatch,
  at: number,
  archive: boolean,
) {
  const { id, url } = replacement(p, raw);
  const check = sourceFacts({ ...p, url }, batch, at, archive);
  const item = batch.rows.find(
    (row) => row.p.code === id && identify(row.p.url).code === id,
  )?.p;
  if (!item || check.stock === "out")
    throw Error(
      "Chưa xác minh được sản phẩm đang bán. Giữ nguyên liên kết cũ.",
    );
  return { p, item, check };
}
export function repairSource(
  data: Data,
  preview: ReturnType<typeof inspectReplacement>,
  now: number,
) {
  const { p, check } = preview;
  if (
    !data.products.includes(p) ||
    !data.scheduleFailures.some(
      (f) => f.code === p.code && f.url === p.url && f.at <= check.checked,
    ) ||
    !data.posts.some(
      (x) => x.source.code === p.code && x.completed === undefined,
    )
  )
    throw Error("Nguồn hoặc lịch đã thay đổi. Vui lòng kiểm tra lại.");
  if (check.checked > now || now - check.checked > 300000)
    throw Error("Đã quá 5 phút. Kiểm tra lại đường dẫn mới.");
  const { url } = replacement(p, check.url);
  const next = { ...p, url };
  if (!!purchase(p, now).affiliate !== !!purchase(next, now).affiliate)
    throw Error(
      "Liên kết mới làm thay đổi trạng thái tiếp thị. Kiểm tra riêng liên kết tiếp thị trong kho.",
    );
  const products = data.products.map((x) => (x === p ? next : x));
  const patch = applyScheduleChecks({ ...data, products }, [check], now);
  const { link, affiliate } = purchase(next, now);
  const drafts = data.drafts.map((d) =>
    d.code === p.code && current(d, p) && d.link !== link
      ? { ...d, link, affiliate: !!affiliate, approved: false, updated: now }
      : d,
  );
  const posts = patch.posts.map((x) =>
    x.source.code === p.code &&
    x.completed === undefined &&
    x.approved &&
    x.source.link !== link
      ? { ...x, approved: false }
      : x,
  );
  const teams = data.teams.map((t) =>
    t.product.code === p.code && matches(t, p)
      ? { ...t, product: { ...t.product, url } }
      : t,
  );
  return { ...patch, products, drafts, posts, teams };
}
