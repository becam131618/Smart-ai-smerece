import { expect, test } from "vitest";
import { parseFeed } from "./marketFeeds";
import { schema } from "./model";
import { seed } from "./seed";
import {
  checkStockEvidence,
  sourceHealth,
  updateIssue,
} from "./sourceFreshness";
import { snapshotWatch } from "./watch";

const stamp = "2026-06-16T09:00:00+07:00";
const now = Date.parse(stamp);
const csv =
  "Shop ID,Item ID,Product Name,Product Link,Image URL,Price,Commission Rate,Source Updated At\n99,22,Đèn,https://shopee.vn/product/99/22,https://down-vn.img.susercontent.com/file/x,100000,5%,";
const p = parseFeed("Shopee", csv + stamp, now)[0].p;

test("Đọc mốc có múi giờ từ Shopee và danh mục JSON, khôi phục được bản cũ", () => {
  expect(p.sourceUpdatedAt).toBe(stamp);
  expect(
    parseFeed("Shopee", JSON.stringify([p]), now)[0].p.sourceUpdatedAt,
  ).toBe(stamp);
  expect(() => parseFeed("Shopee", csv + "2026-06-15T10:00:00", now)).toThrow();
  const data = seed();
  expect(schema.parse(data).products[0].sourceUpdatedAt).toBeUndefined();
  data.products.push(p);
  expect(
    schema.parse(JSON.parse(JSON.stringify(data))).products.at(-1)
      ?.sourceUpdatedAt,
  ).toBe(stamp);
});
test("Không làm mới thời điểm của đối tác bằng cách quét lại", () => {
  expect(updateIssue(p, now, now + 86400000)).toBe("");
  expect(updateIssue(p, now - 1, now)).toBeTruthy();
  expect(
    updateIssue(
      { ...p, weeklySales: { previous: 10, current: 20, end: "2026-06-16" } },
      now,
      now,
    ),
  ).toBeTruthy();
  const read = now + 86400001;
  const watch = snapshotWatch(
    { mode: "file", url: "", query: "" },
    [{ p }],
    [],
    read,
  );
  expect(sourceHealth(watch, read)[0].outdated).toBe(1);
  expect(checkStockEvidence(watch, read)(p)).toContain("24 giờ");
});
