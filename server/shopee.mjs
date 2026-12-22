import { createHash } from "node:crypto";
import { z } from "zod";

const endpoint = "https://open-api.affiliate.shopee.vn/graphql";
const listingId = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine((v) => v.length < 19 || v <= "9223372036854775807");
const listing = z.object({ shopId: listingId, itemId: listingId }).strict();
export const searchRequest = z
  .object({
    keyword: z
      .string()
      .trim()
      .max(140)
      .refine((value) => !/[\p{Cc}@]|https?:/iu.test(value)),
  })
  .strict()
  .or(listing.transform((ids) => ({ keyword: ids })));

export function signedRequest(keyword, appId, secret, now, check = false) {
  const timestamp = Math.floor(now / 1000);
  const ids = typeof keyword === "object" ? listing.parse(keyword) : undefined;
  const search = ids
    ? ", shopId: " + ids.shopId + ", itemId: " + ids.itemId
    : keyword
      ? ", keyword: " + JSON.stringify(keyword)
      : "";
  const query = `query { productOfferV2(page: 1, limit: ${check || typeof keyword === "object" ? 1 : 50}, sortType: 2${search}) {
    nodes { shopId itemId shopName productName priceMin priceMax sales ratingStar commissionRate productLink offerLink imageUrl periodStartTime periodEndTime }
  } }`;
  const body = JSON.stringify({ query });
  const signature = createHash("sha256")
    .update(appId + timestamp + body + secret, "utf8")
    .digest("hex");
  return {
    method: "POST",
    redirect: "error",
    headers: {
      "content-type": "application/json",
      authorization: `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`,
    },
    body,
  };
}

// Only the fields requested by this read-only operation can reach the browser.
const scalar = z.union([z.string().max(4096), z.number()]).nullish();
const fields = z.object({
  shopId: scalar,
  itemId: scalar,
  shopName: scalar,
  productName: scalar,
  priceMin: scalar,
  priceMax: scalar,
  sales: scalar,
  ratingStar: scalar,
  commissionRate: scalar,
  productLink: scalar,
  offerLink: scalar,
  imageUrl: scalar,
  periodStartTime: scalar,
  periodEndTime: scalar,
});
export async function shopeeOffers(
  keyword,
  env = process.env,
  send = fetch,
  check = false,
) {
  const id = env.SHOPEE_APP_ID?.trim();
  const secret = env.SHOPEE_APP_SECRET?.trim();
  if (!id || !secret || !/^\d+$/.test(id)) return { error: "not_configured" };
  try {
    const response = await send(endpoint, {
      ...signedRequest(check ? "" : keyword, id, secret, Date.now(), check),
      signal: AbortSignal.timeout(9000),
    });
    if (response.status === 429) return { error: "limited" };
    if (!response.ok)
      return {
        error: [401, 403].includes(response.status) ? "denied" : "unavailable",
      };
    const json = await response.json();
    if (json.errors?.length) {
      const code = Number(
        json.errors[0]?.extensions?.code ?? json.errors[0]?.code,
      );
      return {
        error:
          code === 10035 ? "denied" : code === 10020 ? "signature" : "rejected",
      };
    }
    const nodes = z
      .array(fields)
      .max(check || typeof keyword === "object" ? 1 : 50)
      .parse(json.data.productOfferV2.nodes);
    if (
      !check &&
      typeof keyword === "object" &&
      nodes.some(
        (n) =>
          String(n.shopId) !== keyword.shopId ||
          String(n.itemId) !== keyword.itemId,
      )
    )
      return { error: "mismatch" };
    return { nodes };
  } catch {
    return { error: "unavailable" };
  }
}
