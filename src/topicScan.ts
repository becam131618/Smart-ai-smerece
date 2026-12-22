import { normalize } from "./model";
import {
  publicBatch,
  type PublicMarket,
  type PublicBatch,
} from "./publicMarket";
import type { Signal } from "./discovery";

export async function scanTopics(
  markets: PublicMarket[],
  topics: Signal[],
  read = publicBatch,
) {
  const searches = topics
    .slice(0, 3)
    .flatMap(({ title }) => markets.map((market) => ({ market, title })));
  const results = await Promise.allSettled(
    searches.map(({ market, title }) => read(market, title)),
  );
  const warnings: string[] = [];
  const batches: PublicBatch[] = [];
  const unavailable = new Set<string>();
  for (const result of results)
    if (result.status === "fulfilled")
      for (const code of result.value.unavailable) unavailable.add(code);
  const seen = new Set<string>();
  results.forEach((result, i) => {
    const { market, title } = searches[i];
    if (result.status === "rejected") {
      warnings.push(
        market +
          " · " +
          (result.reason instanceof Error
            ? result.reason.message
            : "Không đọc được trang.") +
          " (" +
          title +
          ")",
      );
      return;
    }
    const batch = result.value;
    const words = normalize(title).split(" ");
    const rows = batch.rows.filter(({ p }) => {
      if (seen.has(p.code) || unavailable.has(p.code)) return false;
      const name = normalize(p.name);
      if (!words.every((w) => name.includes(w))) return false;
      seen.add(p.code);
      return true;
    });
    batches.push({
      ...batch,
      rows: rows.map((row) => ({ ...row, topic: title })),
      source: "Trang " + market + " · Tìm công khai · " + title,
    });
  });
  if (!batches.length) throw Error(warnings.join(" "));
  return { warnings, batches };
}
