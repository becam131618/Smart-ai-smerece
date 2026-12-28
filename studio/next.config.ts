import path from "node:path";
const config = {
  devIndicators: false,
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  experimental: { cpus: 2 },
};
export default config;
