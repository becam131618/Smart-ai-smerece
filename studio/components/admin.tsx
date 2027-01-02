import { PrimaryButton } from "@/components/ui/primary-button";
import Link from "next/link";
import { membership } from "@/lib/member-actions";
import { configure } from "@/lib/actions";
import type { Space } from "@/lib/db";
import { actions, staff, stages } from "@/lib/catalog";
export function Admin({ data, m }: { data: Space; m: string }) {
  const { accounts, events, offices } = data;
  const links = (
    <div className="shortcuts">
      <Link href="?m=access">Quyền truy cập</Link>
      <Link href="?m=limits">Hạn mức</Link>
      <Link href="?m=audit">Nhật ký</Link>
    </div>
  );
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
        <section className="panel stack">
          <h3>Gói thuê và tài nguyên</h3>
          <p>{offices.filter(o => o.task_limit !== null).length} văn phòng đã đặt hạn mức nhiệm vụ.</p>
          <p>Chưa kết nối thanh toán gói thuê. Chưa có số liệu chi phí và doanh thu nền tảng.</p>
        </section>
        {links}
        <section className="panel">
          <h3>Phân bổ hạn mức</h3>
          {offices.length === 0 && <p>Chưa có văn phòng.</p>}
          {offices.slice(0, 5).map((o) => (
            <div className="line justify-between" key={o.id}>
              <strong>{o.name}</strong>
              <small>
                {o.enabled ? "Đang mở" : "Đã khóa"} ·{" "}
                {o.task_limit === null
                  ? "Chưa đặt"
                  : o.task_limit + " nhiệm vụ"}
              </small>
            </div>
          ))}
        </section>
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
            {u.role!=="owner" && <form action={membership}>
              <input type="hidden" name="operation" value="account"/>
              <input type="hidden" name="target" value={u.id}/>
              <button className="outlineBtn" name="active" value={u.enabled?"no":"yes"}>{u.enabled?"Khóa tài khoản":"Mở tài khoản"}</button>
            </form>}
            <p>
              {u.role === "owner"
                ? "Chủ hệ thống"
                : "Văn phòng gốc" +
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
        {links}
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
            <input type="hidden" name="revision" value={o.revision}/>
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
              <PrimaryButton>Lưu thay đổi</PrimaryButton>
            </div>
          </form>
        ))}
      </div>
    );
  const plans: Record<string, string[][]> = {
    plans: [
      ["Trải nghiệm", "Không thu phí · Theo hạn mức văn phòng"],
      ["Chuyên nghiệp", "Dự kiến tích hợp sàn và AI"],
      ["Doanh nghiệp", "Dự kiến hỗ trợ nhiều nhóm"],
    ],
    api: [
      ["Shopee Affiliate", "Dữ liệu sản phẩm và hoa hồng"],
      ["Lazada", "Danh mục tiếp thị"],
      ["TikTok Shop", "Sản phẩm nhà sáng tạo"],
      ["Dịch vụ AI", "Phân tích và soạn nội dung"],
    ],
    scripts: [
      ["Thu thập nguồn", "Chưa có phiên bản được duyệt"],
      ["Đánh giá sản phẩm", "Hiện chấm điểm thủ công"],
      ["Phân phối nội dung", "Chưa cấp quyền đăng"],
    ],
    cost: [
      ["Hạ tầng", "Chưa có hóa đơn máy chủ"],
      ["Dịch vụ AI", "Chưa có dữ liệu tiêu thụ"],
      ["Kết nối sàn", "Chưa nhận dữ liệu đối soát"],
    ],
  };
  if (m === "workflow")
    return (
      <section className="panel stack">
        <h3>Quy trình văn phòng đang sử dụng</h3>
        {stages.map((s, i) => (
          <div key={s} className="line">
            <i>{i + 1}</i>
            {s}
            <small className="ml-auto">
              {i === 4 ? "Lưu lịch sử" : "Quản lý duyệt"}
            </small>
          </div>
        ))}
        <p>Chưa tích hợp chỉnh sửa quy trình.</p>
      </section>
    );
  if (Object.hasOwn(plans, m))
    return (
      <div className="cards">
        {plans[m].map(([label, note]) => (
          <section className="panel stack" key={label}>
            <small>Chưa tích hợp cấu hình</small>
            <h3>{label}</h3>
            <p>{note}</p>
          </section>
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
      {m === "staff" &&
        staff.map((s) => (
          <div className="line justify-between" key={s}>
            {s}
            <small>Chưa kết nối</small>
          </div>
        ))}
      <small>Chưa tích hợp cấu hình</small>
    </section>
  );
}
