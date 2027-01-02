"use server";
import { manages } from "./permissions";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withInference, transaction, type Task } from "./db";
import { discover, request, manualSource } from "./discovery";
import { money, parseSheet } from "./rooms";

function ref(form: FormData) {
  return {
    id: z.uuid().parse(form.get("id")),
    version: z.coerce.number().int().nonnegative().parse(form.get("version")),
  };
}
export async function scan(_previous: string, form: FormData): Promise<string> {
  const parsed = request.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "badQuery";
  const input = parsed.data;
  const target = form.has("id") ? ref(form) : null;
  const back = "/office?m=source" + (target ? "&id=" + target.id : "");
  const office = await transaction(async (db, u) => {
    if (!u?.office_id || u.office_id !== form.get("scope") || !u.permissions.includes("tools.use") || !manages(u)) return null;
    if (
      target &&
      !(
        await db.query(
          "select id from studio.visible_tasks() where not directed and id=$1 and version=$2 and stage=0 and not paused",
          [target.id, target.version],
        )
      ).rowCount
    )
      return null;
    return u.office_id;
  });
  if (!office) redirect(back + "&status=stale");
  // Don't keep a database connection open while waiting for the marketplace.
  const report = await discover(input, office).catch((e) =>
    [
      "limited",
      "unpaired",
      "invalidSource",
      "keywordRequired",
      "noStructuredData",
      "denied",
      "redirected",
      "tooLarge",
    ].includes(e.message)
      ? String(e.message)
      : "offline",
  );
  if (typeof report === "string") return report;
  if (!target && !report.items.length) return "noMatches";
  const result = await transaction(async (db, u) => {
    if (u?.office_id !== office || !manages(u)) throw Error();
    const id =
      target?.id ??
      (
        await db.query("select studio.task_action('create',null,null,$1) id", [
          input.market + " · " + (input.keyword || "Khám phá bán chạy"),
        ])
      ).rows[0].id;
    await db.query("select studio.record_scan($1,$2,$3)", [
      id,
      target?.version ?? 0,
      report,
    ]);
    return String(id);
  }).catch((e) => (e.message === "quota" ? "quota" : "stale"));
  if (!z.uuid().safeParse(result).success) redirect(back + "&status=" + result);
  redirect("/office?m=source&id=" + result + "#results");
}
export async function nominate(form: FormData) {
  const { id, version } = ref(form);
  const ok = await transaction(async (db, u) => {
    if (!manages(u)) throw Error();
    const t = (
      await db.query<Task>(
        "select discovery from studio.visible_tasks() where not directed and id=$1 and version=$2 and stage=0 and not paused",
        [id, version],
      )
    ).rows[0];
    const item = t?.discovery?.items.find((c) => c.code === form.get("code"));
    if (!item || !t.discovery) throw Error();
    const { name, price, image, link, supplier, code } = item;
    await db.query("select studio.save_sheet($1,$2,'source',$3)", [
      id,
      version,
      { name, price, image, link, supplier, code },
    ]);
    await db.query("select studio.task_action('approve',$1,$2,$3)", [
      id,
      version + 1,
      "Trình duyệt " + code + " · " + name + " · " + money(Number(price)),
    ]);
    return "ok";
  }).catch((e) => ["soldOut", "replacement"].includes(e.message) ? String(e.message) : "stale");
  redirect(ok === "ok" ? "/office?m=analysis&id=" + id
    : "/office?m=source&id=" + id + "&status=" + ok);
}

import { generate, localModel, templates } from "./drafting";
export async function draft(
  taskId: string,
  version: number,
  moduleName: string,
  ai: boolean,
) {
  const room = z.enum(["strategy", "content", "sales"]).parse(moduleName);
  const current = await transaction(async (db, user) => {
    if (!manages(user) || !user?.permissions.includes("tools.use")) return;
    return (
      await db.query<Task>(
        "select dossier from studio.visible_tasks() where not directed and id=$1 and version=$2 and stage=$3 and not paused",
        [
          z.uuid().parse(taskId),
          z.number().int().parse(version),
          room === "sales" ? 3 : 2,
        ],
      )
    ).rows[0];
  });
  const source = current?.dossier.source;
  if (!source) return null;
  if (!ai) return templates(room, source, current?.dossier.market?.segment);
  const model = localModel();
  if (!model) return null;
  return withInference(()=>generate(room, source, model)).catch(() => null);
}

export async function importSource(_previous: string, form: FormData) {
  let source;
  try {
    source = manualSource(parseSheet("source", form));
  } catch {
    return "Kiểm tra liên kết đầy đủ của sản phẩm, ảnh HTTPS từ cùng sàn và giá nguyên dương.";
  }
  const id = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    if (form.get("scope") !== user?.office_id) throw Error();
    const title = "Nhập tay · " + source.code + " · " + source.name;
    const result = await db.query("select studio.task_action('create',null,null,$1) id", [title]);
    const task = result.rows[0].id;
    await db.query("select studio.save_sheet($1,0,'source',$2)", [task, source]);
    return String(task);
  }).catch((error) => error.message === "quota" ? "quota" : null);
  if (id === "quota") return "Văn phòng đã hết hạn mức nhiệm vụ.";
  if (!id) return "Không thể tạo nhiệm vụ. Kiểm tra quyền quản lý.";
  redirect("/office?m=source&id=" + id + "#source-sheet");
}

import { verifySavedTiki } from "../scripts/verify.mjs";

export async function checkTiki(id: string, version: number, code: string) {
  const item = await transaction(async (db, user) => {
    if (!manages(user) || !user?.permissions.includes("tools.use")) return;
    const result = await db.query<Task>(
      "select discovery from studio.visible_tasks() where not directed and id=$1 and version=$2 and stage=0 and not paused",
      [z.uuid().parse(id), z.number().int().nonnegative().parse(version)],
    );
    const report = result.rows[0]?.discovery;
    if (report?.market === "Tiki")
      return report.items.find((entry) => entry.code === code);
  });
  const stale = "Nhiệm vụ đã thay đổi hoặc bạn không có quyền. Hãy tải lại.";
  if (!item) return stale;
  const result = await verifySavedTiki(item);
  const stock = result.soldOut ? "sold" : result.available ? "available" : "unknown";
  const message = result.ok
    ? (result.available ? "Tiki báo còn hàng" : "Chưa xác nhận tồn kho") +
      " · Giá khớp " + money(Number(item.price)) + " · Ảnh " + result.size
    : result.phase + " · " + result.error;
  const saved = await transaction(async (db) => {
    await db.query("select studio.record_tiki_check($1,$2,$3,$4,$5)", [
      id, version, code, stock, message,
    ]);
    return true;
  }).catch(() => false);
  if (!saved) return "Chưa lưu được kết quả. Hãy tải lại và kiểm tra lại.";
  revalidatePath("/office");
  return "";
}

import { estimate } from "./profit";

const planFields = z.strictObject({
  affiliate: z.boolean(),
  price: z.string().max(12),
  cost: z.string().max(12),
  rate: z.string().max(6),
  other: z.string().max(12),
  ads: z.string().max(12),
  orders: z.string().max(6),
});

export async function savePlan(id: string, version: number, code: string, input: unknown) {
  const parsed = planFields.safeParse(input);
  if (!parsed.success || !estimate(parsed.data)) return "Kiểm tra lại số liệu.";
  const scenario = parsed.data;
  if (scenario.affiliate) scenario.cost = "";
  const saved = await transaction(async (db, user) => {
    if (!manages(user) || !user?.permissions.includes("finance.write")) return false;
    await db.query("select studio.save_plan($1,$2,$3,$4)", [
      z.uuid().parse(id), z.number().int().nonnegative().parse(version),
      z.string().min(1).max(80).parse(code), scenario,
    ]);
    return true;
  }).catch(() => false);
  if (!saved) return "Chưa lưu được. Kiểm tra quyền hoặc tải lại nhiệm vụ.";
  revalidatePath("/office");
  return "";
}

import { analysisFacts, analyzeLocal } from "./product-analysis";

export async function analyzeProduct(id: string, version: number) {
  const model = localModel();
  if (!model) return null;
  const facts = await transaction(async (db, user) => {
    if (!manages(user) || !user?.permissions.includes("tools.use")) return null;
    const { rows } = await db.query<Task>(
      "select discovery, history, plans, dossier from studio.visible_tasks() where not directed and id=$1 and version=$2 and stage=1 and not paused",
      [z.uuid().parse(id), z.number().int().nonnegative().parse(version)],
    );
    return rows[0] ? analysisFacts(rows[0]) : null;
  });
  if (!facts) return null;
  return withInference(()=>analyzeLocal(facts, model)).catch(() => null);
}
