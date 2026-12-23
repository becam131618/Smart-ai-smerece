import { automaticMode, publicTargets, remainingFeeds } from "./quickHunt";
import { scanTopics } from "./topicScan";
import { leadingTopics, namedPublicMarket } from "./quickHunt";
import { test, expect } from "vitest";
import { parseRequest } from "./discovery";
import { pickTopic, planQuick, primaryRoute } from "./quickHunt";

const targetMarkets = (
  mode: Parameters<typeof planQuick>[0],
  q: ReturnType<typeof parseRequest>,
) => planQuick(mode, q, []).markets;
test("Giới hạn yêu cầu theo sàn đã chọn", () => {
  expect(targetMarkets("Cả hai", parseRequest(""))).toEqual([
    "Shopee",
    "Lazada",
  ]);
  expect(targetMarkets("Cả hai", parseRequest("Lazada tai nghe"))).toEqual([
    "Lazada",
  ]);
  expect(targetMarkets("Shopee", parseRequest("dưới 200k"))).toEqual([
    "Shopee",
  ]);
  expect(() => targetMarkets("Lazada", parseRequest("Shopee"))).toThrow();
  expect(() =>
    targetMarkets("Cả hai", parseRequest("hoa hồng từ 5%")),
  ).toThrow();
  expect(() =>
    targetMarkets("Cả hai", parseRequest("lượt bán tăng")),
  ).toThrow();
});
test("Chọn chủ đề trong danh sách đã yêu cầu, không bịa khi thiếu dữ liệu", () => {
  const q = parseRequest("");
  const signal = {
    title: "Tai nghe",
    before: 100,
    now: 150,
    growth: 50,
    end: "2026-06-01",
  };
  expect(pickTopic(q, [{ ...signal, title: "Khác" }, signal])).toBe(signal);
  expect(() => pickTopic(q, [])).toThrow();
});

test("Tìm không từ khóa và tiêu chí số liệu chỉ dùng đúng danh mục đã nối", () => {
  const feeds = (["Lazada", "Shopee", "TikTok Shop"] as const).map(
    (market) => ({ market, items: [], at: 1, count: 0 }),
  );
  expect(planQuick("Cả hai", parseRequest(""), feeds)).toEqual({
    markets: ["Shopee", "Lazada"],
    selected: feeds.slice(0, 2),
    direct: true,
  });
  expect(
    planQuick("Cả hai", parseRequest("Shopee tai nghe hoa hồng từ 5%"), feeds),
  ).toEqual({ markets: ["Shopee"], selected: [feeds[1]], direct: true });
  expect(
    planQuick("Lazada", parseRequest("tai nghe lượt bán tăng"), feeds).direct,
  ).toBe(true);
  expect(
    planQuick("Lazada", parseRequest("tai nghe dưới 200k"), feeds).direct,
  ).toBe(false);
  expect(() =>
    planQuick("Shopee", parseRequest("lượt bán tăng"), [feeds[0]]),
  ).toThrow();
});

test("Chỉ chọn riêng Shopee mới tự chuyển sang tìm qua máy chủ đã bật", () => {
  expect(primaryRoute("Shopee", false, false)).toBe("saved");
  expect(primaryRoute("Shopee", true, false)).toBe("shopee");
  expect(primaryRoute("Shopee", false, true)).toBe("shopee");
  for (const growth of [true, false]) {
    expect(primaryRoute("Tổng hợp", true, growth)).toBeUndefined();
    expect(primaryRoute("Lazada", true, growth)).toBe("saved");
    expect(primaryRoute("Cả hai", true, growth)).toBe("saved");
  }
});

test("Chọn tối đa ba chủ đề khác nhau theo mức tăng rồi lượt đọc", () => {
  const q = parseRequest("");
  const signals = ["Loa", "Tai nghe", "Loa", "Xe đạp", "Quạt điện", "Khác"].map(
    (title, i) => ({
      title,
      before: 100,
      now: 110 + i,
      growth: 10 + i,
      end: "2026-01-01",
    }),
  );
  expect(leadingTopics(q, signals).map((s) => s.title)).toEqual([
    "Quạt điện",
    "Xe đạp",
    "Loa",
  ]);
});
test("Bỏ mục trùng, sai tên, hết hàng và giữ kết quả khi một sàn lỗi", async () => {
  const topics = ["Loa", "Tai nghe"].map((title) => ({
    title,
    before: 100,
    now: 150,
    growth: 50,
    end: "2026-01-01",
  }));
  const item = {
    p: {
      code: "SH-1-1",
      name: "Loa và tai nghe",
      category: "Công nghệ",
      url: "https://shopee.vn/product/1/1",
      price: 10000,
    },
  };
  const { batches, warnings } = await scanTopics(
    ["Shopee", "Lazada"],
    topics,
    async (market, title) => {
      if (market === "Lazada") throw Error("Lỗi nguồn");
      return {
        market,
        source: "test",
        rows: [
          item,
          { p: { ...item.p, code: "SH-1-2", name: "Bàn" } },
          { p: { ...item.p, code: "SH-1-3" } },
        ],
        invalid: 0,
        unavailable: title === "Tai nghe" ? ["SH-1-3"] : [],
        diagnostic: "",
      };
    },
  );
  expect(warnings).toHaveLength(2);
  expect(batches.flatMap((b) => b.rows)).toEqual([{ ...item, topic: "Loa" }]);
  await expect(
    scanTopics(["Shopee"], topics, async () => {
      throw Error("Lỗi nguồn");
    }),
  ).rejects.toThrow("Lỗi nguồn");
});

test("Tổng hợp chỉ tìm công khai khi tên sàn rõ và chưa có nguồn tương ứng", () => {
  const q = parseRequest("Shopee tai nghe dưới 200k");
  expect(namedPublicMarket(q, [])).toBe("Shopee");
  expect(
    namedPublicMarket(q, [
      { market: "Shopee", url: "https://example.org/feed", at: 1, count: 1 },
    ]),
  ).toBeUndefined();
  expect(namedPublicMarket(parseRequest("tai nghe Lazada"), [])).toBe("Lazada");
  for (const text of [
    "Shopee",
    "tai nghe",
    "Tiki tai nghe",
    "Lazada Shopee tai nghe",
    "Shopee tai nghe hoa hồng từ 5%",
    "Lazada loa lượt bán tăng",
  ])
    expect(namedPublicMarket(parseRequest(text), [])).toBeUndefined();
});

test("Săn tự động tôn trọng nguồn đã chọn và danh mục riêng", () => {
  expect(automaticMode("Tổng hợp", [], false)).toBe("Cả hai");
  expect(automaticMode("Tổng hợp", [], true)).toBe("Tổng hợp");
  expect(
    automaticMode(
      "Tổng hợp",
      [{ market: "Droppii", items: [], count: 0, at: 1 }],
      false,
    ),
  ).toBe("Tổng hợp");
  for (const mode of ["TikTok Shop", "Droppii"] as const) {
    expect(automaticMode(mode, [], false)).toBe(mode);
    expect(primaryRoute(mode, true, false)).toBe("feeds");
  }
});

test("Chỉ đọc trang sàn thiếu danh mục khi săn tự động", () => {
  const feed = {
    market: "Shopee" as const,
    url: "https://example.org/feed",
    count: 2,
    at: 1,
  };
  for (const [text, expected] of [
    ["", ["Lazada"]],
    ["tai nghe", ["Shopee", "Lazada"]],
    ["lượt bán tăng", []],
    ["hoa hồng từ 5%", []],
  ] as const) {
    const q = parseRequest(text);
    expect(publicTargets(planQuick("Cả hai", q, [feed]), q)).toEqual(expected);
  }
});

test("Không trộn thêm danh mục của sàn đã đọc được trang", () => {
  const feeds = (["Shopee", "Lazada"] as const).map((market) => ({
    market,
    items: [],
    count: 0,
    at: 1,
  }));
  const plan = planQuick("Cả hai", parseRequest("tai nghe"), feeds);
  expect(remainingFeeds(plan, [{ market: "Shopee" }])).toEqual([feeds[1]]);
  expect(remainingFeeds(plan, feeds)).toEqual([]);
  expect(remainingFeeds(plan, [])).toEqual(feeds);
});
