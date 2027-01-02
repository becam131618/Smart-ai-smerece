import { verify } from "../scripts/verify.mjs";

const markets = ["Shopee công khai", "Lazada", "Tiki"] as const;

export async function checkMarkets(check = verify) {
  return Promise.all(markets.map(async market => {
    try {
      const result = await check({ market, keyword: "tai nghe", ceiling: "" });
      if (!result.ok) return { market, message: result.phase + " · " + result.error };
      return {
        market, link: result.link as string,
        message: "Đã đối chiếu " + result.code + " · " + Number(result.price).toLocaleString("vi-VN") +
          " đ · Ảnh " + result.size + (result.available ? " · Còn hàng" : " · Chưa xác nhận tồn kho"),
      };
    } catch {
      return { market, message: "Không thực hiện được kiểm tra" };
    }
  }));
}
