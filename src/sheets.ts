// Chỉ chuyển liên kết chia sẻ, giữ nguyên URL truy vấn tùy chỉnh.
export function catalogURL(value: string) {
  const raw = value.trim();
  const url = new URL(raw);
  if (url.origin !== "https://docs.google.com" || url.username || url.password)
    return raw;
  const sheet = url.pathname.match(
    /^\/spreadsheets\/(?:u\/\d+\/)?d\/(e\/)?([\w-]+)(?:\/(edit|view|preview|pubhtml|pub))?\/?$/,
  );
  if (!sheet || sheet[3] === "pub") return raw;
  const gid =
    new URLSearchParams(url.hash.slice(1)).get("gid") ??
    url.searchParams.get("gid");
  if (gid !== null && !/^\d+$/.test(gid))
    throw Error("Mã trang tính không hợp lệ.");
  const root = "https://docs.google.com/spreadsheets/d/";
  const tab = gid === null ? "" : "&gid=" + gid;
  return sheet[1]
    ? root + "e/" + sheet[2] + "/pub?output=csv&single=true" + tab
    : root + sheet[2] + "/gviz/tq?tqx=out:csv&headers=1" + tab;
}
