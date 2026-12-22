import { failureKind, type FailureKind } from "./sourceFailure";
import { draftMarket, sourceFacts } from "./draftCheck";
import { identify } from "./marketIdentity";
import type { Data, Product, ScheduleCheck } from "./model";
import { publicBatch, type PublicBatch } from "./publicMarket";
import { listingAddress } from "./shopeePage";
import { applyScheduleChecks } from "./scheduleCheck";

export function scheduleTargets(data: Data) {
  const first = new Map<string, number>();
  for (const post of data.posts) {
    if (post.completed !== undefined) continue;
    const code = post.source.code;
    first.set(code, Math.min(first.get(code) ?? Infinity, post.at));
  }
  return data.products
    .filter((p) => {
      const market = draftMarket(p);
      if (!market || !first.has(p.code)) return false;
      const address = listingAddress(market, p.url);
      return address && !address.short && identify(address.url).code;
    })
    .sort((a, b) => first.get(a.code)! - first.get(b.code)!);
}

export function retryTargets(data: Data) {
  if (!data.scheduleFailures.length) return [];
  const failed = new Map(data.scheduleFailures.map((f) => [f.code, f.url]));
  return scheduleTargets(data).filter((p) => failed.get(p.code) === p.url);
}
export type Reading = {
  p: Product;
  failedAt?: number;
  reason?: FailureKind;
  check?: ScheduleCheck;
  error?: string;
};
export async function readTargets(
  targets: Product[],
  signal: AbortSignal,
  progress: (n: number) => void,
  files?: PublicBatch[],
  read = publicBatch,
) {
  const readings: Reading[] = [];
  const cache = new Map<string, Promise<PublicBatch>>();
  for (const p of targets) {
    if (signal.aborted) break;
    const market = draftMarket(p)!;
    const key = identify(p.url).key;
    try {
      let batch = files?.find((b) => b.market === market);
      if (!files) {
        if (!cache.has(key)) {
          cache.set(key, read(market, "", undefined, undefined, p.url));
        }
        batch = await cache.get(key);
      }
      if (!batch)
        throw Error(
          files
            ? "Không tìm thấy sàn trong bản lưu."
            : "Không đọc được trang công khai.",
        );
      readings.push({ p, check: sourceFacts(p, batch, Date.now(), !!files) });
    } catch (e) {
      readings.push({
        p,
        failedAt: files ? undefined : Date.now(),
        reason: failureKind(e),
        error: e instanceof Error ? e.message : "Không đọc được nguồn.",
      });
    }
    progress(readings.length);
  }
  return readings;
}

export function mergeReadings(data: Data, readings: Reading[], now: number) {
  const pending = new Set(
    data.posts
      .filter((post) => post.completed === undefined)
      .map((post) => post.source.code),
  );
  const products = new Set(data.products);
  const results = readings.map((row) =>
    products.has(row.p) && pending.has(row.p.code)
      ? row
      : {
          p: row.p,
          failedAt: undefined,
          error: "Lịch hoặc sản phẩm đã thay đổi.",
          check: undefined,
        },
  );
  const checks = results.flatMap((row) => (row.check ? [row.check] : []));
  const failures = results.flatMap(({ p, failedAt, reason }) =>
    failedAt === undefined
      ? []
      : [{ code: p.code, url: p.url, at: failedAt, reason }],
  );
  if (!checks.length && !failures.length) return { results, patch: undefined };
  const patch = applyScheduleChecks(data, checks, now);
  const latest = new Map(
    [...patch.scheduleFailures, ...failures].map((f) => [f.code, f]),
  );
  patch.scheduleFailures = scheduleTargets(data).flatMap((p) => {
    const f = latest.get(p.code);
    return f?.url === p.url ? [f] : [];
  });
  return { results, patch };
}
