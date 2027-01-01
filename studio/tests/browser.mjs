import {signalFlow} from "./research-browser.mjs";
import {priceFlow} from "./prices-browser.mjs";
// Chỉ chạy với cụm PostgreSQL thử nghiệm riêng, tạo dữ liệu thật trên cụm đó.
import { promisify } from "node:util";
import {execFile} from "node:child_process";
import { Client } from "pg";
import { chromium } from "playwright-core";
import { provision } from "../db/owner.mjs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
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
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await context.newPage();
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
async function auth(p, admin, address = admin ? root : email(), office = "Văn phòng thử nghiệm") {
  await go(p, "/storefront?auth=" + (admin ? "login" : "register"));
  if (!admin) await p.fill("[name=name]", office);
  await p.fill("[name=email]", address);
  await p.fill("[name=password]", password);
  await p.locator("form button").click();
  await p.waitForURL(base + (admin ? "/owner" : "/office"));
}
async function loginManager(p, address, secret, expected) {
  await go(p, "/storefront?auth=login");
  await p.fill("[name=email]", address);
  await p.fill("[name=password]", secret);
  await p.click("form button");
  await p.waitForURL(base + expected);
}

async function checkOfficeSwitch() {
  const desktop = await page(), mobile = await page(), host = await page();
  const address = email();
  await desktop.setViewportSize({width:1440,height:900});
  await auth(desktop,false,address,"Văn phòng chính");
  await go(desktop,"/office?m=settings");
  const code = (await desktop.getByText(/Mã tài khoản của bạn/).innerText()).split(" · ").at(-1);
  assert.ok(code);
  await auth(host,false,email(),"Văn phòng cộng tác");
  await go(host,"/office?m=settings");
  await host.getByText("Thêm tài khoản hiện có").click();
  const add = host.locator("form:has(input[name=target]:not([readonly]))").filter({hasText:"Lưu thành viên"});
  await add.locator("input[name=target]").fill(code);
  await add.locator("select[name=role]").selectOption("manager");
  await add.locator("button").click();
  await host.getByText("Đã lưu thay đổi.").waitFor();
  await loginManager(mobile,address,password,"/office");
  await go(desktop,"/office?m=director");
  await desktop.locator("textarea[name=note]").fill("Phiếu cũ chưa gửi");
  const tab = await desktop.context().newPage();
  await go(tab,"/office");
  const select = p=>p.locator("header select[name=target]");
  const original = await select(tab).inputValue();
  const target = await select(tab).locator("option").filter({hasText:"Văn phòng cộng tác"}).getAttribute("value");
  assert.ok(target && target !== original);
  await select(tab).selectOption(target);
  await tab.locator('header [value=switch]').click();
  await tab.waitForURL("**/office?m=home&status=saved");
  assert.equal(await select(tab).inputValue(), target);
  await tab.getByText("Chưa có quyền xem").first().waitFor();
  await desktop.locator("[value=create]").click();
  await desktop.waitForURL("**/office?m=director&status=error");
  await mobile.reload();
  assert.equal(await select(mobile).inputValue(),original);
  await fits(mobile);
  await mobile.locator(".goal textarea").fill("Việc chỉ thuộc văn phòng chính");
  await mobile.locator(".goal button").click();
  await mobile.locator("#task-review").waitFor();
  await tab.reload();
  assert.equal(await tab.getByText(/Việc chỉ thuộc|Phiếu cũ chưa gửi/).count(),0);
  await go(tab,"/office?m=finance");
  await tab.getByText("Bạn chưa được cấp quyền xem sổ tài chính.").waitFor();
  await go(host,"/office?m=settings");
  await host.locator("summary").filter({hasText:code}).click();
  const form = host.locator("details[open] form").filter({hasText:"Lưu thành viên"});
  await form.locator("[name=state]").selectOption("revoked");
  await form.locator("button").click();
  await host.getByText("Đã lưu thay đổi.").waitFor();
  await denied(tab,"/office");
  await mobile.reload();
  await mobile.locator("#task-review").waitFor();
  for (const p of [desktop,mobile,host]) await p.context().close();
}

async function checkTaskLinks(client, id) {
  const peer = await page();
  const address = email();
  await auth(peer, false, address, "Văn phòng B");
  await peer.setViewportSize({ width: 360, height: 540 });
  const note = peer.locator(".goal textarea");
  await note.fill("   ");
  await peer.locator(".goal button").click();
  assert.equal(await note.evaluate(el => el.matches(":invalid")), true);
  await note.fill("Nhiệm vụ riêng B " + "Kiểm tra dữ liệu tiếng Việt dài ".repeat(10));
  await note.focus();
  await fits(peer);
  assert.equal(await peer.locator(".dock").isVisible(), false);
  await peer.locator(".goal button").click();
  await peer.locator("#task-review").waitFor();
  const other = new URL(peer.url()).searchParams.get("id");
  assert.ok(other && other !== id);
  for (const query of ["id=", "id=" + randomUUID(), "id=" + id + "&id=" + other, "id=" + other]) {
    await go(client, "/office?m=director&" + query);
    await client.getByText("Không tìm thấy nhiệm vụ trong văn phòng này.").waitFor();
    assert.equal(await client.locator("#task-review").count(), 0);
    assert.equal(await client.getByText("Nhiệm vụ riêng B").count(), 0);
  }
  await client.getByText("Về danh sách nhiệm vụ").click();
  await client.locator("#task-review").waitFor();
  assert.equal(await client.locator("#task-review [name=id]").first().inputValue(), id);
  await go(client, "/office?m=director&id=" + id);

  // Chỉ thay vai trò và thời hạn của tài khoản ngẫu nhiên vừa tạo trên cụm thử.
  const db = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  await db.connect();
  try {
    const account = await db.query(
      "update studio.office_memberships m set role='viewer' from studio.accounts a where a.email=$1 and a.id=m.account_id and m.role='workspace_owner' returning a.id",
      [address],
    );
    assert.equal(account.rowCount, 1);
    // Biểu mẫu đã mở trước lúc đổi quyền vẫn phải bị chặn ở máy chủ.
    await peer.locator("#task-review [value=pause]").click();
    await peer.waitForURL("**/office?m=director&status=error");
    const unchanged = await db.query("select paused,version from studio.tasks where id=$1", [other]);
    assert.deepEqual(unchanged.rows, [{ paused: false, version: 0 }]);
    await go(peer, "/office?m=director&id=" + other);
    await peer.reload();
    await peer.locator("#task-review h3", { hasText: "Nhiệm vụ riêng B" }).waitFor();
    assert.equal(await peer.locator("[value=create], [value=pause], [value=approve]").count(), 0);
    await go(peer, "/office");
    await peer.getByText(/Bạn chỉ có quyền xem/).waitFor();
    assert.equal(await peer.locator(".goal").count(), 0);
    await fits(peer);
    const destinations = await peer.locator("aside nav a").evaluateAll(links=>links.map(link=>link.href));
    for (const url of destinations) {
      await peer.goto(url);
      await peer.locator("main h1").waitFor();
      assert.equal(await peer.locator("main [value=create],main [value=approve],main [value=pause]").count(),0);
      await fits(peer);
    }
    await denied(peer, "/owner");
    await go(peer, "/office?m=tools");
    assert.equal(await peer.getByRole("button", { name:"Kiểm tra ba sàn" }).count(), 0);
    const expired = await db.query(
      "update studio.sessions set expires=now()-interval '1 second' where account_id=$1",
      [account.rows[0].id],
    );
    assert.equal(expired.rowCount, 1);
    await denied(peer, "/office");
  } finally {
    await db.end();
    await peer.context().close();
  }
}

async function fits(p) {
  await p.evaluate(() => document.fonts.ready);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    p.url() + " " + p.viewportSize().width,
  );
}
async function matrix(p, name) {
  for (const width of [360, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    for (const theme of ["light", "dark"]) {
      if ((await p.locator("html").getAttribute("data-theme")) !== theme)
        await p.locator(".theme").click();
      await p.waitForSelector("html[data-theme=" + theme + "]");
      await fits(p);
      if (screens && ["overview","owner","storefront"].includes(name) && [390,1440].includes(width)) {
        await mkdir(screens, { recursive: true });
        const portal = name === "overview" ? "office" : name;
        await p.screenshot({
          path: [screens + "/" + portal, width === 390 ? "mobile" : "desktop", theme].join("-") + ".png",
          animations: "disabled",
        });
      }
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
  if (await p.locator("button.desktop").count()) {
    await p.locator("button.desktop").click();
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
    await p.locator("aside nav a[aria-current=page]").waitFor({state:"attached"});
    assert.equal(await p.locator("aside nav a[aria-current=page]").getAttribute("title"), title);
    await p
      .getByRole("heading", { level: 1, name: title === "Tổng quan" ? "Tổng quan văn phòng" : title, exact: true })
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
  assert.equal(await client.locator("html").getAttribute("data-theme"), "dark");
  await client.locator(".theme").click();
  await client.reload();
  await client.waitForSelector("html[data-theme=light]");
  await matrix(client, "storefront");
  for (const anchor of ["features", "process", "plans", "help"]) {
    await client.locator('a[href="/storefront#' + anchor + '"]').first().click();
    await client.waitForURL(base + "/storefront#" + anchor);
    await client.locator("#" + anchor).waitFor();
  }
  await client.getByText(/Gói dự kiến, chưa mở thanh toán/).waitFor();
  await denied(client, "/owner");
  await denied(client, "/office");
  const manager = email();
  await auth(client, false, manager);
  await denied(client, "/owner");
  await go(client, "/office");
  await matrix(client, "overview");
  await client.locator("button.desktop").click();
  await client.locator(".shell:not(.compact)").waitFor();
  assert.equal(await client.locator("aside").evaluate(el => el.offsetWidth),252);
  await client.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
  await client.getByText("Chưa đo mức tiêu thụ AI").waitFor();
  assert.equal(await client.locator(".navGroup").count(), 4);
  assert.equal(await client.locator(".metrics .panel").count(), 4);
  await client.getByText("Chưa đủ dữ liệu", {exact:true}).waitFor();
  await client.locator(".metrics a").last().click();
  await client.locator("#pending").waitFor();
  await client.goBack();
  await client.locator(".metrics").waitFor();
  await client.reload();
  await client.locator(".goal").waitFor();
  await navigation(client, 15);
  for (const [parent, child] of [["strategy","campaign"],["sales","customers"]]) {
    await go(client, "/office?m=" + parent);
    await client.locator('main nav a[href="?m=' + child + '"]').click();
    await client.waitForURL(base + "/office?m=" + child);
    await client.reload();
    await client.locator('aside a[aria-current][href="?m=' + parent + '"]').waitFor({state:"attached"});
    await fits(client);
  }
  if (process.env.CHECK_DISCOVERY === "yes") {
    await go(client, "/office?m=tools");
    const localAI = client.getByRole("region", {name:"Ollama cục bộ"});
    await localAI.getByText("Kiểm tra Ollama").click();
    await localAI.getByText(/đã tạo phản hồi thử thành công/).waitFor();
    const markets = client.getByRole("region", {name:"Kiểm tra nguồn hàng"});
    await markets.getByText("Kiểm tra ba sàn").click();
    await markets.getByText("Shopee công khai", { exact: true }).waitFor();
    await markets.getByText("Lazada", { exact: true }).waitFor();
    await markets.getByText("Tiki", { exact: true }).waitFor();
    await markets.getByText(/Nguồn đang giới hạn truy cập/).waitFor();
    await matrix(client, "tools");
    await go(client, "/office");
  }
  const search = client.getByRole("button", {name:"Tìm chức năng"});
  await search.focus();
  await client.keyboard.press("Enter");
  await client.getByRole("dialog").waitFor();
  await client.keyboard.press("Escape");
  assert.ok(await search.evaluate(el => el === document.activeElement));
  await search.click();
  await client.fill("[type=search]", "giam doc");
  await client.locator(".pop a").click();
  await client.waitForURL(base + "/office?m=director");
  await client.locator("[value=create]").waitFor();
  await client.fill(
    "textarea[name=note]",
    "Tìm tai nghe không dây dưới 500.000 đồng",
  );
  const mobile = await page();
  await loginManager(mobile, manager, password, "/office");
  await go(mobile, "/office?m=director");
  await client.setViewportSize({ width: 1440, height: 900 });
  await client.locator("[value=create]").click();
  await client.locator("[value=pause]").waitFor();
  await mobile.reload();
  await mobile.locator("#task-review h3", { hasText: "Tìm tai nghe" }).waitFor();
  await mobile.locator("[value=pause]").click();
  await mobile.locator("[value=resume]").waitFor();
  await client.reload();
  await client.locator("[value=resume]").waitFor();
  await mobile.locator("header .mobile").click();
  await mobile.getByTitle("Đăng xuất").click();
  await mobile.waitForURL(base + "/storefront");
  await denied(mobile, "/office");
  await loginManager(mobile, manager, password, "/office");
  await client.reload();
  await client.locator("[value=resume]").click();
  await client.locator("[value=pause]").waitFor();
  await matrix(client, "office");
  const id = new URL(client.url()).searchParams.get("id");
  assert.ok(id);
  await checkTaskLinks(client, id);
  const coordination = client.getByRole("region",{name:"Điều phối phòng ban"});
  await coordination.getByText("Phân công phòng ban",{exact:true}).click();
  await coordination.locator("[name=destination]").selectOption("market");
  await coordination.locator("[name=instruction]").fill("Kiểm chứng nhu cầu tai nghe");
  if (process.env.CHECK_DISCOVERY === "yes") {
    const generate = coordination.getByText("Soạn gợi ý bằng AI cục bộ");
    const instruction = coordination.locator("[name=instruction]");
    const preview = coordination.getByRole("region", { name: "Bản nháp AI" });
    await generate.click();
    await preview.getByText("Bỏ qua").click();
    assert.equal(await instruction.inputValue(), "Kiểm chứng nhu cầu tai nghe");
    await generate.click();
    await preview.waitFor();
    await coordination.locator("[name=destination]").selectOption("source");
    await preview.waitFor({ state: "hidden" });
    await instruction.fill("Đối chiếu giá");
    await generate.click();
    await coordination.getByText(/Không lấy được gợi ý/).waitFor();
    assert.equal(await instruction.inputValue(), "Đối chiếu giá");
    await coordination.locator("[name=destination]").selectOption("market");
    await generate.click();
    await preview.getByText("Dùng gợi ý").click();
    assert.equal(await instruction.inputValue(), "Mô phỏng kiểm tra nhu cầu theo nhóm khách");
    await instruction.fill("Kiểm chứng nhu cầu tai nghe");
  }
  await coordination.locator("[name=urgent]").check();
  await coordination.getByText("Xác nhận giao việc").click();
  await coordination.getByText("Đã nộp 0/1 phiếu được giao").waitFor();
  const morning = client.getByRole("region", { name: "Báo cáo đầu ngày" });
  await morning.getByText("1 nhiệm vụ cần xem").waitFor();
  const performancePanel = client.getByRole("region", { name: "Hiệu suất phòng ban" });
  await morning.getByRole("link").click();
  await client.waitForURL("**/office?m=director&id=" + id + "#coordination");
  await performancePanel.locator("summary").click();
  const evening = client.getByRole("region", { name: "Tổng kết cuối ngày" });
  await evening.locator("summary").click();
  await evening.getByText(/Còn tồn 1 · Đến hạn ngày mai 0/).waitFor();
  await evening.getByRole("link").click();
  await client.waitForURL("**/office?m=director&id=" + id + "#coordination");
  await performancePanel.getByText(/Đang chờ 1 · Quá hạn 0/).waitFor();
  await client.setViewportSize({ width: 360, height: 900 });
  await fits(client);
  await client.setViewportSize({ width: 1440, height: 900 });
  await client.reload();
  await client.getByText("Mở phiếu",{exact:true}).click();
  await client.getByRole("region",{name:"Yêu cầu của Giám đốc"}).getByText("Kiểm chứng nhu cầu tai nghe").waitFor();
  await client.route("https://example.org/test.svg", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#c7f3ed"/><text x="15" y="65">Ảnh kiểm thử</text></svg>',
    }),
  );
  const sheets = [
    {
      market: {
        segment: "Khách thử",
        signal: "Khảo sát thử",
        reference: "https://example.org/",
        date: "2026-12-15",
      },
      source: {
        name: "Tai nghe kiểm thử",
        supplier: "Nguồn thử",
        price: "320000",
        link: "https://example.org/product",
        image: "https://example.org/test.svg",
      },
    },
    {
      analysis: {
        demand: "3",
        quality: "4",
        fit: "5",
        risk: "Kiểm tra bảo hành",
      },
    },
    {
      strategy: { audience: "Sinh viên", promise: "Nhỏ gọn", goal: "Lượt xem" },
      campaign: {
        name: "Chiến dịch thử",
        channel: "TikTok",
        start: "2027-01-01",
        end: "2027-01-07",
      },
      content: {
        headline: "Tiêu đề thử",
        body: "Nội dung kiểm thử",
        cta: "Xem chi tiết",
      },
      calendar: { day: "2027-01-05", time: "09:35", channel: "TikTok" },
      website: { title: "Trang thử", copy: "Mô tả thử", button: "Mở sản phẩm" },
      finance: { ads: "10000", production: "5000", other: "0", mode: "Bán trực tiếp",
        cost: "200000", rate: "5", variable: "4000", quantity: "2", opening: "100000",
        payDay: "2027-01-01", receiveDay: "2027-01-10" },
    },
    {
      customers: { alias: "Khách thử", need: "Tai nghe", next: "2027-01-07" },
      sales: {
        question: "Có mẫu nào nhỏ gọn?",
        answer: "Mời bạn xem mẫu tai nghe này.",
        objection: "Giá bao nhiêu?",
        reply: "Bạn xem giá tại trang sản phẩm nhé.",
      },
    },
  ];
  for (let i = 0; i < 4; i++) {
    for (const [room, values] of Object.entries(sheets[i])) {
      await go(client, "/office?m=" + room + "&id=" + id);
      const form = client.locator("form:has([name=room])");
      if (room === "analysis") {
        await form.getByText("Chưa có phương án lợi nhuận khớp với sản phẩm.").waitFor();
        await form.getByText("Điền điểm cần kiểm tra vào ô trống").click();
        assert.match(await form.locator("[name=risk]").inputValue(), /Đối chiếu/);
        await form.getByText("Báo cáo phân tích chuyên sâu").click();
        await form.locator("[name=strengths]").fill("Điểm mạnh do quản lý nhập");
        await form.getByText("Điền các mục báo cáo còn trống").click();
        assert.equal(await form.locator("[name=strengths]").inputValue(), "Điểm mạnh do quản lý nhập");
        assert.match(await form.locator("[name=audience]").inputValue(), /Khách thử/);
      }
      if (room === "strategy") {
        await form.locator("[name=goal]").fill("Mục tiêu tự nhập");
        await form.getByText("Điền kế hoạch vào ô trống").click();
        assert.match(await form.locator("[name=audience]").inputValue(), /Khách thử/);
        assert.match(await form.locator("[name=promise]").inputValue(), /Điểm mạnh do quản lý nhập/);
        assert.equal(await form.locator("[name=goal]").inputValue(), "Mục tiêu tự nhập");
        assert.equal(await form.locator("[name=ads]").inputValue(), "");
        await form.locator("[name=ads]").fill("10000");
        await form.locator("[name=channel]").selectOption("TikTok");
        await form.locator("[name=promise]").fill("");
      }
      if (room === "campaign" || room === "finance") {
        await form.getByText("Điền kế hoạch vào ô trống").click();
        if (room === "campaign") {
          await form.locator("[name=start]").fill(values.start);
          for (const days of [30, 14, 7]) {
            await form.getByRole("button", { name: days + " ngày", exact: true }).click();
            assert.equal(await form.locator("[name=end]").inputValue(), "2027-01-" + String(days).padStart(2, "0"));
          }
          assert.equal(await form.locator("[name=channel]").inputValue(), "TikTok");
          assert.equal(await form.locator("[name=goal]").inputValue(), "Lượt xem");
        } else assert.equal(await form.locator("[name=ads]").inputValue(), "10000");
      }
      if (room === "sales") {
        await form.getByText("Tư vấn theo nhu cầu và xử lý từ chối").click();
        await form.getByLabel("Chọn băn khoăn").selectOption("returns");
        await form.locator("[name=answer]").fill("Giữ lời tư vấn");
        await form.getByText("Điền tình huống vào ô trống").click();
        assert.match(await form.locator("[name=question]").inputValue(), /Tai nghe/);
        assert.equal(await form.locator("[name=answer]").inputValue(), "Giữ lời tư vấn");
        assert.match(await form.locator("[name=reply]").inputValue(), /đổi trả/);
      }
      if (["strategy", "sales", "content"].includes(room)) {
        await form.getByText("Soạn theo mẫu").click();
        await form.getByText("Điền vào ô trống").click();
        assert.ok(await form.locator("textarea").first().inputValue());
      }
      if (room === "finance") {
        await form.getByLabel("Dự báo lợi nhuận và dòng tiền").check();
        assert.equal(await form.locator("[name=price]").inputValue(), "320000");
        await form.locator("[name=mode]").selectOption("Tiếp thị liên kết");
        assert.equal(await form.locator("[name=cost]").count(), 0);
      }
      for (const [name, value] of Object.entries(values)) {
        const field = form.locator("[name=" + name + "]");
        if (await field.evaluate((el) => el.tagName === "SELECT"))
          await field.selectOption(value);
        else await field.fill(value);
      }
      await form.getByText("Lưu hồ sơ", { exact: true }).click();
      await client.getByText("Đã lưu thay đổi.", { exact: true }).waitFor();
      await client.reload();
      if (room === "finance") {
        const forecast = client.getByRole("region", { name: "Dự báo tài chính" });
        await forecast.getByText("Dự toán cố định · 15.000 đ").waitFor();
        await forecast.getByText("185.000 đ", { exact: true }).waitFor();
        await forecast.getByText("Thiếu vốn tạm thời · 355.000 đ").waitFor();
        await forecast.getByText("Cuối kỳ · 285.000 đ").waitFor();
        const ledger = client.getByRole("region", { name: "Sổ thu chi và công nợ" });
        const record = async (label, amount, detail) => {
          const panel = ledger.locator("details").filter({ has: client.getByText(label, { exact: true }) });
          await panel.locator("summary").click();
          await panel.locator("[name=amount]").fill(amount);
          if (label === "Phải trả") await panel.locator("[name=due]").fill("2099-01-01");
          await panel.locator("[name=detail]").fill(detail);
          await panel.locator("[name=confirm]").check();
          await panel.getByText("Xác nhận ghi sổ").click();
          await ledger.getByText(detail, { exact: true }).waitFor();
        };
        await record("Phải trả", "90000", "Chi phí thử nghiệm");
        await record("Thanh toán công nợ", "30000", "Thanh toán thử nghiệm");
        await client.reload();
        await ledger.getByText("Còn nợ · 60.000 đ").waitFor();
        await ledger.getByText("Chi phí thực tế · 90.000 đ").waitFor();
        await ledger.getByText("Dự báo 455.000 đ · Chênh lệch -365.000 đ").waitFor();
        await forecast.getByText("Cuối kỳ · 285.000 đ").waitFor();
      }
      const first = Object.keys(values)[0];
      assert.equal(
        await form.locator("[name=" + first + "]").inputValue(),
        values[first],
      );
      if (room === "analysis") {
        await client.getByText("Tự chấm · 12/15").first().waitFor();
        assert.match(await form.locator("[name=audience]").inputValue(), /Khách thử/);
        assert.match(await form.locator("[name=approach]").inputValue(), /Khảo sát/);
        await form.getByText("Báo cáo phân tích chuyên sâu").click();
      }
      if (room === "strategy") {
        await form.getByText("Chọn kênh và cách đo hiệu quả").click();
        assert.match(await form.locator("[name=approach]").inputValue(), /Khảo sát/);
        await client.getByText("Lập dự toán", { exact: true }).first().waitFor();
      }
      if (room === "campaign" || room === "calendar") {
        await client.getByText("Lịch sản xuất gợi ý · 7 ngày").waitFor();
        await client.getByText("2027-01-01 · 1.429 đ").waitFor();
      }
      if (room === "campaign") {
        const panel = client.locator("details").filter({ hasText: "Soạn nội dung ngày 2027-01-01" });
        await panel.locator("summary").click();
        assert.equal(await panel.locator("a[download]").count(), 0);
        await panel.getByText("Lưu phiên bản").click();
        await client.getByText("Bài chờ duyệt (1)").waitFor();
        await panel.getByText("Yêu cầu chỉnh sửa").click();
        await panel.getByText("Bản 1 · Cần chỉnh sửa").waitFor();
        await panel.getByLabel("Tiêu đề").fill("Bản chỉnh sửa");
        assert.equal(await panel.locator("a[download]").count(), 0);
        await panel.getByText("Lưu phiên bản").click();
        await panel.getByText("Duyệt bản này").click();
        await panel.getByText("Bản 2 · Đã duyệt").waitFor();
        await client.reload();
        await panel.locator("summary").click();
        await panel.getByText("Bản 2 · Đã duyệt").waitFor();
        await client.getByText("Kho nội dung · 2 phiên bản").waitFor();
        const [file] = await Promise.all([
          client.waitForEvent("download"),
          panel.getByRole("link", { name: "Tải bản đã duyệt" }).click(),
        ]);
        assert.equal(file.suggestedFilename(), "noi-dung-2027-01-01-v2.txt");
        assert.match(await readFile(await file.path(), "utf8"), /Bản chỉnh sửa/);
        assert.equal(await client.getByText("Soạn nội dung ngày 2027-01-07").count(), 0);
        await client.getByText(/Lên lịch · TikTok · Bản chỉnh sửa/).click();
        await client.getByLabel("Ngày đăng", { exact: true }).fill("2027-01-03");
        await client.getByLabel("Giờ đăng", { exact: true }).fill("09:30");
        await client.getByText("Lưu lịch đăng", { exact: true }).click();
        await client.getByText("2027-01-03 · 09:30 · TikTok · Đã lên lịch").waitFor();
        await client.reload();
        await client.getByText("Đánh dấu đã đăng").click();
        await client.getByText("2027-01-03 · 09:30 · TikTok · Đã đăng").waitFor();
        await client.getByText("Nhập số liệu bài đăng").click();
        const metrics = client.locator("form:has([name=adRevenue])");
        for (const [key, value] of Object.entries({ views: "100", clicks: "20", orders: "2",
          ads: "100000", other: "200000", revenue: "600000", adRevenue: "400000" }))
          await metrics.locator("[name=" + key + "]").fill(value);
        await metrics.getByText("Lưu số liệu").click();
        await metrics.getByText("Đã lưu số liệu bài đăng.").waitFor();
        await client.reload();
        await client.getByText("Số liệu đã lưu", { exact: true }).click();
        assert.equal(await metrics.locator("[name=views]").inputValue(), "100");
        await metrics.locator("[name=ads]").fill("5000");
        await metrics.locator("[name=other]").fill("600000");
        await metrics.getByText("Lưu số liệu").click();
        await metrics.getByText("Đã lưu số liệu bài đăng.").waitFor();
        await client.getByText(/Lỗ 5.000 đ/).waitFor();
        await client.getByText("Rà soát ngân sách chiến dịch").click();
        const apply = form.getByText("Điền ngân sách đề xuất");
        await apply.waitFor();
        const ads = form.locator("[name=ads]");
        await ads.fill("8000");
        await apply.click();
        assert.equal(await ads.inputValue(), "8000");
        await ads.fill("10000");
        await apply.click();
        assert.equal(await ads.inputValue(), "5000");
        await client.reload();
        assert.equal(await ads.inputValue(), "10000");
        const staleReport = await client.context().newPage();
        await go(staleReport, "/office?m=director&id=" + id);
        await staleReport.getByText("Đề xuất · Tạm dừng chi quảng cáo").waitFor({ timeout: 7000 });
        await staleReport.locator("form:has([value=approve]) textarea").fill("Kiểm thử báo cáo cũ");
        const review = await client.context().newPage();
        await go(review, "/office?m=strategy&id=" + id);
        await review.getByText("Điền ngân sách đề xuất").click();
        await go(client, "/office?m=campaign&id=" + id);
        await client.getByText("Số liệu đã lưu", { exact: true }).click();
        await metrics.locator("[name=ads]").fill("100000");
        await metrics.locator("[name=other]").fill("200000");
        await metrics.getByText("Lưu số liệu").click();
        await metrics.getByText("Đã lưu số liệu bài đăng.").waitFor();
        await review.getByText("Lưu hồ sơ", { exact: true }).click();
        await review.getByText(/Hồ sơ đã thay đổi hoặc đang tạm dừng/).waitFor({ timeout: 7000 });
        await review.reload();
        assert.equal(await review.locator("form:has([name=room]) [name=ads]").inputValue(), "10000");
        await review.close();
        await staleReport.locator("[value=approve]").click();
        await staleReport.getByText(/Hồ sơ đã thay đổi hoặc đang tạm dừng/).waitFor({ timeout: 7000 });
        await staleReport.getByText("Đề xuất · Điều chỉnh").waitFor({ timeout: 7000 });
        assert.equal(await staleReport.getByText("Kiểm thử báo cáo cũ", { exact: true }).count(), 0);
        await staleReport.close();
      }
      if (room === "calendar") {
        const report = client.getByRole("region", { name: "Hiệu quả theo kênh" });
        await report.getByText("100,00%", { exact: true }).waitFor();
        await report.getByText("4,00×", { exact: true }).waitFor();
        const board = client.getByRole("region", { name: "Điều hành marketing" });
        await board.getByLabel("Chọn ngày trong tuần").fill("2027-01-03");
        await board.getByText("2027-01-03 09:30 · Đã đăng").waitFor();
        await board.getByText("Tiến 7 ngày").click();
        await board.getByText("2027-01-04 – 2027-01-10").waitFor();
        await board.getByText("Lùi 7 ngày").click();
        await board.getByText("Tiến độ đăng theo chiến dịch").click();
        await board.getByText("Đã đăng 1/1 bài").waitFor();
        await client.getByText("2027-01-03 · 09:30 · TikTok · Đã đăng").waitFor();
      }
      if (room === "campaign") assert.equal(await form.locator("[name=goal]").inputValue(), "Lượt xem");
      if (room === "sales") {
        await client.locator(".chat .reply").first().waitFor();
        await client.getByText("Thêm khách tiềm năng").click();
        await form.locator("[name=alias]").fill("Khách B");
        await form.locator("[name=need]").fill("Học trực tuyến");
        await form.locator("[name=status]").selectOption("Mới");
        await form.getByText("Lưu hồ sơ", { exact: true }).click();
        await client.getByText("Đã lưu thay đổi.", { exact: true }).waitFor();
        const log = client.locator("#contact-log");
        await log.getByText("Ghi nhận lần tư vấn", { exact: true }).click();
        await log.getByLabel("Kết quả trao đổi").selectOption("Quan tâm");
        await log.getByLabel("Ghi chú tư vấn").fill("Hỏi về tai nghe học trực tuyến");
        await log.getByText(/Dùng ngày gợi ý/).click();
        const nextDay = await log.getByLabel("Ngày hẹn mới").inputValue();
        assert.match(nextDay, /^\d{4}-\d{2}-\d{2}$/);
        await log.getByText("Lưu lần tư vấn").click();
        await log.getByText("Lịch sử tư vấn (1)").waitFor();
        await client.reload();
        await log.getByText("Lịch sử tư vấn (1)").click();
        await log.getByText("Hỏi về tai nghe học trực tuyến").waitFor();
        assert.equal(await form.locator("[name=next]").inputValue(), nextDay);
        await client.getByText("Mở kịch bản tư vấn").click();
        await form.locator("[name=answer]").waitFor();
        assert.equal(await form.locator("[name=answer]").inputValue(), "");
        const board = client.getByRole("region", { name: "Điều hành bán hàng" });
        await board.getByText("Danh sách khách (2)").waitFor();
        await board.getByLabel("Lọc hồ sơ").selectOption("Nóng");
        await board.getByText("Khách B · Nóng").waitFor();
        await board.getByText("Danh sách khách (1)").waitFor();
        await board.getByLabel("Lọc hồ sơ").selectOption("");
        await board.getByRole("searchbox").fill("khách thử");
        await board.getByText("Khách thử · Chưa phân loại").waitFor();
        await board.getByText("Danh sách khách (1)").waitFor();
        await board.getByText("Chuyển sang Khách thử").click();
        await form.locator("[name=alias]").waitFor();
        assert.equal(await form.locator("[name=alias]").inputValue(), "Khách thử");
        await log.getByText("Chưa ghi nhận lần tư vấn nào.").waitFor();
        await client.getByText("Mở kịch bản tư vấn").click();
        await form.locator("[name=answer]").waitFor();
        assert.equal(await form.locator("[name=answer]").inputValue(), values.answer);
        const quotes = client.getByRole("region", { name: "Đơn dự kiến" });
        await quotes.getByText("Lập đơn dự kiến").click();
        for (const [field, value] of Object.entries({ orders: "2", cost: "200000", rate: "5", other: "10000", ads: "8000" }))
          await quotes.locator("[name=" + field + "]").fill(value);
        await quotes.getByText("Lợi nhuận dự kiến 180.000 đ").waitFor();
        await quotes.getByText("Trình đơn dự kiến").click();
        await quotes.getByText("Khách thử · Chờ duyệt").waitFor();
      }
      for (const width of [360, 390, 768, 1024, 1440]) {
        await client.setViewportSize({ width, height: 844 });
        await fits(client);
        await client.locator(".theme").click();
        await fits(client);
        if (
          screens &&
          width === 390 &&
          ["analysis", "sales", "campaign"].includes(room)
        ) {
          await client.screenshot({
            path: screens + "/" + room + "-mobile.png",
            fullPage: true,
            style: ".dock{position:static!important}",
          });
        }
      }
    }
    await go(client, "/office?m=director&id=" + id);
    if (i === 0) await coordination.getByText("Đã nộp 1/1 phiếu được giao").waitFor();
    if (i === 0) {
      await evening.locator("summary").click();
      await evening.getByText(/Nộp đúng hạn 1 · Nộp trễ 0/).waitFor();
      await evening.getByText(/Còn tồn 0 · Đến hạn ngày mai 0/).waitFor();
      await performancePanel.locator("summary").click();
      await performancePanel.getByText(/Đúng hạn 1\/1 · Nộp trễ 0/).waitFor();
    }
    if (i === 0) await morning.getByText(/Chưa có việc ưu tiên/).waitFor();
    if (i === 3) {
      const dashboard = client.getByRole("region", { name: "Điều hành kinh doanh" });
      await dashboard.getByText("0%", { exact: true }).first().waitFor();
      await dashboard.getByText("Chi tiết theo sản phẩm (1)").click();
      await dashboard.getByRole("link", { name: /Chờ duyệt 1 đơn/ }).click();
      const quotes = client.getByRole("region", { name: "Đơn dự kiến" });
      await quotes.getByText("Lợi nhuận dự kiến 180.000 đ").waitFor();
      assert.equal(await client.locator("[value=approve]").count(), 0);
      await quotes.getByLabel("Nhận xét đơn dự kiến").fill("Đã đối chiếu chi phí");
      await quotes.getByText("Duyệt đơn dự kiến", { exact: true }).click();
      await quotes.getByText("Khách thử · Đã duyệt dự kiến").waitFor();
      await client.reload();
      await quotes.getByText("Ý kiến Giám đốc · Đã đối chiếu chi phí").waitFor();
      for (const value of ["50%", "640.000 đ", "460.000 đ", "180.000 đ"])
        await dashboard.getByText(value, { exact: true }).first().waitFor();
      await dashboard.getByText("Chi tiết theo sản phẩm (1)").click();
      await dashboard.getByRole("link", { name: /Đang bán hàng/ }).waitFor();
      for (const width of [360, 390, 768, 1024, 1440]) {
        await client.setViewportSize({ width, height: 844 });
        await fits(client);
        await client.locator(".theme").click();
        await fits(client);
      }
    }
    if (i === 2) {
      const financial = client.getByRole("region", { name: "Tài chính toàn văn phòng" });
      await financial.getByText("Vốn đầu kỳ tối thiểu · 30.000 đ").waitFor();
      for (const period of ["day", "week", "month"]) {
        await financial.getByLabel("Kỳ báo cáo").selectOption(period);
        await financial.getByText(/2 bản ghi trong kỳ/).waitFor();
      }
      await financial.getByLabel("Số dư đầu kỳ để kiểm tra (đồng)").fill("10000");
      await financial.getByText(/Thiếu tối đa 20.000 đ/).waitFor();
      const advice = financial.getByRole("region", { name: "Trợ lý tài chính" });
      await advice.getByText(/Lỗ trong kỳ 90.000 đ/).waitFor();
      await advice.getByText(/Cần bổ sung 20.000 đ/).waitFor();
      await advice.getByLabel("Ngưỡng tăng chi phí").selectOption("50");
      await advice.getByText(/Nhiệm vụ tăng chi đến ngưỡng/).click();
      await advice.getByText(/Chi phí mới 90.000 đ/).waitFor();
      await client.setViewportSize({ width: 360, height: 844 });
      await fits(client);
      await client.locator(".theme").click();
      await fits(client);
      await financial.getByText("Dòng tiền từng ngày có giao dịch").click();
      await financial.getByText("Số dư cuối ngày -20.000 đ").waitFor();
      await financial.getByText(/Khoản còn nợ, kể cả từ kỳ trước/).click();
      await financial.getByText("Phải trả · 60.000 đ").waitFor();
      await financial.getByLabel("Ngày trong kỳ").fill("2020-01-01");
      await financial.getByText(/0 bản ghi trong kỳ/).waitFor();
      await advice.getByText(/Chưa có giao dịch trong kỳ/).waitFor();
      assert.equal(await advice.getByText(/Cần bổ sung/).count(), 0);
      assert.equal(await financial.getByLabel("Số dư đầu kỳ để kiểm tra (đồng)").inputValue(), "");
      const summary = client.getByRole("region", { name: "Tổng kết marketing" });
      await summary.getByText("Đề xuất · Điều chỉnh").waitFor();
      await summary.getByText("300.000 đ", { exact: true }).waitFor();
      await client.setViewportSize({ width: 360, height: 844 });
      await fits(client);
      await client.locator(".theme").click();
      await fits(client);
    }

    await client
      .locator("form:has([value=approve]) textarea")
      .fill("Ghi chú kiểm thử " + i);
    await client.locator("[value=approve]").click();
    await client.getByText("Ghi chú kiểm thử " + i, { exact: true }).waitFor();
    if (i === 1) {
      const plan = client.getByRole("region", { name: "Kế hoạch hôm nay" });
      await plan.locator("summary").click();
      assert.ok(await plan.getByRole("button").isDisabled());
      await plan.locator('[name=pick][value=strategy]').check();
      await plan.locator('[name=pick][value=finance]').check();
      await plan.locator('[name=note-finance]').fill("Kiểm tra ngân sách hôm nay");
      await client.setViewportSize({ width: 360, height: 900 });
      await fits(client);
      await plan.getByText("Duyệt và giao cho 2 phòng").click();
      await coordination.getByText("Đã nộp 0/2 phiếu được giao").waitFor();
      await client.reload();
      await coordination.getByText("Kiểm tra ngân sách hôm nay").waitFor();
      assert.equal(await plan.locator('[name=pick][value=finance]').count(), 0);
      assert.equal(await plan.locator('[name=pick][value=content]').count(), 1);
    }
  }
  await client.locator("[value=approve]").waitFor({ state: "detached" });
  if (process.env.CHECK_DISCOVERY === "yes") {
    await client.route("https://salt.tikicdn.com/test.png", (route) =>
      route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><text x="10" y="40">Ảnh kiểm thử</text></svg>',
      }),
    );
    await client.setViewportSize({ width: 360, height: 900 });
    await go(client, "/office?m=source");
    await client.fill("[name=keyword]", "kiểm thử");
    await client.getByText("Tìm và xếp hạng", { exact: true }).click();
    await client.locator("#results").waitFor();
    await client.reload();
    await client.locator("#results").waitFor();
    await fits(client);
    if (screens)
      await client.screenshot({
        path: screens + "/hunt.png",
        fullPage: true,
        style: ".dock{position:static!important}",
      });
    const offer = client.locator("#offer-TK-37");
    const compare = client.locator(".compare");
    await compare.locator("summary").click();
    const first = compare.locator("tbody tr").first();
    assert.match(await first.innerText(), /TK-37/);
    for (const [order, code] of [["price", "38"], ["rating", "38"], ["sold", "37"]]) {
      await compare.locator("select").selectOption(order);
      assert.match(await first.innerText(), new RegExp("TK-" + code));
    }
    for (const width of [360, 1440]) {
      await client.setViewportSize({ width, height: 900 });
      await fits(client);
      await client.locator(".theme").click();
      await fits(client);
    }
    await client.setViewportSize({ width: 360, height: 900 });
    await first.locator("a").click();
    await client.waitForURL("**#offer-TK-37");
    const profit = offer.locator(".profit");
    await profit.locator("summary").click();
    assert.equal(await profit.getByLabel("Giá bán dự kiến").inputValue(), "300000");
    await profit.getByLabel("Giá vốn").fill("200000");
    await profit.getByLabel("Phí sàn").fill("10");
    await profit.getByLabel("Chi phí khác").fill("10000");
    await profit.getByLabel("Tổng quảng cáo").fill("150000");
    await profit.getByLabel("Số đơn").fill("4");
    await profit.getByText("90.000 ₫", { exact: true }).waitFor();
    await profit.getByText(/Cần ít nhất 3 đơn/).waitFor();
    await fits(client);
    await client.locator(".theme").click();
    await profit.getByLabel("Hình thức").selectOption("affiliate");
    await profit.getByLabel("Hoa hồng").fill("12,5");
    await profit.getByText("-40.000 ₫", { exact: true }).waitFor();
    await fits(client);
    await profit.getByText("Lưu phương án", { exact: true }).click();
    await profit.getByText("Đã lưu phương án").waitFor();
    await client.reload();
    await compare.locator("summary").click();
    await compare.locator("select").selectOption("profit");
    await first.getByText("-40.000 ₫", { exact: true }).waitFor();
    await compare.locator("select").selectOption("score");
    await first.getByText("Cơ hội · 0/100").waitFor();
    const score = offer.locator(".opportunity");
    await score.locator("summary").first().click();
    await score.getByText(/dự kiến lỗ/).waitFor();
    await fits(client);
    await profit.locator("summary").click();
    assert.equal(await profit.getByLabel("Hoa hồng").inputValue(), "12,5");
    await profit.getByLabel("Hoa hồng").fill("25");
    await profit.getByText("Đặt lại").click();
    assert.equal(await profit.getByLabel("Hoa hồng").inputValue(), "12,5");
    await profit.getByLabel("Hình thức").selectOption("sale");
    assert.equal(await profit.getByLabel("Giá vốn").inputValue(), "");
    await profit.getByLabel("Giá vốn").fill("200000");
    await profit.getByLabel("Phí sàn").fill("10");
    await profit.getByText("Lưu phương án", { exact: true }).click();
    await first.getByText("Cơ hội · 53/100").waitFor();
    await score.getByText(/Lợi nhuận 15\/40/).waitFor();
    await score.getByText("Cách tính điểm").click();
    await fits(client);
    await profit.locator("summary").click();
    await offer.getByText("Kiểm tra giá, ảnh và tồn kho").click();
    await client.getByText(/Đang chặn trình duyệt/).waitFor();
    await client.reload();
    await client.getByText(/Đang chặn trình duyệt/).waitFor();
    await compare.locator("summary").click();
    await compare.locator("select").selectOption("stock");
    assert.match(await first.innerText(), /TK-38/);
    await compare.locator("td").filter({ hasText: "Hết hàng" }).waitFor();
    await score.getByText("Điểm cơ hội · 0/100").waitFor();
    assert.equal(await offer.getByText("Chọn để duyệt").count(), 0);
    await offer.getByText("Kiểm tra giá, ảnh và tồn kho").click();
    await client.locator("small[role=status]").filter({ hasText: /Tiki báo còn hàng.*Giá khớp.*64×64/ }).waitFor();
    await client.reload();
    await client.getByText("Lịch sử kiểm tra (2)").waitFor();
    await score.getByText("Điểm cơ hội · 63/100").waitFor();
    await compare.locator("summary").click();
    await compare.locator("td").filter({ hasText: "Còn hàng" }).waitFor();
    await fits(client);
    await client.fill("[name=keyword]", "lỗi");
    await client.getByText("Tìm và xếp hạng", { exact: true }).click();
    await client.getByText(/Nguồn đang giới hạn/).waitFor();
    const director = client.locator("#recommendation");
    await client.getByText("Xem báo cáo tại Giám đốc AI →").click();
    await director.getByText("63/100").waitFor();
    await director.getByText("90.000 ₫", { exact: true }).waitFor();
    await director.getByText("Cơ sở đánh giá").click();
    await director.getByText(/Lợi nhuận 15\/40/).waitFor();
    await fits(client);
    await client.locator(".theme").click();
    await fits(client);
    const directorUrl = client.url();
    await director.getByText("Trình quản lý duyệt").click();
    await client.waitForURL("**/office?m=analysis&id=*");
    await client
      .locator("main")
      .getByText("Chờ duyệt", { exact: true })
      .first()
      .waitFor();
    assert.ok(
      await client.locator('a[href="https://tiki.vn/test-p37.html"]').count(),
    );
    const assistant = client.getByRole("region", { name: "Hỗ trợ phân tích sản phẩm" });
    await assistant.getByText("30.000 ₫", { exact: true }).waitFor();
    await assistant.getByText("Phân tích bằng AI cục bộ").click();
    await assistant.getByText(/Dữ liệu mô phỏng về nhu cầu/).waitFor();
    await assistant.getByText("Báo cáo phân tích chuyên sâu").click();
    await assistant.getByText("Điền các mục báo cáo còn trống").click();
    assert.match(await client.inputValue("[name=approach]"), /Thử nội dung so sánh/);
    assert.match(await client.inputValue("[name=weaknesses]"), /Chưa rõ độ bền/);
    await assistant.getByText("Điền điểm cần kiểm tra vào ô trống").click();
    assert.match(await client.inputValue("[name=risk]"), /Cần kiểm tra phí giao hàng/);
    assert.equal(await client.inputValue("[name=demand]"), "");
    await client.fill("[name=risk]", "Ghi chú tự nhập");
    await assistant.getByText("Điền điểm cần kiểm tra vào ô trống").click();
    assert.equal(await client.inputValue("[name=risk]"), "Ghi chú tự nhập");
    await fits(client);
    await go(client, "/office");
    await client.locator(".metrics a").last().click();
    const pending = client.locator("#pending a").filter({hasText:"Duyệt sản phẩm"});
    await pending.first().waitFor();
    const expected = new URL(directorUrl).searchParams.get("id");
    await client.locator('#pending a[href*="' + expected + '"]').click();
    await client.locator("#task-review").waitFor();
    assert.equal(new URL(client.url()).searchParams.get("id"), expected);
    await client.goto(directorUrl);
    await director.getByText("Sản phẩm đang chờ duyệt").waitFor();
    assert.equal(await director.getByText("Trình quản lý duyệt").count(), 0);
    await client.getByRole("button", { name: "Duyệt sản phẩm", exact: true }).waitFor();
    await client.getByText("Từ chối và yêu cầu tìm sản phẩm khác").click();
    const reason = "Chọn mẫu có giá thấp hơn";
    await client.fill("[name=reason]", reason);
    await fits(client);
    await client.getByText("Xác nhận từ chối", { exact: true }).click();
    await client.waitForURL("**/office?m=source&id=*#replacement");
    await client.reload();
    await client.locator("#replacement").getByText(reason).waitFor();
    assert.equal(await offer.getByText("Chọn để duyệt").count(), 0);
    await fits(client);
    await client.locator("#offer-TK-38").getByText("Chọn để duyệt").click();
    await client.waitForURL("**/office?m=analysis&id=*");
    await client.goto(directorUrl);
    await director.getByText(/TK-38/).waitFor();
    await client.getByText(reason, { exact: true }).waitFor();
    assert.equal(await client.getByText("Trình sản phẩm", { exact: false }).count() >= 2, true);
  }
  if (process.env.CHECK_DISCOVERY === "yes") {
    await client.route("**/fixture.svg", (route) =>
      route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><text x="10" y="40">Ảnh kiểm thử</text></svg>',
      }),
    );
    for (const [market, link] of [
      ["Shopee công khai", "https://shopee.vn/product/12/34"],
      ["Lazada", "https://www.lazada.vn/products/thu-i123-s432.html"],
    ]) {
      await go(client, "/office?m=source");
      const manual = client.locator("details").filter({ hasText: "Nhập thủ công từ Shopee" });
      await manual.locator("summary").click();
      await manual.locator("[name=name]").fill("Sản phẩm nhập tay");
      await manual.locator("[name=supplier]").fill("Nhà bán thử");
      await manual.locator("[name=price]").fill("150000");
      await manual.locator("[name=image]").fill(market === "Lazada"
        ? "https://vn.slatic.net/fixture.svg"
        : "https://down-vn.img.susercontent.com/fixture.svg");
      await manual.locator("[name=link]").fill("https://example.org/product/12/34");
      await manual.locator("button").click();
      await manual.getByRole("alert").waitFor();
      await fits(client);
      await manual.locator("[name=link]").fill(link + "?ref=tracking");
      await manual.locator("button").click();
      await client.waitForURL("**/office?m=source&id=*#source-sheet");
      await client.reload();
      const sheet = client.locator("#source-sheet");
      await sheet.getByText("Bản nháp", { exact: true }).waitFor();
      assert.equal(await sheet.locator("[name=link]").inputValue(), link);
      assert.equal(await sheet.locator("[name=price]").inputValue(), "150000");
      await fits(client);
      await go(client, "/office?m=source");
      await client.selectOption("[name=market]", market);
      await client.fill("[name=keyword]", "tai nghe");
      await client.fill("[name=ceiling]", "500000");
      await client.getByText("Tìm và xếp hạng", { exact: true }).click();
      await client.getByText(/Trang không trả dữ liệu/).waitFor();
      assert.equal(await client.inputValue("[name=market]"), market);
      assert.equal(await client.inputValue("[name=keyword]"), "tai nghe");
      assert.equal(await client.inputValue("[name=ceiling]"), "500000");
      await client.fill("[name=keyword]", "kiểm thử");
      await client.getByText("Tìm và xếp hạng", { exact: true }).click();
      await client.locator("#results").waitFor();
      await fits(client);
      await client.getByText("Chọn để duyệt").click();
      await client.waitForURL("**/office?m=analysis&id=*");
      await client.reload();
      await client
        .locator("main")
        .getByText("Chờ duyệt", { exact: true })
        .first()
        .waitFor();
      assert.ok(await client.locator('a[href="' + link + '"]').count());
    }
  }
  // Tái hiện văn phòng thử bổ sung đã dùng để chụp ảnh Owner 01B.
  const touch = await page();
  await touch.setViewportSize({ width: 390, height: 800 });
  await auth(touch, false, email(), "Nhóm tiếp thị và chăm sóc khách hàng thử nghiệm");
  const submit = touch.locator(".goal button");
  await touch.fill(".goal textarea", "Thử trạng thái đang gửi");
  await touch.route("**/office", async route => {
    if (route.request().method() === "POST")
      await new Promise(resolve => setTimeout(resolve, 1200));
    await route.continue();
  });
  await submit.click();
  await touch.locator(".goal [aria-busy=true]").waitFor();
  assert.ok(await submit.isDisabled());
  await touch.locator("#task-review").waitFor();
  await go(touch, "/office");
  assert.deepEqual(await touch.locator(".metrics a strong").allTextContents(), ["1", "0"]);
  await touch.context().close();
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
  await denied(mobile, "/office");
  await mobile.context().close();
  const refused = "/storefront?auth=login&error=invalid";
  await loginManager(client, manager, password, refused);
  const auditDb = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
  await auditDb.connect();
  try {
    const stale = await auditDb.query(
      "select 1 from studio.sessions s join studio.accounts a on a.id=s.account_id where a.email=$1",
      [manager],
    );
    assert.equal(stale.rowCount, 0, "Đăng nhập bị từ chối không để lại phiên");
  } finally {
    await auditDb.end();
  }
  await form.locator("select").selectOption("yes");
  await form.locator("[name=limit]").fill("0");
  await Promise.all([
    admin.waitForResponse(r => r.request().method() === "POST" && r.url().includes("/owner")),
    form.locator("button").click(),
  ]);
  await go(admin, "/owner?m=limits");
  assert.equal(await form.locator("[name=limit]").inputValue(), "0");
  assert.equal(await form.locator("select").inputValue(), "yes");
  await go(admin, "/owner?m=audit");
  await admin.getByText(/Mở quyền · Hạn mức 0/).first().waitFor();
  await go(admin, "/owner?m=accounts");
  await admin.getByText(manager).first().waitFor();
  await denied(client, "/office");
  await loginManager(client, manager, randomUUID(), refused);
  await loginManager(client, manager, password, "/office");
  await go(client, "/office?m=director");
  await go(client, "/office");
  await client.locator(".directorBox").getByText("Đã đạt hạn mức nhiệm vụ.").waitFor();
  assert.equal(await client.locator(".goal").count(), 0);
  await go(client, "/office?m=director");
  await client.fill("textarea[name=note]", "Vượt hạn mức");
  await client.click("[value=create]");
  await client.getByText("Đã đạt hạn mức nhiệm vụ.").waitFor();
  await admin.locator("header .mobile").click();
  await admin.getByTitle("Đăng xuất").click();
  await admin.waitForURL(base + "/storefront");
  await denied(admin, "/owner");
  await checkOfficeSwitch();
  const planner=await page();
  await auth(planner,false);
  await go(planner,"/office?m=director");
  const panel=planner.locator("#objectives");
  await panel.locator("[name=objective]").fill("Thiết kế website giới thiệu dịch vụ");
  const commands=["planGoal","approve","start","fixture","accept","pause","resume"];
  for(const [version,op] of commands.entries()){
    await panel.locator("button[value="+op+"]").click();
    await panel.locator("article > form [name=version][value='"+version+"']").waitFor({state:"attached"});
  }
  await planner.reload();
  await panel.getByText(/Đầu vào đã duyệt v3/).waitFor();
  assert.equal(await panel.locator("li").count(),8);
  assert.equal(await panel.getByText(/nguồn hàng/).count(),0);
  for(const width of [360,390,768,1024,1440]){
    await planner.setViewportSize({width,height:844});
    assert.ok(await planner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Kế hoạch ở "+width);
  }
  await go(planner,"/office");
  await planner.locator(".goal textarea").fill("Tìm sản phẩm Affiliate và lập kế hoạch Marketing");
  await planner.locator(".goal button").click();
  await panel.locator("article").filter({hasText:"Kinh doanh"}).getByText(/Danh sách nguồn hàng/).waitFor();
  await go(planner,"/office?m=tasks");
  await planner.locator("#pending a").filter({hasText:"Affiliate"}).click();
  await planner.waitForURL(/director#goal-/);
  const anchor=new URL(planner.url()).hash;
  await panel.locator(anchor+" [value=approve]").waitFor();
  const assigned = panel.locator(anchor);
  await assigned.locator("[value=approve]").click();
  const execution = assigned.locator("details").filter({has: planner.locator("[name=execute]")});
  await execution.locator("summary").click();
  await execution.locator("[name=origin]").selectOption("fixture");
  await execution.locator("[name=payload]").fill(JSON.stringify({
    source:"Phòng thử", asOf:"2026-01-05", mode:"Affiliate", audience:"Sinh viên",
    products:[{name:"Bút",supplier:"Xưởng thử",price:100000,rate:10,terms:"Sau đối soát",other:2000}],
    orders:10, ads:16000,
  }));
  await execution.locator("[value=run]").click();
  await assigned.getByText(/bình quân 100000/).waitFor();
  await planner.reload();
  await assigned.locator("[value=accept]").click();
  await assigned.getByText(/draft.market · Đã duyệt/).waitFor();
  if (!(await execution.evaluate(x=>x.open))) await execution.locator("summary").click();
  await execution.locator("[value=auto]").click();
  await assigned.locator("[value=off]").waitFor();
  const nextURL = planner.url();
  const context = planner.context();
  await planner.close();
  const workerURL=new URL(process.env.DATABASE_URL);
  workerURL.username="studio_runner";
  workerURL.password=randomUUID();
  const labDB = new Client({connectionString:process.env.ADMIN_DATABASE_URL});
  await labDB.connect();
  try{
    await labDB.query("alter role studio_runner password '"+workerURL.password+"'");
  }finally{await labDB.end()}
  await promisify(execFile)(process.execPath,["worker.mjs","--once"],{env:{
    PATH:process.env.PATH,LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH,WORKER_DATABASE_URL:workerURL.href
  }});
  const reopened=await context.newPage();
  await reopened.goto(nextURL);
  const resultCard=reopened.locator(anchor);
  await resultCard.getByText(/draft.source · Đã kiểm tra cấu trúc/).waitFor();
  await resultCard.locator("[value=off]").click();
  await resultCard.locator("[value=off]").waitFor({state:"detached"});
  await resultCard.locator("[name=runState]").selectOption("approved");
  await resultCard.getByText("Lọc lịch sử").click();
  await reopened.waitForURL(/runState=approved/);
  await resultCard.getByText(/draft.market · Đã duyệt/).waitFor();
  assert.equal(await resultCard.getByText(/draft.source · Đã kiểm tra/).count(),0);
  // Independent accounts are not needed. Each device signs in with its own cookie.
  const desk = await page(), phone = await page(), shared = email();
  await desk.setViewportSize({width:1440,height:900});
  await auth(desk,false,shared);
  await loginManager(phone,shared,password,"/office");
  await go(desk,"/office?m=director");
  await desk.locator("#objectives [name=objective]").fill("Tìm sản phẩm Affiliate cho sinh viên");
  await desk.locator("#objectives [value=planGoal]").click();
  const current = p => p.locator("#objectives article").filter({hasText:"Affiliate"});
  await current(desk).locator("[value=approve]").waitFor();
  await go(phone,"/office?m=director");
  const mobileGoal=current(phone);
  await mobileGoal.locator("[value=approve]").click();
  await mobileGoal.locator("details").filter({has:phone.locator("[name=payload]")}).locator("summary").click();
  await mobileGoal.locator("[name=origin]").selectOption("fixture");
  await mobileGoal.locator("[name=payload]").fill(JSON.stringify({
    source:"Thử đồng bộ",asOf:"2026-06-05",mode:"Affiliate",audience:"Sinh viên",
    products:[{name:"Bút",supplier:"Xưởng thử",price:100000,rate:10,terms:"Sau đối soát",other:2000}],
    orders:10,ads:16000,
  }));
  await mobileGoal.locator("[value=auto]").click();
  await mobileGoal.locator("[value=off]").waitFor();
  for(const kind of ["market","source","analysis","strategy","content","calendar"]){
    await promisify(execFile)(process.execPath,["worker.mjs","--once"],{env:{
      PATH:process.env.PATH,LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH,WORKER_DATABASE_URL:workerURL.href
    }});
    await desk.reload();
    await current(desk).getByText("draft."+kind+" · Đã kiểm tra cấu trúc",{exact:false}).waitFor();
    await phone.reload();
    await mobileGoal.locator("[value=accept]").click();
    await mobileGoal.getByText("draft."+kind+" · Đã duyệt").waitFor();
  }
  await mobileGoal.locator("[value=off]").click();
  await mobileGoal.locator("[value=off]").waitFor({state:"detached"});
  await desk.reload();
  const history=current(desk);
  await history.getByText("Trang sau",{exact:true}).click();
  await history.getByText("draft.market · Đã duyệt").waitFor();
  await history.getByText("Trang trước",{exact:true}).click();
  await history.getByText("draft.calendar · Đã duyệt").waitFor();
  await history.locator("[name=step]").selectOption({index:1});
  await history.locator("[name=since]").fill("2020-01-01");
  await history.locator("[name=runState]").selectOption("approved");
  await history.getByText("Lọc lịch sử").click();
  await history.getByText("draft.market · Đã duyệt").waitFor();
  assert.equal(await history.getByText("draft.calendar · Đã duyệt").count(),0);
  await priceFlow(desk,go);
  await signalFlow(desk,go,"Gia dụng mẫu","Máy xay;index;Mẫu thử;VN 01;2025-01-01;1,2,3,4,5,6,7,8,9,10,11,12,13,14");
  console.log("02E · 2 context, 6 lượt có duyệt, phân trang, lọc ngày, bước và trạng thái");
  console.log("Kế hoạch website, chuyển giao, tải lại, điều hướng Affiliate và liên kết duyệt");
  assert.deepEqual(errors, []);
  console.log(
    "Đạt 3 giao diện × 5 kích thước × 2 chế độ, 28 mục chính, 2 tab, 11 phiếu sau tải lại, quy trình, thu hồi và chặn truy cập",
  );
} finally {
  await browser.close();
  if (errors.length) console.error(errors);
}
