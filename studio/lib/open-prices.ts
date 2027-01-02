import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { Readable } from "node:stream";
import { parsePrices, sourceTool } from "./observations.ts";

// Resolve once and pin the address to this socket. TLS still verifies the original name.
export function publicAddress(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  return (
    /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) &&
    ip.split(".").every((n) => Number(n) <= 255) &&
    a > 0 &&
    a < 224 &&
    ![10, 127, 192].includes(a) &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 198 && [18, 19, 51].includes(b)) &&
    !(a === 203 && b === 0)
  );
}
export async function readPrices() {
  const signal = AbortSignal.timeout(sourceTool.timeout);
  // Isolated, explicitly configured lab egress handles DNS and network policy.
  if (
    process.env.STUDIO_TEST_DB === "isolated" &&
    process.execArgv.includes("--use-env-proxy") &&
    process.env.HTTPS_PROXY
  ) {
    return parsePrices(
      await fetch(sourceTool.endpoint, {
        redirect: "error",
        cache: "no-store",
        signal,
        headers: { "user-agent": sourceTool.agent },
      }),
    );
  }
  const { address } = await Promise.race([
    lookup("prices.openfoodfacts.org", { family: 4 }),
    new Promise<never>((_, reject) =>
      signal.addEventListener("abort", () => reject(Error("timeout")), {
        once: true,
      }),
    ),
  ]);
  if (!publicAddress(address)) throw Error("address");
  const response = await new Promise<Response>((resolve, reject) => {
    get(
      sourceTool.endpoint,
      {
        agent: false,
        family: 4,
        signal,
        headers: {
          "user-agent": sourceTool.agent,
          "accept-encoding": "identity",
        },
        lookup: (_host, _opts, cb) => cb(null, address, 4),
      },
      (r) => {
        if (r.statusCode !== 200 || r.headers["content-encoding"]) {
          r.destroy();
          reject(Error(r.statusCode === 429 ? "limited" : "offline"));
          return;
        }
        resolve(
          new Response(Readable.toWeb(r) as ReadableStream, {
            headers: { "content-type": r.headers["content-type"] ?? "" },
          }),
        );
      },
    ).on("error", reject);
  });
  return parsePrices(response);
}
