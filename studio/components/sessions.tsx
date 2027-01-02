import { transaction } from "@/lib/db";
import { endSessions } from "@/lib/session-actions";

export async function Sessions() {
  const rows = await transaction(async db => (await db.query("select * from studio.my_sessions()")).rows);
  const date = (time: Date | null) => time?.toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}) ?? "Chưa ghi nhận";
  return <section className="panel stack">
    <h3>Phiên đăng nhập</h3>
    {rows.map(row => <form key={row.sid} action={endSessions}>
      <strong>{row.current_one ? "Phiên hiện tại" : "Phiên khác"} · {row.external_auth ? "Supabase thử nghiệm" : "Studio"}</strong>
      <p>Đăng nhập {date(row.started)} · Hoạt động gần nhất {date(row.last_seen)} (GMT+7)</p>
      {!row.current_one && <button name="session" value={row.sid}>Thu hồi phiên Studio</button>}
    </form>)}
    <form action={endSessions}><button name="session" value="all">Đăng xuất tất cả phiên Studio</button></form>
  </section>;
}
