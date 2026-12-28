import { readFileSync } from "node:fs";

const [file, status] = process.argv.slice(2);
const report = JSON.parse(readFileSync(file, "utf8"));
const counts = report.metadata?.vulnerabilities;
const levels = ["info", "low", "moderate", "high", "critical"];
if (
  report.error ||
  !report.advisories ||
  !levels.every(
    (level) => Number.isInteger(counts?.[level]) && counts[level] >= 0,
  )
) {
  throw Error("Không xác minh được kết quả pnpm audit.");
}
console.log(counts);
const advisories = Object.values(report.advisories);
for (const item of advisories) {
  console.log(
    item.severity,
    item.module_name,
    item.github_advisory_id,
    item.url,
  );
}
if (
  counts.high ||
  counts.critical ||
  advisories.some((item) => ["high", "critical"].includes(item.severity))
) {
  throw Error("Cần xử lý cảnh báo High hoặc Critical trước khi phát hành.");
}
if (status !== "0" && !(status === "1" && advisories.length > 0)) {
  throw Error("Không xác minh được kết quả pnpm audit.");
}
