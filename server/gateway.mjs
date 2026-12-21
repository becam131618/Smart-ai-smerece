import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { searchRequest, shopeeOffers } from "./shopee.mjs";

// This listener only serves the offer reader. No vault, local AI or static files.
export function gateway({ origin, token }, offers = shopeeOffers) {
  if (
    !/^https:\/\/[a-z0-9.-]+$/.test(origin) ||
    new URL(origin).origin !== origin ||
    typeof token !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  )
    throw Error("Kiểm tra APP_ORIGIN và PAIR_TOKEN.");
  const expected = Buffer.from("Bearer " + token);
  let nextWindow = 0,
    count = 0;
  return createServer(
    { requestTimeout: 15000, headersTimeout: 10000 },
    async (req, res) => {
      const send = (status, payload = {}) => {
        res.writeHead(status, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          Vary: "Origin",
        });
        res.end(status === 204 ? undefined : JSON.stringify(payload));
      };
      if (req.url !== "/api/shopee/offers") return send(404);
      if (req.headers.origin !== origin) return send(403);
      res.setHeader("Access-Control-Allow-Origin", origin);
      if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "POST");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Authorization, Content-Type",
        );
        return send(204);
      }
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        return send(400);
      const supplied = Buffer.from(req.headers.authorization ?? "");
      if (
        supplied.length !== expected.length ||
        !timingSafeEqual(supplied, expected)
      )
        return send(403);
      const now = Date.now();
      if (now >= nextWindow) {
        nextWindow = now + 60000;
        count = 0;
      }
      if (++count > 30) return send(429, { error: "limited" });
      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 2048) return send(413);
          chunks.push(chunk);
        }
        const input = JSON.parse(Buffer.concat(chunks).toString());
        const check = input?.check === true && Object.keys(input).length === 1;
        const keyword = check ? "" : searchRequest.parse(input).keyword;
        const result = await offers(keyword, process.env, fetch, check);
        return send(result.error ? 502 : 200, result);
      } catch {
        return send(400);
      }
    },
  );
}

if (import.meta.main) {
  const {
    APP_ORIGIN: origin,
    PAIR_TOKEN: token,
    SHOPEE_APP_ID,
    SHOPEE_APP_SECRET,
  } = process.env;
  if (!SHOPEE_APP_ID || !SHOPEE_APP_SECRET || token === SHOPEE_APP_SECRET)
    throw Error("Cần khóa Shopee và mã ghép nối riêng biệt.");
  gateway({ origin, token }).listen(4318, "127.0.0.1", () =>
    console.log("Dịch vụ đọc Shopee trên 127.0.0.1 cổng 4318"),
  );
}
