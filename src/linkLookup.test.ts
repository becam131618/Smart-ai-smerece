import { afterEach, expect, it, vi } from "vitest";
import { lookupLink, lookupIssue } from "./linkLookup";

const feed = {
  market: "Shopee" as const,
  url: "https://example.org/catalog.json",
  at: 1,
  count: 2,
};
const offer = {
  productName: "Tai nghe thử",
  itemId: 34,
  shopId: 12,
  shopName: "Shop thử",
  productLink: "https://shopee.vn/product/12/34",
  offerLink: "https://vn.shp.ee/Ab12",
  imageUrl: "https://down-vn.img.susercontent.com/file/test",
  priceMin: "120000",
  commissionRate: "0.125",
};
const second = {
  ...offer,
  shopId: 13,
  productLink: "https://shopee.vn/product/13/34",
  offerLink: "https://vn.shp.ee/Cd12",
};
function setup(other = second) {
  const fetcher = vi.fn(async (url: string) =>
    url === feed.url
      ? new Response(
          JSON.stringify({
            data: { productOfferV2: { nodes: [offer, other] } },
          }),
        )
      : Response.error(),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
const lookup = (link: string) =>
  lookupLink(feed, link, new AbortController().signal);
afterEach(() => {
  vi.unstubAllGlobals();
});

it("chỉ tải danh mục và giữ một sản phẩm đúng shop", async () => {
  const fetcher = setup();
  const result = await lookup(offer.offerLink + "?ref=private");
  expect(fetcher.mock.calls.map((call) => call[0])).toEqual([feed.url]);
  expect(result.scan.items).toHaveLength(1);
  expect(result.row.p.url).toBe(offer.productLink);
  expect(lookupIssue(result, result.at + 300000)).toMatch(/quá thời gian/);
  result.row.p.sourceUpdatedAt = new Date(result.at - 90000000).toISOString();
  expect(lookupIssue(result, result.at)).toMatch(/24 giờ/);
});
it("đối chiếu cả shop và sản phẩm", async () => {
  setup();
  expect((await lookup(second.productLink)).row.p.url).toBe(second.productLink);
  await expect(lookup("https://shopee.vn/product/14/34")).rejects.toThrow(
    /mã cửa hàng/,
  );
});
it("không chọn bừa khi trùng link ngắn", async () => {
  setup({ ...second, offerLink: offer.offerLink });
  await expect(lookup(offer.offerLink)).rejects.toThrow(/Nhiều sản phẩm/);
});
it("bỏ qua địa chỉ ngoài sàn", async () => {
  const fetcher = setup();
  await expect(lookup("https://example.org/product/12/34")).rejects.toThrow();
  expect(fetcher).not.toHaveBeenCalled();
});
