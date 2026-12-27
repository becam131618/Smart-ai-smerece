import test from "node:test";
import assert from "node:assert/strict";
import { consultation, objections, followUp } from "../lib/sales.ts";
import { parseSheet } from "../lib/rooms.ts";

test("Tư vấn đúng sản phẩm, nhu cầu và bốn cách xử lý riêng", () => {
  const source = { name: "Tai nghe", supplier: "Cửa hàng A", price: "150000" };
  const replies = new Set();
  for (const key of Object.keys(objections)) {
    const script = consultation(source, "Học trực tuyến", key);
    assert.match(script.question, /Học trực tuyến/);
    assert.match(script.answer, /Tai nghe.*150\.000/);
    replies.add(script.reply);
  }
  assert.equal(replies.size, 4);
});

test("Giữ phiếu cũ, kiểm tra trạng thái và ưu tiên ngừng liên hệ", () => {
  const form = new FormData();
  const original = { alias: "A", need: "Tai nghe", next: "2027-01-01" };
  for (const [k, v] of Object.entries(original)) form.set(k, v);
  assert.deepEqual(parseSheet("customers", form), original);
  assert.match(followUp(original, original.next), /hôm nay/);
  assert.match(followUp(original, "2027-01-02"), /Quá hẹn/);
  form.set("status", "Ngừng liên hệ");
  assert.equal(followUp(parseSheet("customers", form), original.next), "Ngừng liên hệ");
  form.set("status", "unknown");
  assert.throws(() => parseSheet("customers", form));
});
