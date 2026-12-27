import test from "node:test";
import assert from "node:assert/strict";
import { suggestedDay } from "../lib/contacts.ts";

test("Gợi ý theo kết quả, xử lý năm nhuận và chuyển năm", () => {
  assert.equal(suggestedDay("2028-02-28", "Quan tâm"), "2028-02-29");
  assert.equal(suggestedDay("2027-02-28", "Đang tư vấn"), "2027-03-03");
  assert.equal(suggestedDay("2027-12-28", "Hẹn lại"), "2028-01-04");
});

test("Không gợi ý lịch cho khách ngừng liên hệ", () => {
  assert.equal(suggestedDay("2027-01-01", "Ngừng liên hệ"), null);
});
