import type { Space } from "@/lib/db";
import { grants, labels, manages } from "@/lib/permissions";
import { membership } from "@/lib/member-actions";

export function Memberships({data}:{data:Space}) {
  const {user,members,log}=data;
  const scope=user.office_id!;
  function editor(row?:Space["members"][number]) {
    return <form className="stack" action={membership}>
      <input type="hidden" name="scope" value={scope}/>
      <input type="hidden" name="operation" value="member"/>
      <label>Mã tài khoản đã xác nhận<input name="target" required defaultValue={row?.account_id} readOnly={!!row}/></label>
      <label>Vai trò<select name="role" defaultValue={row?.role??"viewer"}>
        <option value="viewer">Chỉ xem</option><option value="member">Thành viên</option><option value="manager">Quản lý</option>
      </select></label>
      <label>Trạng thái<select name="state" defaultValue={row?.status}>
        <option value="active">Hoạt động</option><option value="disabled">Tạm khóa</option><option value="revoked">Thu hồi</option>
      </select></label>
      <small>Chỉ quản lý được cấp quyền ghi và dùng công cụ. Khi cấp quyền ghi, hãy chọn cả quyền xem sổ.</small>
      {Object.entries(grants).map(([key,label])=><label className="row" key={key}>
        <input style={{width:"auto"}} type="checkbox" name="grant" value={key} defaultChecked={row?.permissions.includes(key)}/>{label}
      </label>)}
      <button className="primary">Lưu thành viên</button>
    </form>;
  }
  return <section className="panel stack">
    <h3>Thành viên văn phòng</h3>
    <small style={{overflowWrap:"anywhere"}}>Mã tài khoản của bạn · {user.id}</small>
    {user.role==="workspace_owner" && <>
      {members.map(row=><details key={row.account_id}>
        <summary style={{overflowWrap:"anywhere"}}>{labels[row.role]} · {row.account_id} · {row.status==="active"?"Hoạt động":row.status==="disabled"?"Tạm khóa":"Đã thu hồi"}</summary>
        {row.role!=="workspace_owner" && editor(row)}
      </details>)}
      <details><summary>Thêm tài khoản hiện có</summary>{editor()}</details>
      <details><summary>Nhật ký văn phòng</summary>{log.map((e,i)=><p style={{overflowWrap:"anywhere"}} key={i}>{e.event}</p>)}</details>
    </>}
  </section>;
}

export function AssignedWork({data}:{data:Space}) {
  const {user,tasks}=data;
  if(!manages(user) && user.role!=="member") return null;
  return <>{tasks.filter(t=>!t.paused&&t.stage<4).map(t=><details key={t.id} className="panel">
    <summary>{manages(user)?"Giao thành viên":"Gửi kết quả"} · {t.title}</summary>
    <form action={membership} className="stack">
      <input type="hidden" name="scope" value={user.office_id!}/>
      <input type="hidden" name="target" value={t.id}/>
      <input type="hidden" name="version" value={t.version}/>
      {manages(user)?<label>Mã tài khoản thành viên<input required name="recipient" defaultValue={t.assignee??""}/></label>:
      <label>Kết quả công việc<textarea required name="result" maxLength={500}/></label>}
      <button className="primary" name="operation" value="work">{manages(user)?"Giao cho thành viên":"Gửi kiểm duyệt"}</button>
    </form>
  </details>)}</>;
}
