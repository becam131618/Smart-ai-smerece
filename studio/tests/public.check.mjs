import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { discover } from "../lib/discovery.ts";
import { listings, readBounded } from "../lib/public-listings.ts";
import { verify, verifySavedTiki } from "../scripts/verify.mjs";
const query = {
  market: "Shopee công khai",
  keyword: "tai nghe",
  ceiling: "500000",
};
const item = {
  "@type": "Product",
  url: "https://shopee.vn/tai-nghe-i.12.25?ref=abc",
  name: "Kiểm thử",
  image: ["https://down-vn.img.susercontent.com/test"],
  offers: {
    priceCurrency: "VND",
    price: "200000",
    seller: { name: "Nhà bán" },
  },
};
function html(p) {
  return (
    '<script type="application/ld+json">' + JSON.stringify(p) + "</script>"
  );
}
const fetchPage = (p) => async () => new Response(html(p));
test("Shopee không cần tài khoản, xác minh đúng mã và ảnh", async () => {
  const report = await discover(query, "", async (url, opts) => {
    assert.equal(url, "https://shopee.vn/search?keyword=tai%20nghe");
    assert.equal(opts.credentials, "omit");
    assert.equal(opts.redirect, "manual");
    assert.equal(opts.headers, undefined);
    return new Response(
      html({
        "@graph": [{ "@type": "ItemList", itemListElement: [{ item }] }],
      }),
    );
  });
  assert.equal(report.items[0].link, "https://shopee.vn/product/12/25");
  for (const change of [
    { url: "https://shopee.vn.bad/product/12/25" },
    { image: "https://evil.example.org/test" },
    { offers: { ...item.offers, url: "/product/12/99" } },
  ]) {
    await assert.rejects(
      discover(query, "", fetchPage({ ...item, ...change })),
      /invalidSource/,
    );
  }
});
test("Lazada kiểm tra mã phân loại và không thực thi mã trang", async () => {
  const lazada = { ...query, market: "Lazada" };
  const p = {
    itemId: "30",
    name: "Mẫu",
    itemUrl: "//www.lazada.vn/products/mau-i30-s21.html?src=x",
    image: "//vn-live.slatic.net/p/a.jpg",
    price: "310000",
    sold: 119,
  };
  const body =
    "<script>window.pageData = " +
    JSON.stringify({
      mods: {
        listItems: [
          p,
          { ...p, itemId: "99", itemUrl: "/products/khac-i22.html" },
        ],
      },
    }) +
    ";</script>";
  assert.throws(
    () => listings("<script>window.pageData = alert(1)</script>", "Lazada"),
    /noStructuredData/,
  );
  const report = await discover(lazada, "", async () => new Response(body));
  assert.deepEqual(
    report.items.map((i) => i.code),
    ["LZ-30-21"],
  );
  assert.equal(
    report.items[0].link,
    "https://www.lazada.vn/products/mau-i30-s21.html",
  );
});
test("Từ chối truy cập bị chặn, thiếu giá VND, hết hàng hoặc quá lớn", async () => {
  await assert.rejects(
    discover({ ...query, keyword: "" }, "", () => assert.fail()),
    /keywordRequired/,
  );
  for (const change of [
    { priceCurrency: "USD" },
    { availability: "https://schema.org/OutOfStock" },
  ]) {
    await assert.rejects(
      discover(
        query,
        "",
        fetchPage({ ...item, offers: { ...item.offers, ...change } }),
      ),
      /noStructuredData/,
    );
  }
  await assert.rejects(
    discover(query, "", async () => new Response("Đăng nhập")),
    /noStructuredData/,
  );
  for (const [status, err] of [
    [403, /denied/],
    [302, /redirected/],
    [429, /limited/],
  ])
    await assert.rejects(readBounded(new Response(null, { status })), err);
  await assert.rejects(
    readBounded(new Response("x".repeat(6000001))),
    /tooLarge/,
  );
});
test("Nghiệm thu cần khớp mã, giá và giải mã được ảnh", async () => {
  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const check = (detail, bytes = png) =>
    verify(query, async (url) =>
      url === item.image[0]
        ? new Response(bytes, { headers: { "content-type": "image/png" } })
        : new Response(html(url.includes("search?") ? item : detail)),
    );
  assert.ok((await check(item)).ok);
  assert.equal((await check({ ...item, url: "/product/12/33" })).ok, false);
  assert.equal(
    (await check({ ...item, offers: { ...item.offers, price: 1 } })).ok,
    false,
  );
  assert.equal((await check(item, "not an image")).ok, false);
});

test("Tiki thiếu spid chỉ đạt khi dữ liệu sản phẩm và nhà bán khớp", async () => {
  const url = "https://tiki.vn/tai-nghe-p123.html";
  const image = "https://vcdn.tikicdn.com/test.png";
  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "white" },
  }).png().toBuffer();
  const price = 200000;
  const data = { id: 123, price, current_seller: { product_id: "456", price } };
  const check = (product, link = url) => {
    const productData = { response: { data: product } };
    const state = { props: { initialState: { productv2: { productData } } } };
    return verify({ ...query, market: "Tiki" }, async (address) => {
      if (address === image)
        return new Response(png, { headers: { "content-type": "image/png" } });
      if (address.includes("/api/"))
        return Response.json({ data: [{
          id: 123, name: "Tai nghe", price, thumbnail_url: image,
          url_path: url + "?spid=456",
        }] });
      return new Response(
        html({ ...item, url: link }) +
        '<script id="__NEXT_DATA__" type="application/json">' +
        JSON.stringify(state) + "</script>",
      );
    });
  };
  assert.ok((await check(data)).ok);
  const soldOut = { ...data, inventory_status: "out_of_stock" };
  assert.equal((await check(soldOut)).error, "Trang sản phẩm báo hết hàng");
  assert.equal(
    (await check({ ...soldOut, id: 124 })).error,
    "Chưa đối chiếu được mã và giá",
  );
  const otherSeller = await check({
    ...soldOut, current_seller: { product_id: "457", price },
  });
  assert.equal(otherSeller.error, "Chưa đối chiếu được mã và giá");
  assert.equal(otherSeller.soldOut, false);
  assert.ok((await check(null, url + "?spid=456")).ok);
  for (const product of [
    null,
    { ...data, id: 124 },
    { ...data, price: 1 },
    { ...data, current_seller: { product_id: "457", price } },
    { ...data, current_seller: { product_id: "456", price: 1 } },
  ]) assert.equal((await check(product)).phase, "Trang chi tiết");
  assert.equal((await check(data, url + "?spid=457")).phase, "Trang chi tiết");
});

test("Lazada trả trang kiểm tra truy cập với HTTP 200", async () => {
  const result = await verify(
    { ...query, market: "Lazada" },
    async () => new Response('<script>var url="/_____tmd_____/punish?x"</script>'),
  );
  assert.equal(result.error, "Truy cập bị từ chối");
});

test("Affiliate đối chiếu shop, sản phẩm, giá và chỉ gửi mã ghép nối cho gateway", async () => {
  const input = { ...query, market: "Shopee" };
  const env = {
    APP_ORIGIN: "https://example.org",
    PAIR_TOKEN: "x".repeat(43),
    STUDIO_SHOPEE_OFFICE: "a",
  };
  const offer = {
    itemId: 32, shopId: 15, shopName: "Nhà bán", productName: "Tai nghe",
    imageUrl: item.image[0], priceMin: "125000.00",
  };
  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "white" },
  }).png().toBuffer();
  const check = (detail) => {
    let count = 0;
    return verify(input, async (url, init) => {
      if (url === offer.imageUrl) {
        assert.equal(count, 2);
        assert.equal(init.headers, undefined);
        return new Response(png, { headers: { "content-type": "image/png" } });
      }
      assert.equal(url, "http://127.0.0.1:4318/api/shopee/offers");
      assert.equal(init.redirect, "error");
      assert.equal(init.headers.Authorization, "Bearer " + env.PAIR_TOKEN);
      assert.deepEqual(JSON.parse(init.body), count++ === 0
        ? { keyword: "tai nghe" } : { shopId: "15", itemId: "32" });
      return Response.json({ nodes: count === 1 ? [offer] : detail });
    }, env);
  };
  assert.ok((await check([offer])).ok);
  for (const rows of [[], [offer, offer], [{ ...offer, shopId: 16 }],
    [{ ...offer, itemId: 33 }], [{ ...offer, priceMin: "1" }]]) {
    assert.equal((await check(rows)).error, "Chưa đối chiếu được mã và giá");
  }
  assert.match((await verify(input, assert.fail, {})).error, /ghép nối/);
});

test("Đối chiếu đề xuất Tiki đã lưu, không tìm lại hoặc tải URL lạ", async () => {
  const saved = {
    code: "TK-37", name: "Tai nghe", price: "200000",
    link: "https://tiki.vn/test-p37.html", image: "https://salt.tikicdn.com/test.png",
  };
  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "white" },
  }).png().toBuffer();
  const check = (data) => verifySavedTiki(saved, async (url) => {
    if (url === saved.image)
      return new Response(png, { headers: { "content-type": "image/png" } });
    assert.equal(url, saved.link);
    const productData = { response: { data } };
    const state = { props: { initialState: { productv2: { productData } } } };
    return new Response(html({ ...item, url: saved.link }) +
      '<script id="__NEXT_DATA__" type="application/json">' +
      JSON.stringify(state) + "</script>");
  });
  const product = { id: 37, price: 200000, inventory_status: "available" };
  assert.equal((await check(product)).available, true);
  assert.equal((await check(null)).available, false);
  assert.match((await check({ ...product, price: 1 })).error, /Giá đã thay đổi/);
  assert.equal((await check({ ...product, inventory_status: "out_of_stock" })).soldOut, true);
  for (const change of [{ code: "TK-38" }, { link: "https://example.org/test-p37.html" },
    { image: "https://example.org/test.png" }]) {
    let called = false;
    const result = await verifySavedTiki({ ...saved, ...change }, () => { called = true; });
    assert.equal(result.ok, false);
    assert.equal(called, false);
  }
});
