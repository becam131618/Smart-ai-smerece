import { Parser } from "htmlparser2";

export const maxBytes = 6_000_000;

type Block = { type: string; id: string; text: string };

// Đọc sự kiện, không tạo cây DOM. Giới hạn công việc đồng bộ trong lúc đọc.
export function scriptBlocks(html: string) {
  if (Buffer.byteLength(html) > maxBytes) throw Error("tooLarge");
  const blocks: Block[] = [];
  let current: Block | undefined;
  let depth = 0,
    tags = 0,
    attributes = 0;
  new Parser({
    onopentagname() {
      if (++depth > 128 || ++tags > 50000) throw Error("tooLarge");
      attributes = 0;
    },
    onattribute() {
      if (++attributes > 128) throw Error("tooLarge");
    },
    onopentag(name, attrs) {
      if (name !== "script") return;
      if (blocks.length >= 512) throw Error("tooLarge");
      current = {
        type: attrs.type?.toLowerCase() ?? "",
        id: attrs.id ?? "",
        text: "",
      };
      blocks.push(current);
    },
    ontext(text) {
      if (current) current.text += text;
    },
    onclosetag(name) {
      depth = Math.max(0, depth - 1);
      if (name === "script") current = undefined;
    },
  }).end(html);
  return blocks;
}

// Đếm cấu trúc ngoài chuỗi trước khi JSON.parse cấp phát object.
export function checkStructure(text: string) {
  let quoted = false,
    depth = 0,
    fields = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === "\\") {
      i++;
      continue;
    }
    if (c === '"') quoted = !quoted;
    if (quoted) continue;
    if (c === "[" || c === "{") depth++;
    if (c === "]" || c === "}") depth--;
    if (c === ":" || c === ",") fields++;
    if (depth > 96 || fields > 150000) throw Error("tooLarge");
  }
}
