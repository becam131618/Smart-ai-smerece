// Chỉ chạy với cụm PostgreSQL thử nghiệm riêng, tạo dữ liệu thật trên cụm đó.
import { chromium } from "playwright-core";
import { provision } from "../db/owner.mjs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
if (
  process.env.STUDIO_TEST_DB !== "isolated" ||
  !process.env.ADMIN_DATABASE_URL
)
  throw Error("Cần cụm kiểm thử riêng");
const base = "http://127.0.0.1:3210";
const password = randomUUID(),
  email = () => randomUUID() + "@example.org",
  root = email();
await provision(root, password);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
});
const errors = [];
const screens = process.env.STUDIO_SHOTS;
async function page() {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(7000);
  p.on("console", (m) => {
    if (m.type() === "error")
      errors.push(m.location().url + " " + m.text().slice(0, 120));
  });
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  return p;
}
async function go(p, path) {
  await p.goto(base + path);
  await p.waitForLoadState("load");
}
async function denied(p, path) {
  await go(p, path);
  await p.waitForURL("**/storefront?auth=login&error=access");
  assert.equal(await p.locator("aside").count(), 0);
}
async function auth(p, admin) {
  await go(p, "/storefront?auth=" + (admin ? "login" : "register"));
  if (!admin) await p.fill("[name=name]", "Văn phòng thử nghiệm");
  await p.fill("[name=email]", admin ? root : email());
  await p.fill("[name=password]", password);
  await p.locator("form button").click();
  await p.waitForURL(base + (admin ? "/owner" : "/office"));
}
async function fits(p) {
  await p.evaluate(() => document.fonts.ready);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    p.url() + " " + p.viewportSize().width,
  );
}
async function matrix(p, name) {
  for (const width of [360, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    for (const theme of ["light", "dark"]) {
      if ((await p.locator("html").getAttribute("data-theme")) !== theme)
        await p.locator(".theme").click();
      await p.waitForSelector("html[data-theme=" + theme + "]");
      await fits(p);
      if (
        screens &&
        (width === 1440 || width === 390) &&
        theme === (name === "owner" ? "dark" : "light")
      ) {
        await mkdir(screens, { recursive: true });
        await p.screenshot({
          path:
            screens + "/" + name + (width === 390 ? "-mobile" : "") + ".png",
        });
      }
    }
  }
  await p.locator(".theme").click();
  if (await p.locator(".desktop").count()) {
    await p.locator(".desktop").click();
    await p.locator(".compact").waitFor();
    await fits(p);
  }
}
async function navigation(p, n) {
  await p.setViewportSize({ width: 360, height: 844 });
  const links = await p
    .locator("aside nav a")
    .evaluateAll((a) => a.map((x) => [x.href, x.title]));
  assert.equal(links.length, n);
  for (const [url, title] of links) {
    await p.locator("header .mobile").click();
    await p.getByTitle(title, { exact: true }).click();
    await p.waitForURL(url);
    await p
      .getByRole("heading", { level: 1, name: title, exact: true })
      .waitFor();
    await fits(p);
  }
  await p.getByLabel("Thông báo").click();
  await p.locator(".pop").waitFor();
  await p.keyboard.press("Escape");
}
try {
  const client = await page(),
    admin = await page();
  await go(client, "/");
  await client.waitForURL(base + "/storefront");
  await matrix(client, "storefront");
  await denied(client, "/owner");
  await denied(client, "/office");
  await auth(client, false);
  await denied(client, "/owner");
  await go(client, "/office");
  await navigation(client, 16);
  await client.getByLabel("Tìm chức năng").click();
  await client.fill("[type=search]", "giam doc");
  await client.locator(".pop a").click();
  await client.fill(
    "textarea[name=note]",
    "Tìm tai nghe không dây dưới 500.000 đồng",
  );
  await client.locator("[value=create]").click();
  await client.locator("[value=pause]").click();
  await client.locator("[value=resume]").click();
  await client.locator("[value=pause]").waitFor();
  await matrix(client, "office");
  for (let i = 0; i < 4; i++) {
    await client
      .locator("form:has([value=approve]) textarea")
      .fill("Ghi chú kiểm thử " + i);
    await client.locator("[value=approve]").click();
    await client.getByText("Ghi chú kiểm thử " + i, { exact: true }).waitFor();
  }
  await client.locator("[value=approve]").waitFor({ state: "detached" });
  await auth(admin, true);
  await denied(admin, "/office");
  await go(admin, "/owner");
  await matrix(admin, "owner");
  await navigation(admin, 13);
  await go(admin, "/owner?m=offices");
  const form = admin
    .locator("main form")
    .filter({ hasText: "Văn phòng thử nghiệm" })
    .first();
  await form.locator("select").selectOption("no");
  await form.locator("button").click();
  await admin.getByText("Đã lưu thay đổi.").waitFor();
  await denied(client, "/office");
  await admin.locator("header .mobile").click();
  await admin.getByTitle("Đăng xuất").click();
  await admin.waitForURL(base + "/storefront");
  await denied(admin, "/owner");
  assert.deepEqual(errors, []);
  console.log(
    "Đạt 3 giao diện × 4 kích thước × 2 chế độ, 29 mục, quy trình, thu hồi và chặn truy cập",
  );
} finally {
  await browser.close();
  if (errors.length) console.error(errors);
}
