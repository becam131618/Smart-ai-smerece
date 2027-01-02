import { ledgerPermission } from "@/lib/permissions";
import { transaction, type Task } from "@/lib/db";
import { postLedger } from "@/lib/actions";
import { forecast } from "@/lib/finance";
import { actuals, ledgerLabels, type Entry } from "@/lib/ledger";

const money = (amount: bigint) => amount.toLocaleString("vi-VN") + " đ";

export async function Ledger({ task, edit, today }: { task: Task; edit: boolean; today: string }) {
  const {entries,permissions} = await transaction(async (db,user) => ({permissions:user?.permissions??[],entries:(await db.query<Entry>(
    "select id,kind,amount::text,day::text,due::text,parent,note,void_reason from studio.ledger where task_id=$1 order by day desc,created_at desc",
    [task.id])).rows}));
  const data = actuals(entries, today);
  const names = new Map(entries.map(e => [e.id, e.note]));
  const plan = task.dossier.finance && forecast(task.dossier.finance);
  const enabled = (edit || permissions.includes("finance.void") || permissions.includes("finance.debt")) && !task.paused;
  function entryForm(kind: keyof typeof ledgerLabels | "void", ref?: string, minDay?: string, max?: bigint) {
    if (!permissions.includes(ledgerPermission(kind))) return null;
    const cancel = kind === "void";
    const label = cancel ? "Hủy bản ghi" : ledgerLabels[kind];
    return <details key={kind}>
      <summary>{label}</summary>
      <form className="stack" action={postLedger}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="version" value={task.version} />
        <input type="hidden" name="kind" value={kind} />
        {ref && <input type="hidden" name="ref" value={ref} />}
        {!cancel && <>
          <label>Số tiền (đồng)<input required name="amount" type="number" min="1" max={max?.toString() ?? "999999999999"} /></label>
          <label>Ngày phát sinh<input required name="day" type="date" min={minDay} max={today} defaultValue={today} /></label>
          {(kind === "receivable" || kind === "payable") &&
            <label>Hạn thanh toán<input required name="due" type="date" max="9999-12-31" /></label>}
        </>}
        <label>{cancel ? "Lý do hủy" : "Diễn giải"}<input required name="detail" maxLength={300} /></label>
        <label className="row"><input style={{width:"auto"}} required type="checkbox" name="confirm" value="yes" /> Đã đối chiếu chứng từ</label>
        <button className="primary">{cancel ? "Xác nhận hủy" : "Xác nhận ghi sổ"}</button>
      </form>
    </details>;
  }
  return <section id="ledger" className="panel stack" aria-label="Sổ thu chi và công nợ">
    <h3>Sổ thu chi và công nợ</h3>
    <strong>{task.title}</strong>
    <small>Thực tế nhập tay theo nhiệm vụ, lũy kế đến {today}. Không chuyển tiền. Chỉ nhập khoản đã phát sinh, tránh thông tin cá nhân.</small>
    {enabled && <div className="recommendation stack">
      <b>Ghi khoản mới</b>
      <small>Lưu dự toán đang sửa trước khi ghi sổ. Ngày đến hạn không được trước ngày phát sinh. Khi trả nợ, dùng Thanh toán công nợ tại dòng gốc.</small>
      {entryForm("income")}{entryForm("expense")}{entryForm("receivable")}{entryForm("payable")}
    </div>}
    {!data.count ? <p>Chưa có số liệu thực tế còn hiệu lực.</p> : <>
      <div className="reportMetrics">
        <div>Đã thu<strong>{money(data.received)}</strong></div>
        <div>Đã chi<strong>{money(data.spent)}</strong></div>
        <div>Dòng tiền ròng<strong>{money(data.net)}</strong></div>
        <div>Còn phải thu<strong>{money(data.receivable)}</strong></div>
        <div>Còn phải trả<strong>{money(data.payable)}</strong></div>
      </div>
      <h4>Đối chiếu với dự báo đã lưu</h4>
      <small>Doanh thu và chi phí gồm cả công nợ phát sinh. Chênh lệch bằng thực tế trừ dự báo toàn kỳ. Chỉ nhập hoa hồng với tiếp thị liên kết.</small>
      {(["revenue", "costs", "profit"] as const).map((key, i) => <div key={key}>
        <strong>{["Doanh thu", "Chi phí", "Lợi nhuận"][i]} thực tế · {money(data[key])}</strong>
        {plan && <p>Dự báo {money(plan[key])} · Chênh lệch {money(data[key] - plan[key])}</p>}
      </div>)}
      {!plan && <small>Chưa có dự báo đầy đủ để tính chênh lệch.</small>}
    </>}
    {entries.length > 0 && <h4>Lịch sử ghi sổ</h4>}
    {data.rows.map(row => <article className="entry stack" key={row.id}>
      <strong>{row.day} · {ledgerLabels[row.kind]} · {money(BigInt(row.amount))}</strong>
      <p>{row.note}</p>
      {row.parent && <small>Khoản gốc · {names.get(row.parent)}</small>}
      {row.void_reason ? <small>Đã hủy · {row.void_reason}</small> : <>
        {row.due && <>
          <small>Hạn {row.due} · Đã thanh toán {money(row.settled)}</small>
          <strong>{!row.remaining ? "Đã tất toán" : (row.overdue ? "Quá hạn" : "Còn nợ") + " · " + money(row.remaining)}</strong>
          {enabled && row.remaining > 0n && entryForm("payment", row.id, row.day, row.remaining)}
        </>}
        {enabled && (!row.settled ? entryForm("void", row.id) : <small>Hủy các lần thanh toán trước nếu cần hủy khoản gốc.</small>)}
      </>}
    </article>)}
  </section>;
}
