import Link from "next/link";
import { configure } from "@/lib/actions";
import type { Space } from "@/lib/db";
import { actions, staff } from "@/lib/catalog";
export function Admin({ data, m }: { data: Space; m: string }) {
  const { accounts, events, offices } = data;
  const logs = (
    <div className="panel">
      <h3>Nhật ký hệ thống</h3>
      {!events.length && <p>Chưa có sự kiện.</p>}
      {events.slice(0, m === "home" ? 5 : 100).map((e, i) => (
        <div key={i} className="entry">
          {e.name} ·{" "}
          {e.event.replace(/create|pause|resume|approve/g, (a) => actions[a])}
          <p>
            {e.email} ·{" "}
            {e.created_at.toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </p>
        </div>
      ))}
    </div>
  );
  if (m === "home")
    return (
      <div className="stack">
        <div className="cards">
          {[
            ["offices", "Văn phòng", offices.length],
            ["accounts", "Tài khoản", accounts.length],
            [
              "access",
              "Văn phòng đang khóa",
              offices.filter((o) => !o.enabled).length,
            ],
          ].map(([k, title, value]) => (
            <Link href={"?m=" + k} key={k} className="panel">
              <small>{title} ↗</small>
              <h2>{value}</h2>
            </Link>
          ))}
        </div>
        {logs}
      </div>
    );
  if (m === "audit") return logs;
  if (m === "accounts")
    return (
      <section className="panel">
        {accounts.map((u) => (
          <div className="entry" key={u.id}>
            {u.email}
            <p>
              {u.role === "owner"
                ? "Chủ hệ thống"
                : (u.role === "manager" ? "Quản lý" : "Chỉ xem") +
                  " · " +
                  offices.find((o) => o.id === u.office_id)?.name}
            </p>
          </div>
        ))}
        <small>Đổi vai trò cá nhân chưa tích hợp.</small>
      </section>
    );
  if (["access", "limits", "offices"].includes(m))
    return (
      <div className="stack">
        <p>
          Khóa sẽ thu hồi mọi phiên của văn phòng. Để trống hạn mức nếu không
          giới hạn.
        </p>
        {!offices.length && (
          <section className="panel">Chưa có văn phòng.</section>
        )}
        {offices.map((o) => (
          <form className="panel stack" key={o.id} action={configure}>
            <h3>{o.name}</h3>
            <input type="hidden" name="id" value={o.id} />
            <div className="flex flex-wrap gap-4 items-end">
              <label>
                Quyền truy cập
                <select name="enabled" defaultValue={o.enabled ? "yes" : "no"}>
                  <option value="yes">Cho phép</option>
                  <option value="no">Khóa</option>
                </select>
              </label>
              <label>
                Hạn mức nhiệm vụ
                <input
                  name="limit"
                  type="number"
                  min="0"
                  max="100000"
                  defaultValue={o.task_limit ?? ""}
                />
              </label>
              <button className="primary">Lưu thay đổi</button>
            </div>
          </form>
        ))}
      </div>
    );
  return (
    <section className="panel stack">
      {m === "security" && (
        <>
          <h3>{data.user.email}</h3>
          <p>
            Phiên 12 giờ · Phân quyền tại máy chủ và PostgreSQL. Đăng ký công
            khai không cấp quyền chủ hệ thống.
          </p>
        </>
      )}
      {m === "staff" && staff.map((s) => <p key={s}>{s}</p>)}
      <small>Chưa tích hợp cấu hình</small>
    </section>
  );
}
