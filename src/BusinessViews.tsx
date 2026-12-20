import { SettlementPanel } from "./SettlementPanel";
import { scopedOrders } from "./productFlow";
import { itemKey } from "./orderIdentity";
import { orderIndex, productId } from "./orderIdentity";
import { knownCampaigns } from "./campaignBudget";
import { CampaignComparison } from "./CampaignComparison";
import { PerformancePanel } from "./PerformancePanel";
import { OrderImport } from "./OrderImport";
import { FinanceView, OrderFields } from "./FinanceView";
import { BudgetInputs } from "./ConsultationForm";
import { resolveInterest } from "./consulting";
import { Photo } from "./Photo";
import { useState } from "react";
import { Plus, Trash2, Pencil, Users, ChartColumn } from "lucide-react";
import { normalize, type Props } from "./model";
import {
  customer,
  budgetLabel,
  formBudget,
  due,
  phases,
  removeCustomer,
  order,
  report,
  today,
  type Order,
  type Customer,
} from "./business";
type View = Props & { now: number };
const money = (n: number) => n.toLocaleString("vi-VN") + " ₫";
const stamp = (date: string) => date.split("-").reverse().join("/");
function Products({ data }: Pick<Props, "data">) {
  return (
    <datalist id="catalog">
      {data.products.map((p) => (
        <option key={p.code} value={p.code + " · " + p.name} />
      ))}
    </datalist>
  );
}
export function Customers({
  data,
  save,
  now,
  target,
  consult,
}: View & { consult: (id: string) => void }) {
  const [edit, select] = useState<Customer | null | undefined>(() =>
      target === "new" ? null : data.customers.find((c) => c.id === target),
    ),
    [q, search] = useState(""),
    [only, filter] = useState(false);
  const day = today(now);
  const list = data.customers
    .filter(
      (c) =>
        (!only || due(c, day)) &&
        normalize([c.name, c.contact, c.interest, c.need].join(" ")).includes(
          normalize(q),
        ),
    )
    .sort(
      (a, b) =>
        Number(due(b, day)) - Number(due(a, day)) ||
        (a.follow || "z").localeCompare(b.follow || "z"),
    );
  return (
    <div className="space-y-4">
      <Products data={data} />
      <section>
        <div className="row">
          <h2 className="flex gap-2 items-center">
            <Users /> Hồ sơ ({data.customers.length})
          </h2>
          <button className="primary" onClick={() => select(null)}>
            <Plus /> Thêm khách
          </button>
        </div>
        <p className="my-3">
          Chỉ lưu thông tin được khách đồng ý. Dữ liệu và bản sao lưu trên thiết
          bị không được mã hóa. Không gửi tin nhắn.
        </p>
        <input
          placeholder="Tìm tên, liên hệ, nhu cầu, sản phẩm"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            checked={only}
            onChange={(e) => filter(e.target.checked)}
          />{" "}
          Chỉ khách đến hẹn ({data.customers.filter((c) => due(c, day)).length})
        </label>
        {!list.length && <p>Chưa có khách phù hợp.</p>}
        {list.map((c) => (
          <article className="border-t border-slate-400/20 py-4" key={c.id}>
            <div className="row">
              <b>{c.name}</b>
              <span className="tag s1">{c.phase}</span>
            </div>
            <p>{c.contact}</p>
            <p>{c.need}</p>
            {c.budget && <b>{budgetLabel(c.budget)}</b>}
            <Photo p={resolveInterest(data.products, c.interest)} />
            <small>{c.interest && "Quan tâm · " + c.interest}</small>
            {c.follow && c.phase !== "Ngừng chăm sóc" && (
              <b
                className={
                  "inline-block my-2 tag " + (due(c, day) ? "s0" : "s2")
                }
              >
                {c.follow < day
                  ? "Quá hẹn"
                  : c.follow === day
                    ? "Hôm nay"
                    : "Hẹn"}{" "}
                · {stamp(c.follow)}
              </b>
            )}
            <details>
              <summary>Lịch sử tư vấn ({c.notes.length})</summary>
              {c.notes.map((n, i) => (
                <div key={i} className="my-2">
                  <small>{n.time}</small>
                  <p className="whitespace-pre-wrap">{n.body}</p>
                </div>
              ))}
            </details>
            {c.phase !== "Ngừng chăm sóc" && (
              <button
                className="primary w-full mt-2"
                onClick={() => consult(c.id)}
              >
                Tiếp tục tư vấn
              </button>
            )}
            <div className="row mt-2">
              <button className="accent" onClick={() => select(c)}>
                <Pencil /> Cập nhật & ghi chú
              </button>
              <button
                title="Xóa khách"
                onClick={() =>
                  confirm(
                    "Xóa hồ sơ và ghi chú? Đơn hàng được giữ lại và bỏ liên kết với khách.",
                  ) && save(removeCustomer(data, c.id))
                }
              >
                <Trash2 />
              </button>
            </div>
          </article>
        ))}
      </section>
      {edit !== undefined && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const f = Object.fromEntries(form);
              const note = String(f.note).trim();
              const parsed = customer.safeParse({
                ...f,
                budget: formBudget(form),
                id:
                  edit?.id ??
                  crypto.getRandomValues(new Uint32Array(4)).join("-"),
                notes: [
                  ...(note
                    ? [{ body: note, time: new Date().toLocaleString("vi-VN") }]
                    : []),
                  ...(edit?.notes ?? []),
                ],
              });
              if (!parsed.success) return alert("Kiểm tra tên và ngày hẹn.");
              save({
                customers: [
                  parsed.data,
                  ...data.customers.filter((c) => c.id !== edit?.id),
                ],
              });
              if (
                (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                  "value",
                ) === "consult" &&
                parsed.data.phase !== "Ngừng chăm sóc"
              )
                consult(parsed.data.id);
              select(undefined);
              search("");
              filter(false);
            }}
          >
            <h2>{edit ? "Cập nhật khách hàng" : "Thêm khách hàng"}</h2>
            <label>
              Tên hoặc biệt danh
              <input required name="name" defaultValue={edit?.name} />
            </label>
            <label>
              Liên hệ (tùy chọn)
              <input name="contact" defaultValue={edit?.contact} />
            </label>
            <label>
              Nhu cầu
              <input name="need" defaultValue={edit?.need} />
            </label>
            <BudgetInputs budget={edit?.budget} />
            <label>
              Sản phẩm quan tâm
              <input
                list="catalog"
                name="interest"
                defaultValue={edit?.interest}
              />
            </label>
            <label>
              Giai đoạn
              <select name="phase" defaultValue={edit?.phase}>
                {phases.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Ngày hẹn tiếp theo
              <input type="date" name="follow" defaultValue={edit?.follow} />
            </label>
            <label>
              Thêm ghi chú tư vấn
              <textarea name="note" />
            </label>
            <div className="row">
              <button type="button" onClick={() => select(undefined)}>
                Hủy
              </button>
              <button className="primary">Lưu hồ sơ</button>
            </div>
            {edit && edit.phase !== "Ngừng chăm sóc" && (
              <button className="accent w-full" value="consult">
                Lưu và tiếp tục tư vấn
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
export function Reports({
  productCode,
  all,
  data,
  save,
  now,
  target,
  team,
}: View & {
  productCode?: string;
  all: () => void;
  team: (code: string) => void;
}) {
  const [edit, select] = useState<Order | null | undefined>(
      target === "new"
        ? null
        : target?.startsWith("order:")
          ? data.orders.find((o) => o.ref === target.slice(6))
          : undefined,
    ),
    [month, filter] = useState("");
  const index = orderIndex(data.products);
  const product = data.products.find((p) => p.code === productCode);
  if (productCode && !product)
    return (
      <section>
        Sản phẩm không còn trong kho.{" "}
        <button className="accent" onClick={all}>
          Xem toàn bộ báo cáo
        </button>
      </section>
    );
  const stats = report(
    product ? scopedOrders(data, product.code) : data.orders,
    month,
    index.label,
  );
  const photos = new Map(
    stats.rows.map((o) => [index.label(o), index.find(o)]),
  );
  const unknown = stats.rows.filter((o) => !o.kind);
  return (
    <div className="space-y-4">
      <Products data={data} />
      {product ? (
        <section>
          <h2>Báo cáo sản phẩm</h2>
          <div className="with-photo my-2">
            <Photo p={product} compact />
            <b>{itemKey(product)}</b>
          </div>
          <small>
            Chỉ tính đơn đã ghi khớp sản phẩm. Lịch và tư vấn mô phỏng không tạo
            đơn.
          </small>
          <button className="accent min-h-11" onClick={all}>
            Xem toàn bộ báo cáo và nhập CSV
          </button>
        </section>
      ) : (
        <OrderImport data={data} save={save} reset={() => filter("")} />
      )}
      <section>
        <div className="row">
          <h2 className="flex gap-2 items-center">
            <ChartColumn /> Đơn hàng
          </h2>
          <button className="primary" onClick={() => select(null)}>
            <Plus /> Ghi đơn
          </button>
        </div>
        <p className="my-3">
          Dữ liệu nhập tay hoặc từ tệp CSV. Chỉ ghi thu nhập của đơn hoàn tất.
          Giá trị đơn hàng có thể khác thu nhập của bạn.
        </p>
        <label>
          Tháng đặt hàng · để trống xem tất cả
          <input
            type="month"
            value={month}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        {month && (
          <button className="accent" onClick={() => filter("")}>
            Xem tất cả
          </button>
        )}
        <div className="grid sm:grid-cols-2 gap-3 my-4">
          {[
            ["Giá trị đơn hoàn tất", money(stats.amount)],
            ["Hoa hồng ghi nhận", money(stats.commission)],
          ].map(([title, value]) => (
            <div className="bg-teal-500/10 rounded-xl p-4" key={title}>
              <small>{title}</small>
              <b className="text-xl">{value}</b>
            </div>
          ))}
        </div>
        <p>
          {stats.count}/{stats.rows.length} đơn hoàn tất
        </p>
        {unknown.length > 0 && (
          <button className="accent" onClick={() => select(unknown[0])}>
            {unknown.length} đơn chưa phân loại · Chọn loại để đối soát hoa hồng
          </button>
        )}
        <SettlementPanel
          target={target}
          key={"settlement-" + month}
          rows={stats.rows}
          data={data}
          save={save}
          edit={select}
          scoped={!!product || !!month}
        />
        <datalist id="campaign-codes">
          {knownCampaigns(data).map((code) => (
            <option key={code} value={code} />
          ))}
        </datalist>
        <CampaignComparison
          month={month}
          scoped={!!product}
          key={JSON.stringify([month, productCode])}
          orders={stats.rows}
          data={data}
          now={now}
          edit={select}
          team={team}
        />
        <PerformancePanel
          initial={
            target?.startsWith("decision:") ? target.slice(9) : undefined
          }
          key={month}
          orders={stats.rows}
          data={data}
          now={now}
          edit={select}
          team={team}
        />
        {!product && (
          <FinanceView data={data} save={save} month={month} now={now} />
        )}
        {stats.items.length > 0 && (
          <h3 className="mt-4">Giá trị theo sản phẩm</h3>
        )}
        {stats.items.map(([item, amount]) => (
          <div className="my-3" key={item}>
            <div className="row">
              <Photo p={photos.get(item)} />
              <b>{item}</b>
              <span>{money(amount)}</span>
            </div>
            <div className="h-2 bg-teal-500/10 rounded mt-1">
              <div
                className="h-full rounded bg-teal-500"
                style={{ width: (100 * amount) / stats.amount + "%" }}
              />
            </div>
          </div>
        ))}
      </section>
      <section>
        <h2>Sổ đơn hàng</h2>
        {!stats.rows.length && <p>Chưa có đơn trong kỳ.</p>}
        {stats.rows.map((o) => (
          <article key={o.ref} className="py-3 border-b border-slate-400/20">
            <div className="row">
              <b>
                {o.ref} · {stamp(o.date)}
              </b>
              <span className="tag s1">{o.status}</span>
            </div>
            <Photo p={index.find(o)} />
            <p>
              {index.label(o)} · {money(o.amount)}
            </p>
            <small>
              {o.campaignCode && "Chiến dịch " + o.campaignCode + " · "}
              {o.source && o.source + " · "}
              {o.kind ?? "Chưa phân loại"} · Chi phí{" "}
              {o.cost == null ? "chưa nhập" : money(o.cost)} ·{" "}
              {o.kind !== "Bán trực tiếp" &&
                "Hoa hồng " +
                  money(o.commission) +
                  (o.paid
                    ? " (đã nhận)"
                    : o.kind && o.status === "Hoàn tất" && o.commission
                      ? " (chưa nhận)"
                      : "") +
                  " · "}
              {data.customers.find((c) => c.id === o.customerId)?.name ??
                "Không gắn khách"}
            </small>
            <div className="row">
              <button className="accent" onClick={() => select(o)}>
                <Pencil /> Sửa đơn
              </button>
              <button
                title="Xóa đơn"
                onClick={() =>
                  confirm("Xóa đơn " + o.ref + "?") &&
                  save({ orders: data.orders.filter((x) => x.ref !== o.ref) })
                }
              >
                <Trash2 />
              </button>
            </div>
          </article>
        ))}
      </section>
      {!product && (
        <section>
          <h2>Hoạt động trên thiết bị · Toàn thời gian</h2>
          <p className="my-2">
            Bao gồm dữ liệu mẫu và mô phỏng. Không tính vào giá trị đơn hàng.
          </p>
          <p>
            {data.products.length} sản phẩm ·{" "}
            {data.products.filter((p) => p.affiliate).length} liên kết tiếp thị
          </p>
          <p>
            {data.customers.length} khách ·{" "}
            {data.drafts.filter((d) => d.approved).length}/{data.drafts.length}{" "}
            bản đã duyệt ·{" "}
            {data.posts.filter((p) => p.completed !== undefined).length} lượt
            đăng mô phỏng
          </p>
          <h3 className="mt-4">Nhiệm vụ hoàn thành theo nhân viên</h3>
          {data.agents.map((a, i) => {
            const tasks = data.tasks.filter((t) => t.agent === i);
            return (
              <div className="row py-2" key={i}>
                <span>{a.name}</span>
                <b>
                  {tasks.filter((t) => t.stage === "Hoàn thành").length}/
                  {tasks.length}
                </b>
              </div>
            );
          })}
        </section>
      )}
      {edit !== undefined && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              const chosen = index.labels.get(String(f.item));
              const imported = edit?.source === "Shopee CSV";
              if (
                imported &&
                !edit.productId &&
                f.linkStock === "on" &&
                (!chosen || chosen.origin === "Mẫu" || chosen.research?.sample)
              )
                return alert("Chọn đúng mã và tên hàng thật trong kho.");
              const linkStock = !imported || f.linkStock === "on";
              const result = order.safeParse({
                ...f,
                source: edit?.source,
                sourceItem: edit?.sourceItem,
                ref: imported ? edit.ref : f.ref,
                variantId: edit?.variantId,
                productId:
                  (imported && edit.productId) ||
                  (edit?.item === f.item && edit?.productId) ||
                  (linkStock &&
                  chosen &&
                  chosen.origin !== "Mẫu" &&
                  !chosen.research?.sample
                    ? productId(chosen)
                    : undefined),
                amount: Number(f.amount),
                campaignCode:
                  f.kind === "Affiliate"
                    ? String(f.campaignCode ?? "").trim() || undefined
                    : undefined,
                kind: f.kind || undefined,
                cost: f.cost ? Number(f.cost) : undefined,
                paid: f.paid === "on",
                commission: Number(f.commission ?? 0),
              });
              if (!result.success || result.data.date > today())
                return alert(
                  "Kiểm tra ngày, mã, sản phẩm và hoa hồng. Chỉ đánh dấu đã nhận với hoa hồng dương của đơn Affiliate hoàn tất, không vượt giá trị đơn.",
                );
              const o = result.data;
              if (
                data.orders.some((x) => x.ref === o.ref && x.ref !== edit?.ref)
              )
                return alert("Mã đơn đã tồn tại.");
              save({
                orders: [o, ...data.orders.filter((x) => x.ref !== edit?.ref)],
              });
              select(undefined);
              if (month && !o.date.startsWith(month))
                filter(o.date.slice(0, 7));
            }}
          >
            <h2>{edit ? "Sửa đơn" : "Ghi đơn đã phát sinh"}</h2>
            <label>
              Mã đơn
              <input
                required
                name="ref"
                readOnly={!!edit?.source}
                defaultValue={edit?.ref}
              />
              {edit?.source && (
                <small>Mã đơn Shopee được khóa để tránh nhập trùng.</small>
              )}
            </label>
            <label>
              Ngày đặt
              <input
                required
                type="date"
                name="date"
                max={today(now)}
                defaultValue={edit?.date ?? today(now)}
              />
            </label>
            <label>
              Khách hàng
              <select name="customerId" defaultValue={edit?.customerId}>
                <option value="">Không gắn khách</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.contact}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sản phẩm hoặc nhóm hàng
              <input
                required
                list="catalog"
                readOnly={!!edit?.source && !!edit.productId}
                name="item"
                defaultValue={edit?.item ?? (product ? itemKey(product) : "")}
              />
              {edit?.productId && (
                <small>
                  {edit.productId}{" "}
                  {edit.variantId && " · Phân loại " + edit.variantId}
                </small>
              )}
            </label>
            {edit?.source && !edit.productId && (
              <label>
                <input type="checkbox" name="linkStock" /> Xác nhận ghép đơn với
                mã và tên đã chọn trong kho
              </label>
            )}
            <label>
              Giá trị đơn (đồng)
              <input
                required
                type="number"
                min="1"
                name="amount"
                defaultValue={edit?.amount}
              />
            </label>
            <OrderFields order={edit} />
            <div className="row">
              <button type="button" onClick={() => select(undefined)}>
                Hủy
              </button>
              <button className="primary">Lưu đơn</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
