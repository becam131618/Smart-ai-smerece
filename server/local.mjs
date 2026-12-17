import { preview } from "vite";
import { api } from "./api.mjs";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 4317, strictPort: true, cors: false },
  plugins: [
    {
      name: "local-editor",
      configurePreviewServer(server) {
        server.middlewares.use(api());
      },
    },
  ],
});
server.printUrls();
