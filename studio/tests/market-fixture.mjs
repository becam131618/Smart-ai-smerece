// Chỉ nạp từ lệnh chạy Next trong CI, không được nhập từ mã ứng dụng.
if (
  process.env.STUDIO_TEST_DB !== "isolated" ||
  process.argv.at(-1) !== "3210" ||
  !process.argv.includes("127.0.0.1")
)
  throw Error("Chỉ dùng trên máy kiểm thử riêng");
import sharp from "sharp";
process.env.OLLAMA_MODEL = "fixture-analysis";
let tikiChecks = 0;
const original = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = new URL(input.url || input);
  if (url.href === "http://127.0.0.1:11434/api/show")
    return Response.json({details:{family:"fixture"}});
  if (url.href === "http://127.0.0.1:11434/api/generate") {
    const data = JSON.parse(options.body);
    if (data.model === "fixture-analysis" && data.prompt.startsWith("Trả lời bằng một từ"))
      return Response.json({done:true,response:"Có"});
    const prompt = JSON.parse(data.prompt);
    if (data.model === "fixture-analysis" && prompt.objective?.startsWith("Xác định nhóm khách"))
      return Response.json({ done: true, response: JSON.stringify({
        instruction: "Mô phỏng kiểm tra nhu cầu theo nhóm khách",
      }) });
    if (data.model !== "fixture-analysis" || prompt.sold !== 23)
      return new Response(null, { status: 400 });
    return Response.json({ done: true, response: JSON.stringify({
      demand: "Dữ liệu mô phỏng về nhu cầu.", supplier: "Đọc đánh giá gần đây.",
      audience: "Người cần nghe khi di chuyển.",
      strengths: "Có tín hiệu giao dịch.",
      weaknesses: "Chưa rõ độ bền.",
      approach: "Thử nội dung so sánh và đo phản hồi.",
      risk: "Cần kiểm tra phí giao hàng.", next: "Hỏi nhà bán về đổi trả.",
    }) });
  }
  if (url.href === "https://tiki.vn/test-p37.html") {
    const product = {
      "@type": "Product", url: url.href,
      offers: { priceCurrency: "VND", price: 300000 },
    };
    const data = { id: 37, price: 300000, inventory_status: tikiChecks++ === 0 ? "out_of_stock" : "available" };
    const productData = { response: { data } };
    const state = { props: { initialState: { productv2: { productData } } } };
    return new Response(
      '<script type="application/ld+json">' + JSON.stringify(product) + '</script>' +
      '<script type="application/json" id="__NEXT_DATA__">' + JSON.stringify(state) + '</script>',
    );
  }
  if (url.href === "https://salt.tikicdn.com/test.png") {
    const bytes = await sharp({
      create: { width: 64, height: 64, channels: 3, background: "white" },
    }).png().toBuffer();
    return new Response(bytes, { headers: { "content-type": "image/png" } });
  }
  if (url.origin === "https://tiki.vn" && url.pathname === "/api/v2/products") {
    if (url.searchParams.get("q") !== "kiểm thử")
      return new Response(null, { status: 429 });
    return Response.json({
      data: [
        {
          id: 38,
          name: "Tai nghe giá thấp",
          price: 90000,
          url_path: "/test-p38.html",
          thumbnail_url: "https://salt.tikicdn.com/test.png",
          rating_average: 5,
        },
        {
          id: 37,
          name: "Tai nghe · Dữ liệu kiểm thử",
          price: 300000,
          url_path: "/test-p37.html",
          thumbnail_url: "https://salt.tikicdn.com/test.png",
          rating_average: 4.5,
          quantity_sold: { value: 23 },
        },
      ],
    });
  }
  if (url.hostname === "shopee.vn" || url.hostname === "www.lazada.vn") {
    if (!url.search.includes("ki%E1%BB%83m")) return new Response("Đăng nhập");
    const lazada = url.hostname === "www.lazada.vn";
    const item = {
      "@type": "Product",
      url: lazada ? "/products/thu-i123-s432.html" : "/thu-i.12.34",
      name: "Dữ liệu kiểm thử · " + url.hostname,
      image: lazada
        ? "https://vn-live.slatic.net/fixture.svg"
        : "https://down-vn.img.susercontent.com/fixture.svg",
      offers: { price: "320000", priceCurrency: "VND" },
    };
    return new Response(
      '<script type="application/ld+json">' +
        JSON.stringify(item) +
        "</script>",
    );
  }
  return original(input, options);
};
