export const markets = [
  {
    name: "Tiki",
    hosts: ["tiki.vn"],
    prefix: "TK",
    pattern: /-p(\d+)\.html$/i,
  },
  {
    name: "Droppii",
    hosts: ["droppii.com", "droppii.vn"],
    prefix: "DP",
    pattern: undefined,
  },
  {
    name: "Shopee",
    hosts: ["shopee.vn", "shp.ee"],
    prefix: "SH",
    pattern: /(?:-i\.|\/product\/)(\d+)[./](\d+)/i,
  },
  {
    name: "Lazada",
    hosts: ["lazada.vn", "lzd.co"],
    prefix: "LZ",
    pattern: /-i(\d+)(?:-s(\d+))?/i,
  },
  {
    name: "TikTok Shop",
    hosts: ["tiktok.com", "tiktokshop.com"],
    prefix: "TT",
    pattern: /\/(?:product|view\/product)\/(?:[^/]+\/)?(\d{6,})/i,
  },
];
export function identify(link: string) {
  const u = new URL(link);
  if (u.protocol !== "https:" || u.username || u.password)
    throw Error("Cần liên kết HTTPS không kèm thông tin đăng nhập.");
  const market = markets.find((m) =>
    m.hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h)),
  );
  let path = u.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    path = u.pathname;
  }
  const match = market?.pattern?.exec(path);
  const spid = market?.prefix === "TK" ? u.searchParams.get("spid") : null;
  const code = match
    ? market!.prefix + "-" + match.slice(1).filter(Boolean).join("-")
    : "";
  const slug = match
    ? market?.prefix === "TT"
      ? path
          .split("/")
          .at(-2)
          ?.replace(/^product$/, "") || ""
      : path.slice(0, match.index).split("/").pop() || ""
    : "";
  return {
    market: market?.name ?? u.hostname,
    code,
    slug: slug.replace(/[-_]+/g, " ").trim(),
    key: code ? code + (spid && /^\d+$/.test(spid) ? "-" + spid : "") : u.href,
  };
}
