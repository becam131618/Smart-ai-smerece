import { DraftApproval } from "./DraftApproval";
import { contentPack } from "./contentPack";
import { PackReview } from "./PackReview";
import { DraftActions, type Visit } from "./DraftActions";
import { Photo } from "./Photo";
import { Assist } from "./Assist";
import { editPrompt } from "./assist";
import { buffer, recover, recentDraft, rememberDraft } from "./workspace";
import { LocalEditor } from "./LocalEditor";
import { useState, useEffect } from "react";
import { Clipboard, FilePenLine, Trash2, PenLine } from "lucide-react";
import { type Props, type Product, type Draft, formats } from "./model";
import { compose, current, renderDraft, isPrompt } from "./content";
import { money } from "./services";
export function Studio({
  data,
  go,
  save,
  target,
  productCode,
}: Props & { productCode?: string; go: Visit }) {
  const { products, drafts } = data;
  const initial = productCode
    ? undefined
    : target
      ? drafts.find((d) => d.id === target)
      : (recentDraft(drafts) ?? drafts[0]);
  const [code, pick] = useState(
    productCode ??
      products.find((x) => x.code === initial?.code)?.code ??
      products[0]?.code ??
      "",
  );
  const [pack, group] = useState(false);
  const [format, choose] = useState<Draft["format"]>(formats[0]);
  const [id, open] = useState(initial?.id);
  useEffect(() => {
    if (id) rememberDraft(id);
  }, [id]);
  const [message, tell] = useState("");
  const p = products.find((x) => x.code === code);
  const draft = drafts.find((d) => d.id === id);
  function write(d: Draft) {
    save({ drafts: [d, ...drafts.filter((x) => x.id !== d.id)] });
    open(d.id);
    tell("");
  }
  function show(d: Draft) {
    if (products.some((x) => x.code === d.code)) pick(d.code);
    open(d.id);
    tell("");
    requestAnimationFrame(() =>
      document.getElementById("preview")?.scrollIntoView({ block: "start" }),
    );
  }
  return (
    <div className="space-y-4">
      <section>
        <div className="row">
          <h2 className="flex items-center gap-2">
            <FilePenLine />
            Soạn nội dung
          </h2>
          <span className="tag s2">Mẫu cục bộ</span>
        </div>
        <p className="mt-2">
          Tạo văn bản theo mẫu trên thiết bị. Không tự tạo tệp ảnh, video hay
          đăng bài.
        </p>
        {p ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (pack) {
                try {
                  const batch = contentPack(
                    p,
                    String(f.get("feature")),
                    String(f.get("audience")),
                  );
                  save({ drafts: [...batch, ...drafts] });
                  show(batch[0]);
                } catch (e) {
                  alert((e as Error).message);
                }
                return;
              }
              const d = compose(
                p,
                format,
                String(f.get("feature")),
                String(f.get("audience")),
              );
              if (/https?:\/\//i.test(d.body))
                return alert(
                  "Hãy bỏ URL trong nội dung. Liên kết được lấy từ kho.",
                );
              write(d);
              show(d);
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={pack ? "accent" : "primary"}
                aria-pressed={!pack}
                onClick={() => group(false)}
              >
                Từng mục
              </button>
              <button
                type="button"
                className={pack ? "primary" : "accent"}
                aria-pressed={pack}
                onClick={() => group(true)}
              >
                Trọn bộ 7 mục
              </button>
            </div>
            <Photo p={p} />
            <div className="grid gap-x-4 sm:grid-cols-2">
              <label>
                Sản phẩm
                <select value={code} onChange={(e) => pick(e.target.value)}>
                  {products.map((x) => (
                    <option key={x.code} value={x.code}>
                      {x.code} · {x.name}
                    </option>
                  ))}
                </select>
                <small>
                  {money(p)} · {p.origin ?? "Chưa rõ nguồn"} ·{" "}
                  {p.affiliate
                    ? "Có liên kết tiếp thị"
                    : p.url
                      ? "Có liên kết gốc"
                      : "Chưa có liên kết"}
                </small>
              </label>
              {pack ? (
                <small>
                  Gồm bài Facebook, kịch bản TikTok và YouTube Shorts, quảng
                  cáo, tư vấn, câu lệnh tạo ảnh và video.
                </small>
              ) : (
                <label>
                  Định dạng
                  <select
                    value={format}
                    onChange={(e) => choose(e.target.value as Draft["format"])}
                  >
                    {formats.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div key={code}>
              <label>
                Khách hàng mục tiêu (tùy chọn)
                <input
                  name="audience"
                  placeholder="Ví dụ: sinh viên đi học bằng xe buýt"
                  maxLength={160}
                />
              </label>
              <label>
                Điểm nổi bật đã kiểm chứng (tùy chọn)
                <textarea
                  name="feature"
                  rows={2}
                  maxLength={600}
                  placeholder="Chỉ nhập thông tin có căn cứ"
                />
              </label>
            </div>
            <button className="primary">
              <PenLine /> {pack ? "Tạo bộ 7 bản nháp" : "Tạo bản nháp"}
            </button>
          </form>
        ) : (
          <p>Hãy thêm sản phẩm vào kho trước.</p>
        )}
      </section>
      {draft && (
        <Editor
          product={products.find((x) => x.code === draft.code)}
          key={draft.id + draft.updated + String(draft.approved)}
          packReview={
            draft.packId
              ? (dirty) => (
                  <PackReview
                    draft={draft}
                    drafts={drafts}
                    show={show}
                    dirty={dirty}
                    product={products.find((x) => x.code === draft.code)}
                  />
                )
              : undefined
          }
          actions={
            <DraftActions data={data} draft={draft} save={save} go={go} />
          }
          d={draft}
          valid={current(
            draft,
            products.find((x) => x.code === draft.code),
          )}
          write={write}
          tell={tell}
          message={message}
          remove={() => {
            if (!confirm("Xóa bản nháp này?")) return;
            buffer(draft, draft.body);
            const rest = drafts.filter((x) => x.id !== id);
            save({ drafts: rest });
            open(rest[0]?.id);
            tell("");
          }}
        />
      )}
      <section>
        <h2>Thư viện ({drafts.length})</h2>
        {!drafts.length && <p>Bản nháp sẽ xuất hiện ở đây.</p>}
        {drafts.map((d) => (
          <button className="item" key={d.id} onClick={() => show(d)}>
            <Photo
              p={products.find((p) => p.code === d.code && p.name === d.name)}
              compact
            />
            <div className="grow">
              <b>
                {d.format} · {d.name}
              </b>
              <small>
                {d.packId && "Theo bộ · "}
                {d.code} · {new Date(d.updated).toLocaleString("vi-VN")}
              </small>
            </div>
            <span className={"tag " + (d.approved ? "s2" : "s0")}>
              {!current(
                d,
                products.find((x) => x.code === d.code),
              )
                ? "Cần tạo lại"
                : d.approved
                  ? "Đã duyệt"
                  : "Nháp"}
            </span>
          </button>
        ))}
      </section>
    </div>
  );
}
function Editor({
  product,
  actions,
  packReview,
  d,
  valid,
  write,
  remove,
  tell,
  message,
}: {
  product?: Product;
  actions: React.ReactNode;
  packReview?: (dirty: boolean) => React.ReactNode;
  d: Draft;
  valid: boolean;
  write: (d: Draft) => void;
  remove: () => void;
  tell: (s: string) => void;
  message: string;
}) {
  const [body, update] = useState(() => recover(d));
  const [temporary, stored] = useState(true);
  function change(text: string) {
    update(text);
    stored(buffer(d, text));
  }
  const dirty = body !== d.body;
  const text = valid ? renderDraft({ ...d, body }) : body;
  function commit(approved: boolean) {
    if (!body.trim() || /https?:\/\//i.test(body))
      return alert("Nội dung không được trống hoặc chứa URL riêng.");
    buffer(d, d.body);
    write({ ...d, body: body.trim(), approved, updated: Date.now() });
  }
  return (
    <section id="preview">
      {packReview?.(dirty)}
      <div className="row">
        <h2>
          {d.format} · {d.code}
        </h2>
        <button title="Xóa bản nháp" onClick={remove}>
          <Trash2 />
        </button>
      </div>
      <p>
        {d.name} ·{" "}
        {dirty ? "Chưa lưu" : d.approved && valid ? "Đã duyệt" : "Bản nháp"}
      </p>
      {!valid && (
        <p role="alert">
          Thông tin trong kho đã đổi hoặc sản phẩm không còn tồn tại. Tạo bản
          mới trước khi duyệt hoặc sao chép.
        </p>
      )}
      <label>
        Nội dung
        <textarea
          rows={8}
          value={body}
          onChange={(e) => {
            change(e.target.value);
            tell("");
          }}
        />
      </label>
      <small>
        {dirty
          ? temporary
            ? "Đang giữ tạm trong thẻ này. Hãy lưu trước khi đóng."
            : "Không giữ được bản tạm. Hãy lưu ngay."
          : "Chỉnh sửa sẽ cần duyệt lại."}
      </small>
      {dirty && (
        <button
          className="accent block"
          onClick={() => {
            if (confirm("Bỏ các thay đổi chưa lưu?")) change(d.body);
          }}
        >
          Bỏ chỉnh sửa
        </button>
      )}
      {valid && (
        <Assist prompt={(style) => editPrompt(d, body, style)} apply={change} />
      )}
      {valid && <LocalEditor body={body} change={change} />}
      {!isPrompt(d) && !d.link && (
        <p>Chưa có URL. Bài viết sẽ mời khách nhắn tin.</p>
      )}
      <div className="my-4 rounded-xl bg-teal-500/10 p-4">
        <b>Xem trước</b>
        <div className="whitespace-pre-wrap mt-2">{text}</div>
      </div>
      <div className="row">
        {dirty ? (
          <button className="primary" onClick={() => commit(false)}>
            Lưu chỉnh sửa
          </button>
        ) : (
          valid &&
          (!d.approved ? (
            product && (
              <DraftApproval
                p={product}
                d={d}
                label="Duyệt nội dung"
                approve={() => commit(true)}
              />
            )
          ) : (
            <>
              <button onClick={() => commit(false)}>Hủy duyệt</button>
              <button
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text);
                    tell("Đã sao chép");
                  } catch {
                    tell(
                      "Trình duyệt chặn sao chép. Hãy chọn văn bản trong phần xem trước.",
                    );
                  }
                }}
              >
                <Clipboard />
                Sao chép
              </button>
            </>
          ))
        )}
      </div>
      <p role="status">{message}</p>
      {!dirty && actions}
    </section>
  );
}
