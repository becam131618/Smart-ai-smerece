import { purchase } from "./model";
import { shopeeBrief } from "./shopeeAnalysis";
import { salesSignal, salesText } from "./marketEvidence";
import {
  normalize,
  formats,
  type Data,
  type Product,
  type Draft,
  type Task,
} from "./model";
import { assess } from "./research";
import { compose } from "./content";
import { money } from "./services";

export type Plan = {
  query: string;
  product: Product;
  steps: { agent: number; title: string; result: string }[];
  drafts: Draft[];
};
export interface DirectorAdapter {
  plan(query: string, products: Product[], context?: string): Promise<Plan>;
}

function resolve(q: string, products: Product[], context?: string) {
  const tokens = q.split(" ");
  const codes = products.filter((p) => tokens.includes(normalize(p.code)));
  if (
    tokens.some(
      (t) => /^sp\d+$/.test(t) && !codes.some((p) => normalize(p.code) === t),
    )
  )
    throw Error("Mã sản phẩm không có trong kho.");
  const named = products.filter(
    (p) =>
      normalize(p.name) &&
      (" " + q + " ").includes(" " + normalize(p.name) + " "),
  );
  const found = codes.length ? codes : named;
  if (found.length > 1)
    throw Error("Có nhiều sản phẩm phù hợp. Hãy dùng một mã cho mỗi lệnh.");
  const product =
    found[0] ??
    (/\b(mau nay|san pham nay|tiep tuc|cho no|mau do)\b/.test(q)
      ? products.find((p) => p.code === context)
      : undefined);
  if (!product)
    throw Error("Hãy ghi mã hoặc tên đầy đủ của một sản phẩm trong kho.");
  return product;
}

export const localDirector: DirectorAdapter = {
  async plan(query, products, context) {
    const q = normalize(query);
    const p = resolve(q, products, context);
    const all = /chien dich|ca doi|toan bo/.test(q);
    const tags = [
      /facebook|\bfb\b/,
      /tiktok|kich ban(?! youtube| shorts| tu van)/,
      /quang cao/,
      /youtube|shorts/,
      /kich ban tu van/,
      /tao anh|hinh anh/,
      /tao video|prompt video/,
    ];
    const types = formats.filter((_, i) => tags[i].test(q));
    if (!types.length && (all || /viet|noi dung|soan/.test(q)))
      types.push("Bài Facebook");
    const drafts = types.map((f) => compose(p, f, "", ""));
    const { link, expired, affiliate } = purchase(p);
    const r = p.research;
    const rate = affiliate?.rate ?? p.feedCommission ?? r?.commission;
    const steps: Plan["steps"] = [];
    function add(agent: number, title: string, result: string) {
      steps.push({ agent, title: p.code + " · " + title, result });
    }
    const weekly = salesSignal(p.weeklySales, Date.now());
    if (all || /thi truong|xu huong|nghien cuu|cham diem/.test(q)) {
      add(
        1,
        "Đánh giá cơ hội",
        shopeeBrief(p, Date.now()) ??
          (weekly
            ? "Lượt bán hai tuần đến " +
              weekly.end +
              " · " +
              salesText(weekly) +
              " · " +
              weekly.reason +
              ". Số liệu từ nguồn, chưa đối soát."
            : r
              ? (r.sample ? "Mô phỏng" : "Dữ liệu kho") +
                " · " +
                assess(r).total +
                "/100 · Xu hướng " +
                assess(r).trend
              : "Chưa có dữ liệu nghiên cứu. Bổ sung số liệu trong Săn sản phẩm."),
      );
    }
    if (all || /kiem tra|kiem ke|kho|lien ket/.test(q)) {
      add(
        2,
        "Rà soát sản phẩm",
        p.name +
          (p.seller ? " · " + p.seller : "") +
          " · " +
          money(p) +
          " · " +
          (link
            ? "Đã có URL, cần kiểm tra đích đến."
            : "Thiếu liên kết mua hàng."),
      );
    }
    if (drafts.length)
      add(
        3,
        "Soạn nội dung",
        types.join(", ") + " · Chờ bạn duyệt trong Xưởng nội dung.",
      );
    if (all || /marketing|affiliate|tiep thi|quang cao/.test(q))
      add(
        4,
        "Kiểm tra tiếp thị",
        expired
          ? "Ưu đãi Shopee đã hết hạn. Kiểm tra và cập nhật liên kết trước khi quảng bá."
          : affiliate
            ? "Có liên kết tiếp thị từ " +
              affiliate.network +
              ". Kiểm tra điều kiện trước khi dùng."
            : "Chưa gắn liên kết tiếp thị. Có thể bổ sung trong Marketing.",
      );
    if (all || /tu van|ban hang|khach hang/.test(q))
      add(
        5,
        "Gợi ý tư vấn",
        "Bạn dự định dùng " +
          p.name +
          " trong trường hợp nào? Giá tham khảo " +
          money(p) +
          ". " +
          (link
            ? (affiliate
                ? "Mình có thể nhận hoa hồng qua liên kết này. "
                : "") + link
            : "Bạn muốn mình kiểm tra thêm thông tin nào?"),
      );
    if (all || /hoa hong|phan tich|bao cao/.test(q))
      add(
        6,
        "Ước tính hoa hồng",
        expired
          ? "Ưu đãi đã hết hạn. Cần xác nhận lại hoa hồng."
          : rate === undefined
            ? "Chưa có tỷ lệ để ước tính."
            : (r?.sample && !affiliate && p.feedCommission == null
                ? "Mô phỏng · "
                : "") +
              rate +
              "% · Dự kiến " +
              Math.round((p.price * rate) / 100).toLocaleString("vi-VN") +
              " ₫ mỗi sản phẩm, chưa ghi nhận thu nhập.",
      );
    if (!steps.length)
      throw Error(
        "Thử lệnh “Lập chiến dịch”, “Viết bài Facebook” hoặc “Phân tích hoa hồng” kèm mã sản phẩm.",
      );
    steps.unshift({
      agent: 0,
      title: p.code + " · Điều phối",
      result:
        "Tổng hợp " +
        steps.length +
        " phần việc cho " +
        p.name +
        ". " +
        (link
          ? "Xác nhận giá và liên kết trước khi sử dụng."
          : "Bổ sung liên kết trước khi quảng bá."),
    });
    return { query: query.trim(), product: p, steps, drafts };
  },
};

export function execute(plan: Plan, data: Data): Partial<Data> {
  const p = plan.product;
  if (
    JSON.stringify(data.products.find((x) => x.code === p.code)) !==
    JSON.stringify(p)
  )
    throw Error("Kho đã thay đổi. Hãy phân tích lại.");
  if (plan.steps.some((s) => !data.agents[s.agent].active))
    throw Error("Có nhân viên tạm dừng. Hãy bật lại trong Văn phòng AI.");
  const time = new Date().toLocaleString("vi-VN");
  const base = Date.now();
  const tasks: Task[] = plan.steps.map((s, i) => ({
    ...s,
    time,
    id: String(base + i),
    stage: "Đang làm",
    review: "Chờ duyệt",
    result: (p.origin === "Mẫu" ? "[Sản phẩm mẫu] " : "") + s.result,
  }));
  return {
    tasks: [...tasks, ...data.tasks],
    drafts: [...plan.drafts, ...data.drafts],
    agents: data.agents.map((a, i) => {
      const t = tasks.find((t) => t.agent === i);
      return t
        ? {
            ...a,
            history: [time + " · " + t.title + " · " + t.result, ...a.history],
          }
        : a;
    }),
    commands: [
      {
        query: plan.query,
        time,
        code: p.code,
        name: p.name,
        tasks: tasks.map((t) => t.id),
      },
      ...data.commands,
    ],
  };
}
