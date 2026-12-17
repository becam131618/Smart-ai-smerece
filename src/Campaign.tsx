import { Photo } from "./Photo";
import { useState } from "react";
import { bundle, slot } from "./campaign";
import { available, localTime, plan, state } from "./schedule";
import { current } from "./content";
import type { Props, Draft } from "./model";
export function Campaign({
  data,
  save,
  editDraft,
  productCode,
}: Props & { productCode?: string; editDraft: (id: string) => void }) {
  const [sku, choose] = useState(productCode ?? data.products[0]?.code);
  const groups = new Map<string, Draft[]>();
  for (const d of data.drafts)
    if (d.campaign) {
      const id = d.campaign.id;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push(d);
    }
  return (
    <section className="break-words space-y-3">
      <h2>Chiến dịch đa kênh</h2>
      <details open={!!productCode}>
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
                save({ drafts: [...drafts, ...data.drafts] });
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
            <button className="primary">Tạo 4 bản nháp</button>
          </form>
        ) : (
          <p>Thêm sản phẩm vào kho trước.</p>
        )}
      </details>
      {[...groups].map(([id, ds]) => {
        const first = ds[0];
        const product = data.products.find((x) => x.code === first.code);
        return (
          <details key={id} open={id === groups.keys().next().value}>
            <summary>
              {first.sample ? "Mẫu · " : ""}
              {first.name} · {first.code} ·{" "}
              {ds.filter((d) => d.approved && current(d, product)).length}/4 đã
              duyệt
            </summary>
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
