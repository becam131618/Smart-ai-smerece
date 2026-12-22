import { trackPlan } from "./campaignBudget";
import { Photo } from "./Photo";
import { useState } from "react";
import { bundle, slot } from "./campaign";
import { available, localTime, plan, state } from "./schedule";
import { current } from "./content";
import type { Props, Draft } from "./model";
export function Campaign({
  openTask,
  data,
  save,
  editDraft,
  productCode,
  target,
}: Props & {
  openTask: (id: string) => void;
  productCode?: string;
  editDraft: (id: string) => void;
}) {
  const [sku, choose] = useState(productCode ?? data.products[0]?.code);
  const groups = new Map<string, Draft[]>();
  for (const d of data.drafts)
    if (d.campaign) {
      const id = d.campaign.id;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push(d);
    }
  const selected = target?.startsWith("campaign:")
    ? target.slice(9)
    : undefined;
  return (
    <section className="break-words space-y-3">
      <h2>Chiến dịch đa kênh</h2>
      <details open={!!productCode && !selected}>
        <summary>Tạo chiến dịch</summary>
        <p>
          Ba ngày liên tiếp cho Facebook, TikTok và YouTube Shorts, kèm kịch bản
          tư vấn riêng. Chỉ tạo văn bản theo mẫu. Lịch mô phỏng cần duyệt riêng.
        </p>
        {data.products.length ? (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const p = data.products.find((x) => x.code === f.get("sku"));
              if (!p) return;
              try {
                const start = new Date(String(f.get("start"))).getTime();
                if (start <= Date.now())
                  return alert("Chọn thời gian trong tương lai.");
                const drafts = bundle(
                  p,
                  start,
                  String(f.get("feature")),
                  String(f.get("audience")),
                );
                const tracking = trackPlan(
                  data,
                  p,
                  drafts[0].id,
                  String(f.get("campaignCode") ?? ""),
                  Number(f.get("budget")),
                );
                save({ ...tracking, drafts: [...drafts, ...data.drafts] });
                e.currentTarget.closest("details")!.open = false;
              } catch (err) {
                alert((err as Error).message);
              }
            }}
          >
            <label>
              Sản phẩm chiến dịch
              <select
                name="sku"
                value={sku}
                onChange={(e) => choose(e.target.value)}
              >
                {data.products.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} · {p.name}{" "}
                    {p.origin === "Mẫu" || p.research?.sample ? "(Mẫu)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <Photo p={data.products.find((x) => x.code === sku)} />
            <label>
              Điểm nổi bật đã kiểm chứng
              <input name="feature" />
            </label>
            <label>
              Khách hàng mục tiêu
              <input name="audience" />
            </label>
            <label>
              Giờ dự kiến ngày đầu
              <input
                type="datetime-local"
                name="start"
                required
                defaultValue={localTime(Date.now() + 86400000)}
              />
            </label>
            {data.products.some(
              (p) =>
                p.code === sku && p.origin !== "Mẫu" && !p.research?.sample,
            ) && (
              <div className="grid gap-2" key={sku}>
                <label>
                  Mã chiến dịch (tùy chọn)
                  <input
                    name="campaignCode"
                    autoCapitalize="none"
                    maxLength={48}
                  />
                </label>
                <label>
                  Ngân sách quảng cáo (₫)
                  <input
                    name="budget"
                    type="number"
                    min="0"
                    max="1000000000"
                    inputMode="numeric"
                  />
                </label>
                <small>
                  Đặt mã riêng nếu theo dõi ngân sách. Dùng cùng mã cho đơn và
                  khoản quảng cáo trong Báo cáo. Không tự sửa liên kết hoặc chi
                  tiền.
                </small>
              </div>
            )}
            <button className="primary">Tạo 4 bản nháp</button>
          </form>
        ) : (
          <p>Thêm sản phẩm vào kho trước.</p>
        )}
      </details>
      {selected && !groups.has(selected) && (
        <small>Không tìm thấy bản nháp của chiến dịch đã chọn.</small>
      )}
      {[...groups].map(([id, ds]) => {
        const first = ds[0];
        const tracking = data.campaignPlans.find((plan) => plan.id === id);
        const product = data.products.find((x) => x.code === first.code);
        return (
          <details
            key={id}
            className="scroll-mt-20"
            id={selected === id ? "selected-campaign" : undefined}
            open={id === (selected ?? groups.keys().next().value)}
          >
            <summary>
              {first.sample ? "Mẫu · " : ""}
              {first.name} · {first.code} ·{" "}
              {ds.filter((d) => d.approved && current(d, product)).length}/4 đã
              duyệt
            </summary>
            {data.tasks.some((t) => t.campaignId === id) && (
              <details className="my-2">
                <summary className="min-h-11 cursor-pointer">
                  Nhiệm vụ trong chiến dịch
                </summary>
                <small>
                  Duyệt riêng từng bản nháp trước khi lập lịch mô phỏng hoặc thử
                  tư vấn.
                </small>
                {data.tasks
                  .filter((t) => t.campaignId === id)
                  .map((t) => (
                    <button
                      key={t.id}
                      className="accent min-h-11 block text-left"
                      onClick={() => openTask(t.id)}
                    >
                      {data.agents[t.agent].name} · {t.title} ·{" "}
                      {t.review ?? t.stage}
                    </button>
                  ))}
              </details>
            )}
            {tracking && (
              <small>
                Chiến dịch · {tracking.code} ·{" "}
                {tracking.budget
                  ? "Ngân sách " +
                    tracking.budget.toLocaleString("vi-VN") +
                    " ₫"
                  : "Chưa đặt ngân sách"}
              </small>
            )}
            <Photo p={product?.name === first.name ? product : undefined} />
            {ds.length < 4 && <small>Đã xóa một phần bản nháp.</small>}
            {ds
              .sort(
                (a, b) => (slot(a)?.at ?? Infinity) - (slot(b)?.at ?? Infinity),
              )
              .map((d) => {
                const s = slot(d);
                const post = data.posts.find(
                  (x) => x.source.id === d.id && x.channel === s?.channel,
                );
                return (
                  <div className="border-t border-slate-400/20 py-2" key={d.id}>
                    <button className="accent" onClick={() => editDraft(d.id)}>
                      {d.format} ·{" "}
                      {!current(d, product)
                        ? "Cần tạo lại"
                        : d.approved
                          ? "Đã duyệt"
                          : "Mở nháp"}
                    </button>
                    {s && (
                      <small className="block">
                        {post ? state(data, post, Date.now()) : "Dự kiến"} ·{" "}
                        {new Date(post?.at ?? s.at).toLocaleString("vi-VN")}
                      </small>
                    )}
                    {s && !post && available(data, d) && (
                      <button
                        onClick={() => {
                          try {
                            if (s.at <= Date.now())
                              return alert(
                                "Đã qua giờ dự kiến. Chọn giờ mới trong Lịch đăng bài.",
                              );
                            save({ posts: plan(data, d, [s.channel], s.at) });
                          } catch (e) {
                            alert((e as Error).message);
                          }
                        }}
                      >
                        Thêm vào lịch mô phỏng
                      </button>
                    )}
                  </div>
                );
              })}
          </details>
        );
      })}
    </section>
  );
}
