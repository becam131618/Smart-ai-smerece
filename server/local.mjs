import { preview } from "vite";
import { api } from "./api.mjs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
function pairing() {
  const status = JSON.parse(
    execFileSync("tailscale", ["status", "--json"], { encoding: "utf8" }),
  );
  const host = status.Self.DNSName.toLowerCase().replace(/\.$/, "");
  if (
    status.BackendState !== "Running" ||
    !/^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(host)
  )
    throw Error("Kiểm tra Tailscale và MagicDNS.");
  return { host, token: randomBytes(10).toString("hex") };
}
const phone = process.argv.includes("--phone") ? pairing() : undefined;
const server = await preview({
  configFile: false,
  preview: {
    host: "127.0.0.1",
    port: 4317,
    strictPort: true,
    cors: false,
    allowedHosts: phone ? [phone.host] : [],
  },
  plugins: [
    {
      name: "local-editor",
      configurePreviewServer(server) {
        server.middlewares.use(api(undefined, phone));
      },
    },
  ],
});
if (phone) {
  console.log("Trên cửa sổ khác chạy tailscale serve http://127.0.0.1:4317");
  console.log("Mở trên điện thoại https://" + phone.host);
  console.log("Mã ghép nối riêng tư", phone.token);
} else server.printUrls();
