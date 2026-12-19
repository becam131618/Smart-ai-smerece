import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";

const snapshot = z
  .object({
    version: z.literal(1),
    salt: z.base64().length(24),
    iv: z.base64().length(16),
    box: z.base64().min(24).max(16000000),
  })
  .strict();
const request = z
  .object({ revision: z.number().int().nonnegative(), snapshot })
  .strict();
const saved = request.extend({ at: z.number().int().positive() });

// One local server, synchronous compare-and-replace. No filenames from clients.
export function vault(dir = join(homedir(), ".smart-ai-commerce")) {
  const file = join(dir, "vault.json");
  return (input, send) => {
    const read = z
      .object({ read: z.literal(true) })
      .strict()
      .safeParse(input).success;
    const write = read ? undefined : request.parse(input);
    let latest;
    try {
      try {
        latest = saved.parse(JSON.parse(readFileSync(file, "utf8")));
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
      if (read) return send(200, latest ?? { revision: 0 });
      if (write.revision !== (latest?.revision ?? 0)) return send(409);
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      const replace = (name, value) => {
        writeFileSync(name + ".tmp", JSON.stringify(value), {
          mode: 0o600,
          flush: true,
        });
        renameSync(name + ".tmp", name);
      };
      const meta = { revision: write.revision + 1, at: Date.now() };
      if (latest) replace(join(dir, "previous.json"), latest);
      replace(file, { ...meta, snapshot: write.snapshot });
      return send(200, meta);
    } catch {
      return send(500);
    }
  };
}
