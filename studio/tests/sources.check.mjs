import test from "node:test";
import assert from "node:assert/strict";
import { rank, discover, request, manualSource } from "../lib/discovery.ts";
import { generate, templates } from "../lib/drafting.ts";
const query = { market: "Tiki", keyword: "tai nghe", ceiling: "500000" };
const row = (id, sold, price) => ({
  id,
  name: "Kiểm thử",
  price,
  url_path: "/kiem-thu-p" + id + ".html?tracking=1&spid=21",
  quantity_sold: { value: sold },
  thumbnail_url: "https://salt.tikicdn.com/test.jpg",
});
test("Tiki lọc ngân sách, trùng mã, liên kết sai và xếp hạng", () => {
  const list = rank(
    [
      row(1, 12, 200000),
      row(2, 14, 500000),
      row(1, 12, 200000),
      row(3, 90, 500001),
      { ...row(4, 100, 100), url_path: "https://example.org/x-p4.html" },
      { ...row(5, 99, 10), thumbnail_url: "https://tikicdn.com.example.org/x" },
    ],
    query,
  );
  assert.deepEqual(
    list.map((r) => r.code),
    ["TK-2-21", "TK-1-21"],
  );
  assert.equal(list[0].link, "https://tiki.vn/kiem-thu-p2.html?spid=21");
  assert.throws(
    () => rank([{ ...row(1, 1, 1), id: 2 }], query),
    /invalidSource/,
  );
});
test("Không gửi từ khóa sang nguồn khác hoặc văn phòng chưa ghép nối", async () => {
  const env = {
    STUDIO_SHOPEE_OFFICE: "a",
    PAIR_TOKEN: "x".repeat(43),
    APP_ORIGIN: "https://example.org",
  };
  const input = { ...query, market: "Shopee" };
  await assert.rejects(
    discover(input, "b", () => assert.fail(), env),
    /unpaired/,
  );
  const result = await discover(
    input,
    "a",
    async (url, init) => {
      assert.equal(url, "http://127.0.0.1:4318/api/shopee/offers");
      assert.deepEqual(JSON.parse(init.body), { keyword: "tai nghe" });
      return Response.json({
        nodes: [
          {
            itemId: 32,
            shopId: 15,
            shopName: "Nhà bán",
            productName: "Mẫu thử",
            imageUrl: "https://down-vn.img.susercontent.com/test",
            priceMin: "125000.00",
            sales: 24,
            ratingStar: "4.7",
            offerLink: "https://example.org/private",
          },
        ],
      });
    },
    env,
  );
  assert.equal(result.items[0].link, "https://shopee.vn/product/15/32");
  assert.equal(result.items[0].price, "125000");
  assert.ok(!JSON.stringify(result).includes("private"));
});
test("Tìm không từ khóa, lỗi nguồn và dữ liệu đầu vào", async () => {
  assert.ok(
    !request.safeParse({ ...query, keyword: "user@example.org" }).success,
  );
  const res = await discover({ ...query, keyword: "" }, "a", async (url) => {
    assert.ok(url.includes("category=1882"));
    return Response.json({ data: [] });
  });
  assert.equal(res.items.length, 0);
  await assert.rejects(
    discover(query, "a", async () => new Response(null, { status: 429 })),
    /limited/,
  );
});
test("Soạn nháp chỉ dùng thông tin sản phẩm và từ chối liên kết AI tự thêm", async () => {
  const s = {
    name: "Sản phẩm",
    price: "250000",
    supplier: "Nhà bán",
    link: "https://example.org/private",
  };
  assert.match(templates("sales", s).answer, /250.000/);
  await assert.rejects(
    generate("content", s, "model-cloud", () => assert.fail()),
    { name: "Error" },
  );
  await assert.rejects(
    generate("content", s, "local", async (url, opts) => {
      assert.equal(url, "http://127.0.0.1:11434/api/generate");
      assert.ok(!opts.body.includes("private"));
      return Response.json({
        response: JSON.stringify({
          headline: "X",
          body: "https://example.org",
          cta: "X",
        }),
      });
    }),
    { name: "ZodError" },
  );
});

test("Tiki bỏ qua hàng được nguồn đánh dấu hết hàng", () => {
  const sold = { ...row(1, 100, 500), inventory_status: "out_of_stock" };
  assert.deepEqual(rank([sold], query), []);
  assert.equal(rank([sold, row(2, 1, 200)], query)[0].code, "TK-2-21");
});

test("Nhập tay giữ đúng mã và ảnh cùng sàn, bỏ tham số theo dõi", () => {
  const fields = {
    name: "Tai nghe", supplier: "Nhà bán", price: "150000",
    link: "https://shopee.vn/tai-nghe-i.12.34?ref=test",
    image: "https://down-vn.img.susercontent.com/test.jpg",
  };
  assert.equal(manualSource(fields).link, "https://shopee.vn/product/12/34");
  const lazada = {
    ...fields, link: "https://www.lazada.vn/products/thu-i123-s432.html?ref=test",
    image: "https://vn.slatic.net/test.jpg",
  };
  assert.equal(manualSource(lazada).code, "LZ-123-432");
  for (const invalid of [
    { image: lazada.image }, { price: "0" }, { link: "/product/12/34" },
    { link: "https://shopee.vn.example.org/product/12/34" },
    { link: "https://shopee.vn/search?keyword=abc" },
  ]) assert.throws(() => manualSource({ ...fields, ...invalid }));
});

import { comparisonRows, sortedRows, stockState } from "../lib/comparison.ts";

test("So sánh theo giá số, giữ thứ tự gốc và phân biệt 0 với chưa rõ", () => {
  const items = rank([row(1, 0, 100000), row(2, 1, 90000)], query);
  items[0].sold = null;
  const rows = comparisonRows({ ...query, items }, [
    { action: "tiki", code: "TK-2-21", stock: "sold" },
    { action: "tiki", code: "TK-1-21", stock: "available" },
  ]);
  assert.equal(sortedRows(rows, "sold")[0].sold, 0);
  assert.equal(sortedRows(rows, "price")[0].price, 90000);
  assert.equal(sortedRows(rows, "stock")[0].stock, "Còn hàng");
  assert.equal(rows[0].stock, "Hết hàng");
  assert.equal(stockState([{ stock: "unknown" }, { stock: "sold" }]), "Hết hàng");
  assert.equal(stockState([{ stock: "unknown" }, { stock: "available" }]), "Chưa rõ");
  assert.equal(stockState([]), "Chưa kiểm tra");
});

test("Lợi nhuận giảm dần, phương án lỗ vẫn đứng trước sản phẩm chưa lưu", () => {
  const items = rank([row(1, 5, 100), row(2, 3, 200), row(3, 0, 300)], query);
  const plan = { affiliate: true, price: "100", rate: "10", orders: "1",
    cost: "", ads: "0", other: "0" };
  const rows = comparisonRows({ ...query, items }, [], {
    "Lazada:TK-1-21": plan,
    "Tiki:TK-2-21": { ...plan, ads: "20" },
    "Tiki:TK-3-21": plan,
  });
  assert.deepEqual(sortedRows(rows, "profit").map(r => r.profit), [10n, -10n, null]);
});
