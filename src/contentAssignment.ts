import { compose, current } from "./content";
import type { Data, Product, Task } from "./model";
import type { OfferFormat } from "./offerDraft";

const prefix = "content-draft:";
export function assignedDraft(data: Data, task: Task) {
  if (!task.id.startsWith(prefix)) return;
  return data.drafts.find((d) => prefix + d.id === task.id) ?? null;
}
export function pendingContent(data: Data, p: Product, format: OfferFormat) {
  return data.drafts.find(
    (d) => d.format === format && !d.approved && current(d, p),
  );
}

export function assignContent(
  data: Data,
  p: Product,
  format: OfferFormat,
  now: number,
) {
  if (
    !data.products.includes(p) ||
    !p.url ||
    p.origin === "Mẫu" ||
    p.research?.sample
  )
    throw Error("Hãy kiểm tra lại sản phẩm trong kho.");
  if (!data.agents[3].active) throw Error("Nhân viên nội dung đang tạm dừng.");
  if ((p.shopeeInfo?.ends ?? Infinity) <= now)
    throw Error("Ưu đãi đã hết hạn. Hãy cập nhật sản phẩm.");
  if (pendingContent(data, p, format))
    throw Error("Đã có bản nháp đang chờ duyệt.");
  const draft = compose(p, format, "", "");
  if (/https?:\/\//i.test(draft.body))
    throw Error("Kiểm tra liên kết trong tên sản phẩm.");
  const time = new Date(now).toLocaleString("vi-VN");
  const task: Task = {
    id: prefix + draft.id,
    agent: 3,
    stage: "Hoàn thành",
    time,
    title: "Soạn " + format + " · " + p.name + " · " + p.code,
    // The draft itself is reviewed in Studio, not as a second report.
    result: "",
  };
  return {
    drafts: [draft, ...data.drafts],
    tasks: [task, ...data.tasks],
    agents: data.agents.map((a, i) =>
      i !== 3
        ? a
        : {
            ...a,
            history: [
              time + " · " + task.title + " · Đã tạo bản nháp theo mẫu.",
              ...a.history,
            ],
          },
    ),
  };
}
