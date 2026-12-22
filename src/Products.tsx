import { ContentAssignment } from "./ContentAssignment";
import { auditLink } from "./linkAudit";
import { purchase } from "./model";
import { Photo, ProductSource, photoReady } from "./Photo";

import { useState } from "react";
import { Plus, Trash2, Pencil, ExternalLink } from "lucide-react";
import { product, normalize, type Props, type Product } from "./model";
import { money } from "./services";
export function Link({ p }: { p: Product }) {
  const { link: href, affiliate, expired } = purchase(p);
  return (
    <>
      {" "}
      {p.affiliate && !affiliate && !expired && (
        <small>Đã ngưng dùng link tiếp thị. {auditLink(p).message}</small>
      )}
      {expired && <small>Ưu đãi Shopee đã hết hạn. </small>}{" "}
      {href ? (
        <a href={href} target="_blank" rel="noreferrer">
          {affiliate ? "Mua qua liên kết tiếp thị" : "Mở liên kết mua hàng"}{" "}
          <ExternalLink size={14} />
        </a>
      ) : (
        <small>Chưa có liên kết mua hàng</small>
      )}
    </>
  );
}
export function Products({
  data,
  openDraft,
  save,
  composeFor,
  team,
}: Props & {
  openDraft: (id: string) => void;
  team: (code: string) => void;
  composeFor: (code: string) => void;
}) {
  const { products } = data;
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
              shopeeInfo: edit.shopeeInfo,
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
                  edit.shopeeInfo ||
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
              delete p.shopeeInfo;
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
          <div className="grow min-w-0 break-words">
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
            <ContentAssignment
              data={data}
              save={save}
              p={p}
              openDraft={openDraft}
            />
            <button className="accent block" onClick={() => team(p.code)}>
              Văn phòng AI
            </button>
            <button className="accent block" onClick={() => composeFor(p.code)}>
              Soạn nội dung
            </button>
          </div>
          <div className="flex flex-col sm:flex-row">
            <button
              className="min-h-11"
              title="Sửa"
              onClick={() => {
                select(p);
                window.scrollTo(0, 0);
              }}
            >
              <Pencil />
            </button>
            <button
              className="min-h-11"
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
        </div>
      ))}
    </section>
  );
}
