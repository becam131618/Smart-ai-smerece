import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
import { Client } from "pg";
import assert from "node:assert/strict";
import { priceFlow } from "./prices-browser.mjs";
assert.equal(process.env.STUDIO_TEST_DB, "isolated");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
});
const db = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
const go = (p, path) => p.goto("http://127.0.0.1:3219" + path);
try {
  await db.connect();
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await go(p, "/storefront?auth=register");
  await p.fill("[name=name]", "Văn phòng kiểm tra");
  await p.fill("[name=email]", randomUUID() + "@example.org");
  await p.fill("[name=password]", randomUUID());
  await p.locator("form button").click();
  await p.waitForURL("**/office");
  if (process.argv[2] === "--scout-lab") {
    const { scoutFlow } = await import("./scout-browser.mjs");
    await scoutFlow(p, go, db);
  } else if (process.argv[2] === "--signals-lab") {
    const { signalFlow } = await import("./research-browser.mjs");
    const { default: evidence } = await import(
      "../../docs/reports/03B/vn.json",
      { with: { type: "json" } }
    );
    for (const { category, terms } of evidence.groups)
      await signalFlow(
        p,
        go,
        category,
        terms
          .map(([term, y, n]) =>
            [
              term,
              "rank",
              "Google Trends",
              evidence.sources[y].url + " Cách làm",
              y,
              n,
            ].join(";"),
          )
          .join("\n"),
      );
    const { rows } =
      await db.query(`select r.id,r.status,r.task_version+1 as version,g.position,g.steps->1->'input'=g.steps->0->'output' handed,
     jsonb_array_length(r.payload->'research'->'series') terms from studio.execution_runs r join studio.objectives g on g.id=r.goal where r.tool='market.report' order by started`);
    assert.equal(rows.length, evidence.groups.length);
    assert.ok(
      rows.every(
        (r) => r.status === "approved" && r.handed && r.position === 1,
      ),
    );
    console.log(JSON.stringify(rows));
  } else {
    await priceFlow(p, go, true);
    const { rows } =
      await db.query(`select o.record->>'ref' ref, o.source, r.tool,r.status,g.position,
 g.steps->1->'input'=g.steps->0->'output' handed from studio.execution_runs r join studio.market_observations o
 on (r.observation,r.office_id)=(o.id,o.office_id) join studio.objectives g on g.id=r.goal`);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0], {
      ref: rows[0].ref,
      source: "open-prices",
      tool: "market.review",
      status: "approved",
      position: 1,
      handed: true,
    });
    console.log(rows[0]);
  }
} finally {
  await db.end();
  await browser.close();
}
