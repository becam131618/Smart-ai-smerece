import { draftAction } from "./offerDraft";
import { key, loadPartners, savePartners } from "./preferences";
import { Finder } from "./Finder";
import { Photo, SourceDialog, ProductSource, photoReady } from "./Photo";
import { catalogPhoto } from "./catalog";
import { Brief } from "./Brief";
import { Scout, ShareEntry } from "./Scout";
import type { Listing } from "./pageInfo";
import { identify, duplicate, category } from "./scout";
import { useState } from "react";
import { z } from "zod";
import { type Props, type Product, normalize, product } from "./model";
import { assess, research, criteria, weights } from "./research";
import { money } from "./services";
import { Link } from "./Products";
const fields = {
  before: "Lượt tìm tháng trước",
  now: "Lượt tìm tháng này",
  commission: "Hoa hồng (%)",
  trust: "Uy tín (0–100)",
  competition: "Cạnh tranh (0–100)",
  creative: "Dễ tạo nội dung (0–100)",
};
const template = {
  code: "VD01",
  name: "Đèn cảm ứng",
  category: "Gia dụng",
  price: 175000,
  url: "",
  origin: "Mẫu",
  research: {
    supplier: "Nhà cung cấp mẫu",
    before: 500,
    now: 750,
    commission: 12,
    trust: 90,
    competition: 40,
    creative: 80,
    sample: true,
  },
};
export function Hunt({
  openResearchTask,
  target,
  data,
  save,
  editDraft,
  campaign,
  team,
  shared,
  closeShare,
}: Props & {
  openResearchTask: (id: string) => void;
  shared: string;
  closeShare: () => void;
  team: (code: string) => void;
  campaign: (code: string) => void;
  editDraft: (id: string) => void;
}) {
  const { products } = data;
  const [primary, setPrimary] = useState(() => localStorage.getItem(key) || "");
  const [partners, updatePartners] = useState(loadPartners);
  function setPartners(next: string[]) {
    try {
      savePartners(next);
      updatePartners(next);
    } catch {
      alert("Không thể lưu danh mục trên trình duyệt này.");
    }
  }
  const sources = { primary, partners, setPartners };
  const [revision, refresh] = useState(0);
  const [savedCode, markSaved] = useState("");
  const saved = products.find(
    (p) => p.code === savedCode || (p.url === shared && !!shared),
  );
  function reviewProduct(p: Product) {
    refresh((n) => n + 1);
    preview(p);
    setEdit({ ...p, code: "" });
  }
  const [finding, find] = useState<Product>();
  function updatePhoto(item: Product) {
    save({
      products: products.map((p) =>
        p.code === item.code ? { ...p, photo: item.photo } : p,
      ),
    });
  }
  const [draft, preview] = useState<Product>();
  const [query, setQuery] = useState(""),
    [edit, setEdit] = useState<Product>(),
    [chosen, choose] = useState<string[]>([]);
  const score = (p: Product) => (p.research ? assess(p.research).total : -1);
  const list = products
    .filter((p) =>
      normalize(
        [p.name, p.category, p.code, p.seller, p.research?.supplier].join(" "),
      ).includes(normalize(query)),
    )
    .sort((a, b) => score(b) - score(a));
  const compared = products.filter((p) => chosen.includes(p.code));
  function insert(batch: Product[], approvedLink = false) {
    if (batch.some((p, i) => duplicate(p, [...products, ...batch.slice(0, i)])))
      return alert("Mã hoặc liên kết sản phẩm đã tồn tại.");
    save({
      products: [
        ...batch.map((p) => ({
          ...p,
          affiliate: approvedLink ? p.affiliate : undefined,
        })),
        ...products,
      ],
    });
    preview(undefined);
    setEdit(undefined);
    setQuery("");
    if (shared) markSaved(batch[0].code);
  }
  const dialogs = (
    <>
      {finding && (
        <SourceDialog
          p={finding}
          apply={updatePhoto}
          close={() => find(undefined)}
        />
      )}
      {edit && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (!edit.code) {
                if (!photoReady(e.currentTarget)) return;
                const parsed = product.safeParse({
                  ...Object.fromEntries(f),
                  photo: f.get("photo") || undefined,
                  code: String(f.get("code")).trim().toUpperCase(),
                  price: Number(f.get("price")),
                  origin: "Tự nhập",
                });
                if (!parsed.success)
                  return alert("Kiểm tra mã, giá và URL HTTPS.");
                insert([parsed.data]);
                return;
              }
              const result = research.safeParse({
                supplier: f.get("supplier"),
                sample: f.has("sample"),
                ...Object.fromEntries(
                  Object.keys(fields).map((k) => [k, Number(f.get(k))]),
                ),
              });
              if (!result.success) return alert("Kiểm tra dữ liệu đánh giá");
              save({
                products: products.map((p) =>
                  p.code === edit.code ? { ...p, research: result.data } : p,
                ),
              });
              setEdit(undefined);
            }}
          >
            <h2>{edit.name || "Thêm vào kho từ liên kết"}</h2>
            {edit.code ? (
              <>
                <Photo p={edit} />
                <label>
                  Nhà cung cấp
                  <input
                    required
                    name="supplier"
                    defaultValue={edit.research?.supplier}
                  />
                </label>
                <div className="grid grid-cols-2 gap-x-3">
                  {Object.entries(fields).map(([key, title]) => (
                    <label key={key}>
                      {title}
                      <input
                        type="number"
                        required
                        name={key}
                        min={0}
                        max={["before", "now"].includes(key) ? undefined : 100}
                        step={key === "commission" ? 0.01 : 1}
                        defaultValue={
                          edit.research?.[key as keyof typeof fields]
                        }
                      />
                    </label>
                  ))}
                </div>
                <label>
                  <input
                    type="checkbox"
                    name="sample"
                    defaultChecked={edit.research?.sample ?? true}
                  />{" "}
                  Số liệu mô phỏng
                </label>
              </>
            ) : (
              <>
                <p>
                  {draft
                    ? identify(draft.url).market +
                      " · Kiểm tra thông tin gợi ý và bổ sung ô trống trước khi lưu."
                    : "Dán URL và điền thông tin thủ công."}
                </p>
                <NewProduct
                  key={revision}
                  draft={draft}
                  fromFile={(p) => {
                    if (
                      confirm(
                        "Thay phiếu đang nhập bằng thông tin từ trang đã chọn?",
                      )
                    )
                      reviewProduct(p);
                  }}
                />
              </>
            )}
            <div className="row">
              <button
                type="button"
                onClick={() => {
                  preview(undefined);
                  setEdit(undefined);
                }}
              >
                Hủy
              </button>
              <button className="primary">Lưu</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
  if (shared)
    return (
      <>
        {dialogs}{" "}
        <section className="space-y-3">
          <h2>
            {saved ? "Sản phẩm đã có trong kho" : "Nhận diện sản phẩm Shopee"}
          </h2>
          {saved ? (
            <>
              <div className="with-photo">
                <Photo p={saved} onFind={find} />
                <div>
                  <b>{saved.name}</b>
                  <small>
                    {saved.code} · {money(saved)}
                  </small>
                </div>
              </div>
              <Link p={saved} />
            </>
          ) : (
            <>
              <p>
                Đã điền liên kết bạn mở. Nhấn nút bên dưới để thử lấy ảnh từ
                Shopee và kiểm tra thông tin trước khi lưu.
              </p>
              <ShareEntry initial={shared} preview={reviewProduct} />
              <small>
                Nếu liên kết không trả về ảnh, chọn Nhập trang từ Safari để dùng
                bản lưu của trang sản phẩm.
              </small>
            </>
          )}
          <button className="accent w-full" onClick={closeShare}>
            Về danh sách săn hàng
          </button>
        </section>
      </>
    );
  return (
    <div className="space-y-4">
      {dialogs}
      <Finder
        openResearchTask={openResearchTask}
        sourceTarget={target}
        beginner={{ data, save, openDraft: editDraft }}
        prepare={draftAction({ data, save }, editDraft)}
        {...sources}
        products={products}
        team={team}
        campaign={campaign}
        approve={(p) => insert([p], true)}
      />
      <Brief
        campaign={campaign}
        score={setEdit}
        data={data}
        save={save}
        editDraft={editDraft}
      />
      <Scout
        {...sources}
        remember={setPrimary}
        updatePhoto={updatePhoto}
        products={products}
        insert={insert}
        preview={reviewProduct}
      />
      <section>
        <div className="row">
          <h2>Khám phá cơ hội</h2>
          <button
            className="primary"
            onClick={() =>
              setEdit({
                code: "",
                name: "",
                price: 0,
                url: "",
                category: "",
              })
            }
          >
            + Từ liên kết
          </button>
        </div>
        <p className="my-3">
          Xếp hạng theo số liệu bạn nhập. Chưa lấy dữ liệu trực tiếp từ sàn.
        </p>
        <details>
          <summary>Nhập tệp JSON và xem cách tính điểm</summary>
          <p className="my-2">
            Tải mẫu rồi thay thông tin. Đặt origin thành “Tự nhập” và sample
            thành false khi dùng số liệu của bạn. Sản phẩm mới được thêm vào
            kho. Đặt trường photo hoặc imageUrl bằng URL ảnh HTTPS từ nguồn.
          </p>
          <a
            download="san-pham.json"
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(JSON.stringify([template], null, 2))
            }
          >
            Tải mẫu JSON
          </a>
          <label>
            Nhập sản phẩm từ tệp
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  const batch = z
                    .array(z.preprocess(catalogPhoto, product))
                    .min(1)
                    .parse(JSON.parse(await file.text()));
                  if (confirm("Thêm " + batch.length + " sản phẩm vào kho?"))
                    insert(batch);
                } catch {
                  alert("Tệp không hợp lệ. Hãy kiểm tra theo mẫu.");
                }
              }}
            />
          </label>
          <p>
            Nhu cầu đạt tối đa ở 1.000 lượt/tháng. Tăng trưởng từ −50% đến +50%
            tương ứng 0–20 điểm, thiếu tháng gốc được 0 điểm. Hoa hồng tối đa
            điểm ở 20%. Uy tín và nội dung tính thuận, cạnh tranh tính nghịch.
            Làm tròn từng tiêu chí.
          </p>
        </details>
      </section>
      {compared.length === 2 && (
        <section>
          <div className="row">
            <h2>So sánh</h2>
            <button onClick={() => choose([])}>Bỏ chọn</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {compared.map((p) => {
              const r = p.research!;
              const a = assess(r);
              return (
                <div key={p.code}>
                  <div>
                    <Photo p={p} />
                  </div>
                  <b>
                    {p.name} · {a.total}/100
                  </b>
                  <p>
                    {r.supplier} ·{" "}
                    {r.sample
                      ? "Mô phỏng"
                      : p.origin === "Danh mục"
                        ? "Danh mục"
                        : "Tự nhập"}
                  </p>
                  <p>
                    {money(p)} · {r.commission}%
                  </p>
                  {criteria.map((c, i) => (
                    <small key={c}>
                      {c} · {a.points[i]}/{weights[i]}
                    </small>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3">Sản phẩm trong kho</h2>
        <input
          placeholder="Tên, ngành hàng, nhà cung cấp…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p className="my-3">
          {list.length} sản phẩm · Chọn hai mục đã chấm để so sánh.
        </p>
        {list.map((p) => {
          const r = p.research;
          return (
            <div className="py-4 border-t border-slate-400/20" key={p.code}>
              <div className="with-photo">
                <Photo p={p} onFind={find} />
                <div>
                  <b>{p.name}</b>
                  <small>
                    {p.code} · {p.category} · {p.origin ?? "Chưa rõ nguồn"}
                  </small>
                  <div className="row mt-1">
                    <b className="text-sm">{money(p)}</b>
                    <span className="tag s2">
                      {r ? score(p) + "/100" : "Chưa chấm"}
                    </span>
                  </div>
                </div>
              </div>
              {r && (
                <p className="my-2">
                  {r.supplier} ·{" "}
                  {r.sample
                    ? "Mô phỏng"
                    : p.origin === "Danh mục"
                      ? "Danh mục"
                      : "Tự nhập"}{" "}
                  · {r.now} lượt ({assess(r).trend}) · Hoa hồng {r.commission}%
                </p>
              )}
              <Link p={p} />
              <div className="row">
                <button className="accent" onClick={() => setEdit(p)}>
                  {r ? "Sửa đánh giá" : "Chấm điểm"}
                </button>
                {r && (
                  <label>
                    <input
                      type="checkbox"
                      checked={chosen.includes(p.code)}
                      onChange={(e) => {
                        if (e.target.checked && chosen.length === 2)
                          return alert("Chỉ chọn hai sản phẩm");
                        choose(
                          e.target.checked
                            ? [...chosen, p.code]
                            : chosen.filter((c) => c !== p.code),
                        );
                        if (e.target.checked && chosen.length === 1)
                          window.scrollTo(0, 0);
                      }}
                    />{" "}
                    So sánh
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function NewProduct({
  draft,
  fromFile,
}: {
  draft?: Product;
  fromFile: (p: Product) => void;
}) {
  const [info, suggest] = useState<Listing>({});
  const labels = {
    code: "Mã sản phẩm",
    name: "Tên sản phẩm",
    category: "Nhóm",
    price: "Giá (đồng)",
  };
  type Field = keyof typeof labels;
  const [manual, setField] = useState<Partial<Record<Field, string>>>({});
  const name = draft?.name || info.name || "";
  const values = {
    code: draft?.code || "",
    name,
    category: draft?.category || category(name) || "",
    price: draft?.price || info.price || "",
  };
  return (
    <>
      <ProductSource item={draft} suggest={suggest} fromFile={fromFile} />
      {(Object.keys(labels) as Field[]).map((k) => (
        <label key={k}>
          {labels[k]}
          <input
            required
            name={k}
            type={k === "price" ? "number" : "text"}
            value={manual[k] ?? values[k]}
            onChange={(e) => setField({ ...manual, [k]: e.target.value })}
          />
        </label>
      ))}
    </>
  );
}
