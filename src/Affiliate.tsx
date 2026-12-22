import { LinkCheck, LinkEvidence } from "./LinkCheck";
import { auditLink } from "./linkAudit";
import { Photo } from "./Photo";
import { Campaign } from "./Campaign";
import { Brand } from "./Brand";
import { AffiliateStart } from "./AffiliateStart";
import { useState } from "react";
import { affiliateRows, review } from "./affiliate";
import { type Props } from "./model";
import { Link } from "./Products";
import Papa from "papaparse";
import { Link2 } from "lucide-react";
export function Affiliate({
  openTask,
  target,
  data,
  save,
  editDraft,
  report,
  productCode,
}: Props & {
  openTask: (id: string) => void;
  report: (code: string) => void;
  productCode?: string;
  editDraft: (id: string) => void;
}) {
  const { products } = data;
  const [rows, load] = useState<ReturnType<typeof affiliateRows>>([]);
  const [selected, select] = useState<string[]>([]);
  const [code, pick] = useState(productCode ?? products[0]?.code ?? "");
  const linked = products.filter((p) => p.affiliate);
  const checks = review(rows, products);
  const active = products.find((p) => p.code === code);
  function reset() {
    load([]);
    select([]);
  }
  function apply() {
    const updates = review(rows, products).flatMap((c) =>
      c.product && selected.includes(c.code) ? [c.product] : [],
    );
    if (updates.length !== selected.length) {
      select([]);
      alert("Có liên kết không còn hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }
    const manual = updates.filter(
      (p) => auditLink(p).status === "manual",
    ).length;
    if (
      !updates.length ||
      !confirm(
        (manual
          ? "Xác nhận bạn đã mở và kiểm tra đúng sản phẩm cho " +
            manual +
            " liên kết chưa đủ mã. "
          : "") +
          "Áp dụng " +
          updates.length +
          " liên kết tiếp thị đã chọn?",
      )
    )
      return;
    save({
      products: products.map(
        (p) => updates.find((x) => x.code === p.code) ?? p,
      ),
    });
    reset();
  }
  function template() {
    const csv = Papa.unparse(
      products.map((p) => ({
        "Mã sản phẩm": p.code,
        Tên: p.name,
        "Nền tảng": "",
        "Liên kết tiếp thị": "",
        "Hoa hồng": "",
      })),
      { escapeFormulae: true },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "tiep-thi.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return (
    <div className="space-y-4">
      <LinkCheck
        target={target}
        data={data}
        editDraft={editDraft}
        report={report}
        choose={(p) => {
          pick(p.code);
          reset();
          requestAnimationFrame(() =>
            document.getElementById("affiliate-form")?.scrollIntoView(),
          );
        }}
      />
      <Campaign
        openTask={openTask}
        target={target}
        productCode={productCode}
        data={data}
        save={save}
        editDraft={editDraft}
      />
      <Brand data={data} save={save} />
      <AffiliateStart />
      <section>
        <div className="row">
          <h2 className="flex gap-2 items-center">
            <Link2 /> Tiếp thị liên kết
          </h2>
          <span className="tag s2">
            {linked.length}/{products.length} đã gắn
          </span>
        </div>
        <p className="my-3">
          Dùng liên kết từ tài khoản Affiliate của bạn. Chỉ lưu trên thiết bị.
          Hoa hồng thực nhận cần đối soát với sàn.
        </p>
        {!products.length ? (
          <p>Thêm sản phẩm vào kho trước.</p>
        ) : (
          <>
            <form
              id="affiliate-form"
              className="scroll-mt-20"
              onInput={reset}
              key={JSON.stringify([code, active?.affiliate])}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                select([]);
                load([
                  {
                    code,
                    network: String(f.get("network")),
                    url: String(f.get("url")),
                    rate: String(f.get("rate")),
                  },
                ]);
              }}
            >
              <label>
                Sản phẩm
                <select
                  value={code}
                  onChange={(e) => {
                    pick(e.target.value);
                    reset();
                  }}
                >
                  {products.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <Photo p={active} />
              <div className="grid grid-cols-2 gap-3">
                <label>
                  Nền tảng
                  <input
                    name="network"
                    required
                    placeholder="Shopee"
                    defaultValue={active?.affiliate?.network}
                  />
                </label>
                <label>
                  Hoa hồng (%)
                  <input
                    name="rate"
                    required
                    inputMode="decimal"
                    placeholder="Ví dụ 8,5"
                    defaultValue={
                      active?.affiliate?.rate ?? active?.feedCommission
                    }
                  />
                </label>
              </div>
              <label>
                Liên kết tiếp thị
                <input
                  type="url"
                  required
                  name="url"
                  placeholder="https://…"
                  defaultValue={active?.affiliate?.url}
                />
              </label>
              <button className="primary">Kiểm tra trước khi lưu</button>
            </form>
            <details className="mt-4">
              <summary>Ghép hàng loạt bằng CSV</summary>
              <p>
                Tải mẫu theo mã trong kho. Điền ba cột cuối, xóa dòng không dùng
                và lưu CSV UTF-8. Chỉ dùng liên kết công khai, không nhập khóa
                API.
              </p>
              <button className="accent" onClick={template}>
                Tải mẫu theo kho
              </button>
              <label>
                Chọn tệp CSV
                <input
                  type="file"
                  accept=".csv"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    reset();
                    try {
                      if (f.size > 5000000) throw Error();
                      load(affiliateRows(await f.text()));
                    } catch {
                      alert("Kiểm tra cột CSV, tối đa 5 MB và 1.000 dòng.");
                    }
                  }}
                />
              </label>
            </details>
          </>
        )}
      </section>
      {!!checks.length && (
        <section>
          <h2>Duyệt ghép mã</h2>
          <p>
            Kiểm tra đúng sản phẩm và tên miền. Link rút gọn cần kiểm tra thủ
            công. Liên kết đã duyệt được ưu tiên trong tư vấn.
          </p>
          {checks.map(({ product: p, code, error }, i) => (
            <div key={i} className="border-b border-slate-400/20 py-3">
              {p ? (
                <>
                  <Photo p={p} />
                  <b>
                    {code} · {p.name} · {p.origin ?? "Chưa rõ nguồn"}
                  </b>
                  <small>
                    {p.affiliate.network} · {p.affiliate.rate}% · Dự kiến{" "}
                    {Math.round(
                      (p.price * p.affiliate.rate) / 100,
                    ).toLocaleString("vi-VN")}{" "}
                    ₫ mỗi sản phẩm
                  </small>
                  {products.find((x) => x.code === code)?.affiliate && (
                    <p>Sẽ thay liên kết tiếp thị hiện tại.</p>
                  )}
                  <p className="[overflow-wrap:anywhere]">{p.affiliate.url}</p>
                  <LinkEvidence p={p} />
                  {auditLink(p).status === "manual" && (
                    <small>
                      Chỉ chọn sau khi bạn đã kiểm tra đúng đích đến.
                    </small>
                  )}
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.includes(code)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...selected, code]
                            : selected.filter((c) => c !== code),
                        )
                      }
                    />{" "}
                    Chọn {code}
                  </label>
                </>
              ) : (
                <p>
                  {code || "Dòng " + (i + 1)} · {error}
                </p>
              )}
            </div>
          ))}
          <div className="row mt-3">
            <button onClick={reset}>Hủy</button>
            {!!selected.length && (
              <button className="primary" onClick={apply}>
                Áp dụng ({selected.length})
              </button>
            )}
          </div>
        </section>
      )}
      {!!linked.length && (
        <section>
          <h2>Liên kết đã lưu</h2>
          {linked.map((p) => (
            <div className="py-3" key={p.code}>
              <Photo p={p} />
              <b>
                {p.code} · {p.name}
              </b>
              <p>
                {p.affiliate?.network} · {p.affiliate?.rate}%
              </p>
              <div className="row">
                <Link p={p} />
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Gỡ liên kết tiếp thị " +
                          p.code +
                          " và dùng lại liên kết gốc?",
                      )
                    ) {
                      save({
                        products: products.map((x) =>
                          x === p ? { ...p, affiliate: undefined } : x,
                        ),
                      });
                      reset();
                    }
                  }}
                >
                  Gỡ
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
