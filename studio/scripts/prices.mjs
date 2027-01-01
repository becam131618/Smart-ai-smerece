// Public lab probe only. No cookies, tokens, customer data or private URLs.
import {
  sourceTool,
  parsePrices,
  matchPrices,
  fromPrice,
} from "../lib/observations.ts";
import { readPrices } from "../lib/open-prices.ts";
import { setTimeout as wait } from "node:timers/promises";
import { readBounded } from "../lib/public-listings.ts";
import { checkStructure } from "../lib/market-html.ts";
const get = (url) =>
  fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(sourceTool.timeout),
    headers: { "user-agent": sourceTool.agent },
  });
const rows = process.execArgv.includes("--use-env-proxy")
  ? await parsePrices(await get(sourceTool.endpoint))
  : await readPrices();
const fetched = new Date().toISOString();
const keywords = process.argv.slice(2);
const found = [...new Set(keywords.flatMap((k) => matchPrices(rows, k)))];
let checked = 0;
for (const r of found) {
  let detail = null;
  if (checked < 5) {
    await wait(1600);
    const response = await get(r.url);
    if (response.status === 429) throw Error("limited");
    if (
      response.ok &&
      response.headers.get("content-type")?.startsWith("application/json")
    ) {
      const raw = await readBounded(response);
      checkStructure(raw);
      detail = fromPrice(JSON.parse(raw)).checksum === r.checksum;
      if (detail) checked++;
    } else throw Error("HTTP " + response.status);
  }
  console.log(
    JSON.stringify({
      fetched,
      detail,
      ref: r.ref,
      code: r.product,
      price: r.price,
      currency: r.currency,
      pack: r.pack,
      store: r.store,
      day: r.observed,
      checksum: r.checksum,
    }),
  );
}
console.error({ keywords, found: found.length, checked });
