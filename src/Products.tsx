import { Photo, ProductSource, photoReady } from "./Photo";

import { useState } from "react";
import { Plus, Trash2, Pencil, ExternalLink, Send } from "lucide-react";
import { product, normalize, type Props, type Product } from "./model";
import { consultation } from "./distribution";
import { money, advise, adviseFromArticle } from "./services";
export function Link({ p }: { p: Product }) {
  const href = p.affiliate?.url || p.url;
  return href ? (
    <a href={href} target="_blank" rel="noreferrer">
      {p.affiliate ? "Mua qua liên kết tiếp thị" : "Mở liên kết mua hàng"}{" "}
      <ExternalLink size={14} />
    </a>
  ) : (
    <small>Chưa có liên kết mua hàng</small>
  );
}
export function Products({
  data: { products },
  save,
  composeFor,
  team,
}: Props & {
  team: (code: string) => void;
  composeFor: (code: string) => void;
}) {
  const [q, search] = useState(""),
    [cat, filter] = useState(""),
    [edit, select] = useState<Product>();
  const list = products.filter(
    (p) =>
      (!cat || p.category === cat) &&
      normalize(p.code + " " + p.name).includes(normalize(q)),
  );
  return (
    <section>
      <div className="row">
        <h2>{list.length} sản phẩm</h2>
        <button
          className="primary"
          onClick={() =>
            select({ name: "", category: "", price: 0, url: "", code: "" })
          }
        >
          <Plus /> Thêm sản phẩm
        </button>
      </div>
      {edit && (
        <form
          key={edit.code}
          onSubmit={(e) => {
            e.preventDefault();
            if (!photoReady(e.currentTarget)) return;
            const raw = Object.fromEntries(new FormData(e.currentTarget));
            const parsed = product.safeParse({
              ...raw,
              photo: raw.photo || undefined,
              affiliate: edit.affiliate,
              research: edit.research,
              feedCommission: edit.feedCommission,
              seller: edit.seller,
              supplierCode: edit.supplierCode,
              weeklySales: edit.weeklySales,
              origin: edit.origin ?? "Tự nhập",
              price: Number(raw.price),
              code: String(raw.code).trim().toUpperCase(),
            });
            if (!parsed.success)
              return alert(
                "Kiểm tra mã, tên, nhóm, giá nguyên dương và URL HTTPS.",
              );
            const p = parsed.data;
            if (
              edit.code &&
              (p.code !== edit.code ||
                p.name !== edit.name ||
                p.url !== edit.url)
            ) {
              if (
                (edit.affiliate ||
                  edit.weeklySales ||
                  edit.seller ||
                  edit.supplierCode ||
                  edit.research ||
                  edit.feedCommission != null) &&
                !confirm(
                  "Đổi nhận diện sẽ gỡ liên kết tiếp thị, thông tin nhà bán, hoa hồng và đánh giá của sản phẩm cũ. Tiếp tục?",
                )
              )
                return;
              delete p.affiliate;
              delete p.supplierCode;
              delete p.seller;
              delete p.weeklySales;
              delete p.feedCommission;
              delete p.research;
            }
            if (products.some((x) => x.code === p.code && x.code !== edit.code))
              return alert("Mã đã tồn tại");
            save({
              products: edit.code
                ? products.map((x) => (x.code === edit.code ? p : x))
                : [p, ...products],
            });
            select(undefined);
            search("");
            filter("");
          }}
        >
          {(["code", "name", "category", "price"] as const).map((k, i) => (
            <label key={k}>
              {
                [
                  "Mã (A–Z, 0–9, _ hoặc -)",
                  "Tên sản phẩm",
                  "Nhóm",
                  "Giá (đồng)",
                ][i]
              }
              <input
                name={k}
                defaultValue={edit[k] || ""}
                required
                type={k === "price" ? "number" : "text"}
              />
            </label>
          ))}
          <ProductSource item={edit} warehouse />
          <button className="primary">Lưu sản phẩm</button>{" "}
          <button type="button" onClick={() => select(undefined)}>
            Hủy
          </button>
        </form>
      )}
      <div className="row my-4">
        <input
          placeholder="Tìm theo tên, mã…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Nhóm"
          value={cat}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Tất cả nhóm</option>
          {[...new Set(products.map((p) => p.category))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {list.map((p) => (
        <div key={p.code} className="item">
          <Photo p={p} />
          <div className="grow">
            <b>{p.name}</b>
            <small>
              {p.code} · {p.category} · {money(p)}
              {p.feedCommission != null &&
                " · Hoa hồng nguồn " + p.feedCommission + "%"}
            </small>
            {p.supplierCode && <small>Mã nguồn {p.supplierCode}</small>}
            {p.seller && <small>{p.seller}</small>}
            {p.weeklySales && (
              <small>
                {p.weeklySales.current} lượt bán trong 7 ngày đến{" "}
                {p.weeklySales.end} theo nguồn
              </small>
            )}
            <Link p={p} />
            <button className="accent block" onClick={() => team(p.code)}>
              Văn phòng AI
            </button>
            <button className="accent block" onClick={() => composeFor(p.code)}>
              Soạn nội dung
            </button>
          </div>
          <button
            title="Sửa"
            onClick={() => {
              select(p);
              window.scrollTo(0, 0);
            }}
          >
            <Pencil />
          </button>
          <button
            title="Xóa"
            onClick={() => {
              if (confirm("Xóa " + p.code + "?")) {
                save({ products: products.filter((x) => x !== p) });
                select(undefined);
                filter("");
              }
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </section>
  );
}
export function Sales({ data, target }: Props) {
  const context = target ? consultation(data, target) : undefined;
  const [queries, add] = useState<
    (ReturnType<typeof advise> & { q: string })[]
  >([]);
  if (target && !context)
    return (
      <section role="alert">
        Bài đã thay đổi hoặc chưa duyệt. Kiểm tra lại bài gốc và thông tin trong
        kho trước khi tư vấn.
      </section>
    );
  function ask(q: string) {
    const previous = [...queries]
      .reverse()
      .find((x) => x.matches.length)?.matches;
    const answer = context
      ? adviseFromArticle(q, data.products, context.product, previous)
      : advise(q, data.products, previous);
    add([...queries, { q, ...answer }]);
    requestAnimationFrame(() =>
      document
        .getElementById("last-reply")
        ?.scrollIntoView({ block: "center" }),
    );
  }
  return (
    <section>
      <h2>Phòng kiểm thử tư vấn</h2>
      <p>
        Mô phỏng cục bộ · Không gửi tin nhắn ra ngoài. Giá mẫu chỉ để thử
        nghiệm.
      </p>
      {context && (
        <div className="article-context">
          <small>
            {context.draft.format} ·{" "}
            {context.draft.sample ? "Mẫu thử nghiệm" : "Bài đã duyệt"}
          </small>
          <div className="with-photo my-2">
            <Photo p={context.product} compact />
            <div>
              <b>{context.product.name}</b>
              <small>
                {context.product.code} · {money(context.product)}
              </small>
            </div>
          </div>
          <details>
            <summary>Xem nội dung bài</summary>
            <p className="whitespace-pre-wrap my-2">{context.draft.body}</p>
          </details>
          {!queries.length && (
            <div className="mt-3">
              <b>Gợi ý mở đầu</b>
              <p>
                Bạn đang xem {context.product.name} với giá tham khảo{" "}
                {money(context.product)}. Bạn định dùng sản phẩm trong trường
                hợp nào?
              </p>
              {context.product.affiliate && (
                <small>
                  Mình có thể nhận hoa hồng nếu bạn mua qua liên kết này.
                </small>
              )}
              <Link p={context.product} />
            </div>
          )}
        </div>
      )}
      {queries.length > 0 && (
        <button onClick={() => add([])}>Cuộc trò chuyện mới</button>
      )}
      {queries.map(({ q, matches, reply }, i) => {
        return (
          <div
            className="my-5"
            key={i}
            id={i === queries.length - 1 ? "last-reply" : undefined}
          >
            <b>Khách · {q}</b>
            <p>{reply}</p>
            {matches.map((p) => (
              <div key={p.code} className="my-3">
                <Photo p={p} />
                <b>
                  {p.name} · {p.code} · {money(p)}
                </b>
                <br />
                {p.affiliate && (
                  <small>
                    Mình có thể nhận hoa hồng nếu bạn mua qua liên kết này.
                  </small>
                )}
                <Link p={p} />
                {!p.url && !p.affiliate && (
                  <details>
                    <summary>Xem sản phẩm (mô phỏng)</summary>
                    {p.category} · {p.name} · {money(p)}
                  </details>
                )}
              </div>
            ))}
          </div>
        );
      })}
      {context && (
        <div className="flex gap-2 flex-wrap my-3 quick-questions">
          {[
            "Mẫu trong bài giá bao nhiêu?",
            "Có mẫu nào rẻ hơn?",
            "So sánh với mẫu trong bài",
          ].map((q) => (
            <button className="accent" key={q} onClick={() => ask(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const q = String(new FormData(e.currentTarget).get("q")).trim();
          if (q) ask(q);
          e.currentTarget.reset();
        }}
      >
        <input name="q" placeholder="Ví dụ: Tôi cần tai nghe" required />
        <button title="Gửi thử" className="primary">
          <Send />
        </button>
      </form>
    </section>
  );
}
