import { z } from "zod";
import { schema, type Data } from "./model";

const envelope = z
  .object({
    version: z.literal(1),
    salt: z.base64().length(24),
    iv: z.base64().length(16),
    box: z.base64().min(24).max(16000000),
  })
  .strict();
const encoder = new TextEncoder();
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function base64(input: Uint8Array) {
  let s = "";
  for (let i = 0; i < input.length; i += 16384)
    s += String.fromCharCode(...input.subarray(i, i + 16384));
  return btoa(s);
}
async function key(pass: string, salt: string) {
  const raw = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: bytes(salt), iterations: 600000, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(data: Data, pass: string) {
  if (pass.trim().length < 12) throw Error("Dùng mật khẩu từ 12 ký tự.");
  const plain = encoder.encode(JSON.stringify(schema.parse(data)));
  if (plain.length > 11999984)
    throw Error("Dữ liệu quá lớn. Giới hạn mã hóa là gần 12 MB.");
  const salt = base64(crypto.getRandomValues(new Uint8Array(16)));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(pass, salt),
    plain,
  );
  return {
    version: 1 as const,
    salt,
    iv: base64(iv),
    box: base64(new Uint8Array(box)),
  };
}
export async function unlock(input: unknown, pass: string) {
  try {
    const { iv, salt, box } = envelope.parse(input);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(iv) },
      await key(pass, salt),
      bytes(box),
    );
    return schema.parse(JSON.parse(new TextDecoder().decode(plain)));
  } catch {
    throw Error(
      "Sai mật khẩu hoặc bản mã hóa không hợp lệ. Dữ liệu hiện tại vẫn được giữ.",
    );
  }
}
const meta = z.object({
  revision: z.number().int().positive(),
  at: z.number().int().positive(),
});
export async function transfer(
  token: string,
  write?: { revision: number; snapshot: z.infer<typeof envelope> },
) {
  const res = await fetch("/api/sync", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token,
    },
    body: JSON.stringify(write ?? { read: true }),
  });
  if (res.status === 409)
    throw Error("Bản chung vừa thay đổi. Hãy kiểm tra lại trước khi ghi.");
  if (res.status === 403) throw Error("Kiểm tra mã ghép nối và địa chỉ riêng.");
  if (!res.ok) throw Error("Máy chủ chưa thể đọc hoặc lưu bản chung.");
  const result = await res.json();
  if (!write && result.revision === 0)
    return { revision: 0, at: 0, snapshot: undefined };
  return {
    ...meta.parse(result),
    snapshot: write?.snapshot ?? envelope.parse(result.snapshot),
  };
}
