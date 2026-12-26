import { request } from "../lib/discovery.ts";
import { verify } from "./verify.mjs";
const keyword = process.argv.slice(2).join(" ").trim() || "tai nghe";
const markets = process.env.npm_lifecycle_event === "check:affiliate"
  ? ["Shopee"]
  : ["Shopee công khai", "Lazada", "Tiki"];
for (const market of markets) {
  const input = request.safeParse({ market, keyword, ceiling: "" });
  if (!input.success) {
    console.error(
      "Dùng từ khóa ngắn, không chứa liên kết hoặc dữ liệu cá nhân.",
    );
    process.exitCode = 2;
    break;
  }
  const result = await verify(input.data);
  if (result.ok)
    console.log(
      market,
      "· Đã đối chiếu",
      result.code,
      result.price,
      "đồng",
      result.size,
      result.link,
    );
  else {
    console.error(market, "·", result.phase, "·", result.error);
    process.exitCode = 1;
  }
}
