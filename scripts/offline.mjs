import { readdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== "sw.js" && !f.name.endsWith(".woff"))
  .map((f) =>
    (f.parentPath + "/" + f.name).replaceAll("\\", "/").replace(/^dist\//, ""),
  )
  .sort();
const template = await readFile("scripts/worker.js", "utf8");
const hash = createHash("sha256").update(template);
for (const path of files)
  hash.update(path).update(await readFile("dist/" + path));
await writeFile(
  "dist/sw.js",
  "const files=" +
    JSON.stringify(files) +
    ', version="' +
    hash.digest("hex").slice(0, 16) +
    '";\n' +
    template,
);
