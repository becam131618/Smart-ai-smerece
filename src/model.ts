import { failureKinds } from "./sourceFailure";
import { identify as identifyListing } from "./marketIdentity";
import { adProfiles } from "./adProfiles";
import { auditLink } from "./linkAudit";
import { expense } from "./finance";
import { salesPeriod } from "./marketEvidence";
import { customer, order, campaignCode } from "./business";
import { research } from "./research";
import { z } from "zod";
export const roles = [
  "Giám đốc điều hành",
  "Nghiên cứu thị trường",
  "Quản lý sản phẩm",
  "Sản xuất nội dung",
  "Marketing",
  "Bán hàng và CSKH",
  "Phân tích kinh doanh",
];
export const services = ["Mô hình AI", "Sàn thương mại", "Mạng xã hội"];
const required = z.string().trim().min(1);
export const publicHttps = z.url({ protocol: /^https$/ }).pipe(
  z.string().refine((value) => {
    const url = new URL(value);
    return !url.username && !url.password;
  }),
);
const url = z.union([z.literal(""), publicHttps]);
export const affiliate = z.object({
  url: url.refine(Boolean),
  rate: z.number().min(0).max(100),
  network: required,
});
export const photoSource = z.union([
  z
    .string()
    .max(900000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/),
  z.string().max(4096).pipe(url.refine(Boolean)),
]);
export const product = z.object({
  code: required.regex(/^[A-Z0-9_-]+$/),
  name: required,
  category: required,
  price: z.number().int().positive(),
  url,
  affiliate: affiliate.optional(),
  photo: photoSource.optional(),
  research: research.optional(),
  supplierCode: required.regex(/^[A-Z0-9_-]+$/).optional(),
  seller: required.max(200).optional(),
  sourceUpdatedAt: z.iso.datetime({ offset: true }).optional(),
  weeklySales: salesPeriod.optional(),
  shopeeInfo: z
    .object({
      source: z.enum([
        "Trang đã lưu",
        "Nội dung đã dán",
        "Trang công khai",
        "Tệp Shopee",
        "URL Shopee",
        "API Shopee",
        "Mốc đã lưu",
      ]),
      checked: z.number().int().nonnegative().max(253402300799999),
      ends: z.number().int().positive().max(253402300799999).optional(),
      rating: z.number().positive().max(5).optional(),
      sold: z.number().int().nonnegative().optional(),
    })
    .optional(),
  feedCommission: z.number().min(0).max(100).optional(),
  origin: z.enum(["Mẫu", "Tự nhập", "Danh mục"]).optional(),
});
export type Product = z.infer<typeof product>;
export const stages = ["Chờ xử lý", "Đang làm", "Hoàn thành"] as const;
export const proposalSchema = product
  .pick({
    code: true,
    name: true,
    category: true,
    price: true,
    seller: true,
    sourceUpdatedAt: true,
  })
  .extend({
    url: publicHttps,
    photo: publicHttps,
    weeklySales: salesPeriod,
    feedCommission: z.number().positive().max(100),
    max: z.number().int().positive(),
    rating: z.number().positive().max(5).optional(),
    ends: z.number().int().positive().optional(),
    checked: z.number().int().nonnegative().max(253402300799999),
  })
  .refine((p) => p.max >= p.price);
export type Proposal = z.infer<typeof proposalSchema>;
const task = z.object({
  publicListing: product
    .pick({ code: true, name: true, category: true, price: true })
    .extend({ url: publicHttps, photo: publicHttps })
    .refine((p) => {
      try {
        const id = identifyListing(p.url);
        return ["Shopee", "Lazada"].includes(id.market) && id.code === p.code;
      } catch {
        return false;
      }
    })
    .optional(),
  proposal: proposalSchema.optional(),
  approvedStock: product
    .pick({ code: true, name: true, seller: true })
    .optional(),
  campaignId: required.optional(),
  id: required,
  title: required,
  agent: z.number().int().min(0).max(6),
  stage: z.enum(stages),
  result: z.string(),
  review: z.enum(["Chờ duyệt", "Đã duyệt", "Từ chối"]).optional(),
  time: required,
});
export type Task = z.infer<typeof task>;
const agent = z.object({
  name: required,
  permission: required,
  active: z.boolean(),
  history: z.array(z.string()),
});
export const formats = [
  "Bài Facebook",
  "Kịch bản TikTok",
  "Quảng cáo",
  "YouTube Shorts",
  "Tư vấn khách hàng",
  "Câu lệnh tạo ảnh",
  "Câu lệnh tạo video",
] as const;
const draft = z.object({
  packId: required.optional(),
  campaign: z
    .object({
      id: required,
      start: z.number().int().min(0).max(253402000000000),
    })
    .optional(),
  id: required,
  code: required,
  name: required,
  category: required,
  price: z.number().int().positive(),
  link: url,
  affiliate: z.boolean(),
  sample: z.boolean(),
  format: z.enum(formats),
  body: required,
  approved: z.boolean(),
  updated: z.number().int().nonnegative(),
});
export type Draft = z.infer<typeof draft>;
export const channels = [
  "Facebook",
  "TikTok",
  "Instagram",
  "Zalo",
  "YouTube Shorts",
] as const;
const timestamp = z.number().int().min(0).max(253402300799999);
const scheduleCheck = z
  .object({
    code: required,
    url: publicHttps,
    checked: timestamp,
    archive: z.boolean(),
    stock: z.enum(["out", "in", "unknown"]),
    price: z.number().int().positive().optional(),
    until: timestamp.optional(),
  })
  .refine((v) => v.stock === "out" || v.price !== undefined);
export type ScheduleCheck = z.infer<typeof scheduleCheck>;
const post = z.object({
  id: required,
  channel: z.enum(channels),
  at: timestamp,
  source: draft,
  approved: z.boolean(),
  completed: timestamp.optional(),
  mode: z.enum(["Thủ công", "Tự động"]).optional(),
});
export type Post = z.infer<typeof post>;
export const teamProduct = product.omit({ photo: true });
const instruction = z
  .string()
  .trim()
  .max(200)
  .refine((value) => !/(?:https?:|www\.)/i.test(value));
export const teamBrief = z.object({
  campaignCode: campaignCode.optional(),
  audience: instruction,
  highlight: instruction,
  budget: z.number().int().nonnegative().max(1000000000),
});
export type TeamBrief = z.infer<typeof teamBrief>;
const team = z.object({
  brief: teamBrief.optional(),
  product: teamProduct,
  tasks: z.array(required).min(1).max(7),
  drafts: z.array(required).max(2),
  feedback: z.string().optional(),
});
export type Team = z.infer<typeof team>;
export const schema = z
  .object({
    version: z.literal(1),
    brand: z
      .object({
        name: z.string().trim().min(1).max(80),
        category: required,
        demo: z.boolean(),
        plan: z
          .object({
            start: z.iso.date(),
            done: z
              .array(z.number().int().min(1).max(30))
              .max(30)
              .refine((a) => new Set(a).size === a.length),
          })
          .optional(),
      })
      .nullable()
      .default(null),
    dark: z.boolean(),
    products: z.array(product),
    teams: z.array(team).default([]),
    commands: z
      .array(
        z.object({
          query: required,
          code: required,
          name: required,
          time: required,
          tasks: z.array(required),
        }),
      )
      .default([]),
    customers: z.array(customer).default([]),
    adProfiles: adProfiles.default([]),
    campaignPlans: z
      .array(
        z.object({
          code: campaignCode,
          budget: z.number().int().min(0).max(1e9),
          id: required,
          product: required,
        }),
      )
      .refine(
        (plans) =>
          new Set(plans.map((p) => p.code)).size === plans.length &&
          new Set(plans.map((p) => p.id)).size === plans.length,
      )
      .default([]),
    expenses: z.array(expense).default([]),
    orders: z.array(order).default([]),
    scheduleFailures: z
      .array(
        z.object({
          code: required,
          url: publicHttps,
          at: timestamp,
          reason: z.enum(failureKinds).optional(),
        }),
      )
      .default([]),
    scheduleChecks: z.array(scheduleCheck).default([]),
    posts: z.array(post).default([]),
    drafts: z.array(draft).default([]),
    agents: z.array(agent).length(7),
    tasks: z.array(task),
    connections: z.array(url).length(3),
  })
  .refine(
    (d) =>
      new Set(d.teams.map((t) => t.product.code)).size === d.teams.length &&
      validTeams(d.teams, d.tasks) &&
      new Set(d.customers.map((c) => c.id)).size === d.customers.length &&
      new Set(d.expenses.map((e) => e.id)).size === d.expenses.length &&
      new Set(d.orders.map((o) => o.ref)).size === d.orders.length &&
      d.orders.every(
        (o) => !o.customerId || d.customers.some((c) => c.id === o.customerId),
      ) &&
      new Set(d.posts.map((x) => x.id)).size === d.posts.length &&
      new Set(d.drafts.map((x) => x.id)).size === d.drafts.length &&
      new Set(d.products.map((p) => p.code)).size === d.products.length &&
      new Set(d.tasks.map((t) => t.id)).size === d.tasks.length,
  );
function validTeams(teams: Team[], tasks: Task[]) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const used = new Set<string>();
  return teams.every((team) =>
    team.tasks.every((id, i) => {
      const task = byId.get(id);
      if (used.has(id) || !task || task.agent !== i || !task.result.trim())
        return false;
      used.add(id);
      const done = task.review === "Đã duyệt" && task.stage === "Hoàn thành";
      if (i < team.tasks.length - 1) return done;
      return (
        (i === 6 && done) ||
        (task.stage === "Đang làm" &&
          (task.review === "Chờ duyệt" || task.review === "Từ chối"))
      );
    }),
  );
}
export type Data = z.infer<typeof schema>;
export interface Props {
  target?: string;
  data: Data;
  save: (patch: Partial<Data>, message?: string) => void;
}
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9_-]+/g, " ")
    .trim();
export function assign(s: string) {
  const q = normalize(s);
  return [
    /dieu hanh/,
    /thi truong|xu huong|nghien cuu/,
    /kho|cap nhat|kiem tra san pham/,
    /viet|noi dung|video/,
    /quang cao|marketing/,
    /khach|tu van|ban hang/,
    /bao cao|phan tich/,
  ].findIndex((r) => r.test(q));
}

export function purchase(p: Product, at = Date.now()) {
  const { expired, status } = auditLink(p, at);
  const affiliate = status === "blocked" ? undefined : p.affiliate;
  const link =
    affiliate?.url ||
    (status === "blocked" &&
    p.url &&
    p.affiliate &&
    new URL(p.url).href === new URL(p.affiliate.url).href
      ? ""
      : p.url);
  return { expired, affiliate, link };
}
