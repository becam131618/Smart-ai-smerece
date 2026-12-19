import { roles, type Props } from "./model";
export function AgentEditor({
  data,
  save,
  person,
  pick,
}: Props & { person: number; pick: (value: undefined) => void }) {
  const { agents, tasks } = data;
  const a = agents[person];
  return (
    <div className="overlay">
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const name = String(f.get("name")).trim(),
            permission = String(f.get("permission")).trim();
          if (!name || !permission) return alert("Vui lòng nhập đủ thông tin");
          save({
            agents: agents.map((x, i) =>
              i === person
                ? { ...a, name, permission, active: f.has("active") }
                : x,
            ),
          });
          pick(undefined);
        }}
      >
        <h2>{roles[person]}</h2>
        <label>
          Tên
          <input name="name" defaultValue={a.name} />
        </label>
        <label>
          Quyền hạn mô phỏng
          <input name="permission" defaultValue={a.permission} />
        </label>
        <label>
          <input type="checkbox" name="active" defaultChecked={a.active} /> Nhận
          nhiệm vụ
        </label>
        <h3>Công việc và kết quả</h3>
        {tasks
          .filter((t) => t.agent === person)
          .map((t) => (
            <p key={t.id}>
              {t.title} · {t.stage} {t.result}
            </p>
          ))}
        <details>
          <summary>Lịch sử ({a.history.length})</summary>
          {a.history.map((h, i) => (
            <p key={i}>{h}</p>
          ))}
        </details>
        <div className="row mt-4">
          <button type="button" onClick={() => pick(undefined)}>
            Đóng
          </button>
          <button className="primary">Lưu nhân viên</button>
        </div>
      </form>
    </div>
  );
}
