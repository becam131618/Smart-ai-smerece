// Chỉ nạp từ lệnh chạy Next trong CI, không được nhập từ mã ứng dụng.
if (
  process.env.STUDIO_TEST_DB !== "isolated" ||
  process.argv.at(-1) !== "3210" ||
  !process.argv.includes("127.0.0.1")
)
  throw Error("Chỉ dùng trên máy kiểm thử riêng");
const original = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = new URL(input.url || input);
  if (url.origin === "https://tiki.vn" && url.pathname === "/api/v2/products") {
    if (url.searchParams.get("q") !== "kiểm thử")
      return new Response(null, { status: 429 });
    return Response.json({
      data: [
        {
          id: 37,
          name: "Tai nghe · Dữ liệu kiểm thử",
          price: 300000,
          url_path: "/test-p37.html",
          thumbnail_url: "https://salt.tikicdn.com/test.svg",
          rating_average: 4.5,
          quantity_sold: { value: 23 },
        },
      ],
    });
  }
  return original(input, options);
};
