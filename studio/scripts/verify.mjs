import { discover, rank } from "../lib/discovery.ts";
import { listings, readBounded, readBytes } from "../lib/public-listings.ts";
import sharp from "sharp";

// Đối chiếu một đề xuất với trang chi tiết và ảnh thực, không theo chuyển hướng.
export async function verify(query, send = fetch) {
  let phase = "Tìm kiếm";
  const get = (url) =>
    send(url, {
      credentials: "omit",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
  try {
    const { items } = await discover(query, "", send);
    if (!items.length) throw Error("noMatches");
    const item = items[0];
    phase = "Trang chi tiết";
    const data = listings(
      await readBounded(await get(item.link)),
      query.market,
    );
    const match = data.some((row) => {
      try {
        if (query.market === "Tiki") {
          const u = new URL(row.link, "https://tiki.vn");
          if (
            u.origin !== "https://tiki.vn" ||
            u.username ||
            u.password ||
            u.pathname !== new URL(item.link).pathname ||
            u.searchParams.get("spid") !==
              new URL(item.link).searchParams.get("spid")
          )
            return false;
          if (
            row.offerUrl &&
            new URL(row.offerUrl, "https://tiki.vn").href !== u.href
          )
            return false;
          return Number(row.price) === Number(item.price);
        }
        const c = rank([row], query)[0];
        return c?.code === item.code && c.price === item.price;
      } catch {
        return false;
      }
    });
    if (!match) throw Error("mismatch");
    phase = "Ảnh sản phẩm";
    const response = await get(item.image);
    const bytes = await readBytes(response);
    if (
      !/^image\/(jpeg|webp|png|avif)(;|$)/i.test(
        response.headers.get("content-type") || "",
      )
    )
      throw Error("image");
    const image = sharp(bytes, { limitInputPixels: 25000000, failOn: "error" });
    const { width, height, format } = await image.metadata();
    if (!["jpeg", "webp", "png", "heif"].includes(format) || !width || !height)
      throw Error("image");
    await image.resize(32).raw().toBuffer();
    return {
      ok: true,
      market: query.market,
      code: item.code,
      price: item.price,
      link: item.link,
      size: width + "×" + height,
    };
  } catch (e) {
    const errors = {
      noMatches: "Không có kết quả",
      noStructuredData: "Thiếu dữ liệu công khai",
      invalidSource: "Dữ liệu không hợp lệ",
      limited: "Nguồn đang giới hạn truy cập",
      denied: "Truy cập bị từ chối",
      redirected: "Chuyển hướng",
      tooLarge: "Vượt giới hạn phản hồi",
      mismatch: "Chưa đối chiếu được mã và giá",
      image: "Ảnh không hợp lệ",
    };
    return {
      ok: false,
      market: query.market,
      phase,
      error: Object.hasOwn(errors, e.message)
        ? errors[e.message]
        : "Không đọc được phản hồi",
    };
  }
}
