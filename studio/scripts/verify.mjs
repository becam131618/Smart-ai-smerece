import { Parser } from "htmlparser2";
import { affiliateRequest, discover, rank } from "../lib/discovery.ts";
import { listings, readBounded, readBytes } from "../lib/public-listings.ts";
import sharp from "sharp";

// Chỉ đọc sản phẩm đang xem, bỏ qua đánh giá và sản phẩm liên quan.
function tikiProduct(html) {
  const blocks = [];
  let inside = false;
  new Parser({
    onopentag(name, attrs) {
      if (name !== "script") return;
      inside = attrs.id === "__NEXT_DATA__" && attrs.type === "application/json";
      if (inside) blocks.push("");
    },
    ontext(text) {
      if (inside) blocks[blocks.length - 1] += text;
    },
    onclosetag(name) {
      if (name === "script") inside = false;
    },
  }).end(html);
  if (blocks.length !== 1) return;
  try {
    return JSON.parse(blocks[0])?.props?.initialState?.productv2?.productData
      ?.response?.data;
  } catch {
    return;
  }
}

// Đối chiếu một đề xuất với trang chi tiết và ảnh thực, không theo chuyển hướng.
export async function verify(query, send = fetch, env = process.env) {
  return runCheck(query, send, env);
}

export function verifySavedTiki(item, send = fetch) {
  return runCheck({ market: "Tiki", ceiling: "", keyword: "" }, send, {}, item);
}

async function runCheck(query, send, env, saved) {
  let phase = "Tìm kiếm";
  let available = false;
  const get = (url) =>
    send(url, {
      credentials: "omit",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
  try {
    const affiliate = query.market === "Shopee";
    const office = affiliate ? env.STUDIO_SHOPEE_OFFICE || "" : "";
    // Kiểm tra lại miền, mã và giá từ báo cáo lưu trước khi tải bất kỳ URL nào.
    const items = saved
      ? rank([{
          id: saved.code.split("-")[1], name: saved.name, price: saved.price,
          url_path: saved.link, thumbnail_url: saved.image,
        }], query)
      : (await discover(query, office, send, env)).items;
    if (!items.length) throw Error("noMatches");
    const item = items[0];
    if (saved && (item.code !== saved.code || item.link !== saved.link ||
        item.price !== saved.price)) throw Error("mismatch");
    if (affiliate) {
      phase = "Đối chiếu ưu đãi";
      const [, shopId, itemId] = item.code.split("-");
      const response = await affiliateRequest({ shopId, itemId }, office, send, env);
      const { nodes } = JSON.parse(await readBounded(response));
      if (!Array.isArray(nodes) || nodes.length !== 1) throw Error("mismatch");
      const [offer] = rank(nodes, query);
      if (offer?.code !== item.code || offer.price !== item.price)
        throw Error("mismatch");
    } else {
      phase = "Trang chi tiết";
      const html = await readBounded(await get(item.link));
      const product = query.market === "Tiki" ? tikiProduct(html) : undefined;
      if (product?.inventory_status === "out_of_stock") {
        if (!Number.isSafeInteger(product.id) ||
            !new URL(item.link).pathname.endsWith("-p" + product.id + ".html"))
          throw Error("mismatch");
        throw Error("outOfStock");
      }
      if (product) {
        const url = new URL(item.link);
        const spid = url.searchParams.get("spid");
        const seller = product.current_seller;
        const sameProduct = Number.isSafeInteger(product.id) &&
          url.pathname.endsWith("-p" + product.id + ".html");
        if ((product.id != null && !sameProduct) ||
            (spid && seller?.product_id != null && seller.product_id !== spid))
          throw Error("mismatch");
        if ([product.price, seller?.price].some(
          (price) => price != null && Number(price) !== Number(item.price)
        )) throw Error("priceChanged");
        available = sameProduct && product.inventory_status === "available" &&
          (!spid || seller?.product_id === spid);
      }
      const data = listings(html, query.market);
      const match = data.some((row) => {
        try {
          if (query.market === "Tiki") {
            const u = new URL(row.link, "https://tiki.vn");
            if (
              u.origin !== "https://tiki.vn" ||
              u.username ||
              u.password ||
              u.pathname !== new URL(item.link).pathname ||
              u.searchParams.getAll("spid").length > 1
            )
              return false;
            if (
              row.offerUrl &&
              new URL(row.offerUrl, "https://tiki.vn").href !== u.href
            )
              return false;
            const expected = new URL(item.link).searchParams.get("spid");
            const actual = u.searchParams.get("spid");
            if (actual !== expected) {
              if (actual !== null || !expected || !product) return false;
              const seller = product.current_seller;
              if (
                !Number.isSafeInteger(product.id) ||
                !u.pathname.endsWith("-p" + product.id + ".html") ||
                seller?.product_id !== expected ||
                seller.price !== Number(item.price) ||
                product.price !== Number(item.price)
              )
                return false;
            }
            return Number(row.price) === Number(item.price);
          }
          const c = rank([row], query)[0];
          return c?.code === item.code && c.price === item.price;
        } catch {
          return false;
        }
      });
      if (!match) throw Error("mismatch");
    }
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
      available,
      market: query.market,
      code: item.code,
      price: item.price,
      link: item.link,
      size: width + "×" + height,
    };
  } catch (e) {
    const errors = {
      priceChanged: "Giá đã thay đổi. Hãy tìm lại sản phẩm",
      outOfStock: "Trang sản phẩm báo hết hàng",
      unpaired: "Thiếu hoặc sai cấu hình ghép nối Shopee Affiliate",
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
      soldOut: e.message === "outOfStock",
      market: query.market,
      phase,
      error: Object.hasOwn(errors, e.message)
        ? errors[e.message]
        : "Không đọc được phản hồi",
    };
  }
}
