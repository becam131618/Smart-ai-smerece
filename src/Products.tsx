import { Photo, ProductSource, photoReady } from "./Photo";

import { useState } from "react";
import { Plus, Trash2, Pencil, ExternalLink, Send } from "lucide-react";
import { product, normalize, type Props, type Product } from "./model";
import { money, advise } from "./services";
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
export function Sales({ data }: Props) {
  const [queries, add] = useState<
    (ReturnType<typeof advise> & { q: string })[]
  >([]);
  return (
    <section>
      <h2>Phòng kiểm thử tư vấn</h2>
      <p>
        Mô phỏng cục bộ · Không gửi tin nhắn ra ngoài. Giá mẫu chỉ để thử
        nghiệm.
      </p>
      {queries.length > 0 && (
        <button onClick={() => add([])}>Cuộc trò chuyện mới</button>
      )}
      {queries.map(({ q, matches, reply }, i) => {
        return (
          <div className="my-5" key={i}>
            <b>Khách · {q}</b>
            <p>{reply}</p>
            {matches.map((p) => (
              <div key={p.code} className="my-3">
                <Photo p={p} />
                <b>
                  {p.name} · {p.code} · {money(p)}
                </b>
                <br />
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
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const q = String(new FormData(e.currentTarget).get("q")).trim();
          if (q) {
            const previous = [...queries]
              .reverse()
              .find((x) => x.matches.length)?.matches;
            add([...queries, { q, ...advise(q, data.products, previous) }]);
          }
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
