import { afterEach, expect, test, vi } from "vitest";
import { failureKind, failureHelp, SourceReadError } from "./sourceFailure";
import { publicBatch } from "./publicMarket";
import { schema } from "./model";
import { seed } from "./seed";
import { readTargets } from "./scheduleBatch";

const url = "https://shopee.vn/product/1/2";
const read = () => publicBatch("Shopee", "", undefined, undefined, url);
afterEach(() => vi.unstubAllGlobals());

test.each([
  [401, "access"],
  [403, "access"],
  [404, "missing"],
  [410, "missing"],
  [429, "limited"],
  [503, "server"],
  [400, "http"],
] as const)(
  "Phân loại HTTP %i mà không đưa phản hồi máy chủ ra giao diện",
  async (status, kind) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("private-detail", { status })),
    );
    const error = await read().catch((e) => e);
    expect(error).toBeInstanceOf(SourceReadError);
    expect(failureKind(error)).toBe(kind);
    expect(error.message).toContain(failureHelp(kind).action);
    expect(error.message).not.toContain("private-detail");
  },
);
test("Không suy đoán sàn chặn khi trình duyệt không cho biết mã HTTP", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(new DOMException("", "TimeoutError"))
      .mockRejectedValue(new TypeError("403")),
  );
  await expect(read()).rejects.toMatchObject({ kind: "timeout" });
  await expect(read()).rejects.toMatchObject({ kind: "network" });
  vi.stubGlobal("navigator", { onLine: false });
  await expect(read()).rejects.toMatchObject({ kind: "offline" });
});
test("Giới hạn kích thước cho cả trang có và không có thông tin dung lượng", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        new Response("", { headers: { "Content-Length": "6000001" } }),
      )
      .mockResolvedValueOnce(new Response(new Uint8Array(6000001))),
  );
  for (let i = 0; i < 2; i++)
    await expect(read()).rejects.toMatchObject({ kind: "large" });
});
test("Một lỗi giới hạn áp dụng nhất quán cho hai mã kho chung trang", async () => {
  const p = {
    code: "A",
    url,
    name: "Đèn",
    price: 100000,
    category: "Gia dụng",
  };
  const fetcher = vi
    .fn()
    .mockResolvedValue(new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", fetcher);
  const rows = await readTargets(
    [p, { ...p, code: "B" }],
    new AbortController().signal,
    vi.fn(),
  );
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(rows.map((r) => r.reason)).toEqual(["limited", "limited"]);
});
test("Mở bản sao lưu cũ, chỉ nhận mã lỗi đã định nghĩa", () => {
  const data = seed();
  const failure = { code: "A", url, at: 1 };
  data.scheduleFailures = [failure];
  expect(failureHelp(schema.parse(data).scheduleFailures[0].reason).title).toBe(
    "Chưa rõ nguyên nhân",
  );
  expect(
    schema.safeParse({
      ...data,
      scheduleFailures: [{ ...failure, reason: "private-detail" }],
    }).success,
  ).toBe(false);
});
