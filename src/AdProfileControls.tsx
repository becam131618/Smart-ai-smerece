import { useState } from "react";
import type { Props } from "./model";
import { makeProfile } from "./adProfiles";
import { columns, type AdMapping, type AdReport } from "./adReport";

export function SaveAdProfile({
  report,
  mapping,
  data,
  save,
}: Props & { report: AdReport; mapping: AdMapping }) {
  const [name, setName] = useState("");
  const [notice, tell] = useState("");
  const exists = data.adProfiles.some((p) => p.name === name.trim());
  function store() {
    const next = makeProfile(name, report, mapping);
    if (exists && !confirm("Thay cách ghép cột đã lưu của " + next.name + "?"))
      return;
    save({
      adProfiles: [
        next,
        ...data.adProfiles.filter((p) => p.name !== next.name),
      ],
    });
    tell("Đã thêm mẫu " + next.name + ". Chưa ghi khoản chi.");
    setName("");
  }
  return (
    <details className="py-1">
      <summary>Lưu cách ghép cột cho lần sau</summary>
      <small>
        Chỉ lưu tên nguồn, tiêu đề và cách ghép cột vào dữ liệu ứng dụng và bản
        sao lưu. Không lưu dòng giao dịch hay xác nhận VND trong mẫu.
      </small>
      <label>
        Tên nguồn báo cáo
        <input
          placeholder="Ví dụ: Quảng cáo tháng"
          maxLength={60}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            tell("");
          }}
        />
      </label>
      <button
        className="accent w-full min-h-11"
        disabled={!name.trim()}
        onClick={store}
      >
        {exists ? "Cập nhật mẫu cột" : "Lưu mẫu cột"}
      </button>
      {notice && <small role="status">{notice}</small>}
    </details>
  );
}

export function ManageAdProfiles({ data, save }: Props) {
  if (!data.adProfiles.length) return null;
  return (
    <details>
      <summary>Mẫu cột đã lưu ({data.adProfiles.length})</summary>
      {data.adProfiles.map((p) => (
        <div className="border-t border-slate-400/20 py-2" key={p.name}>
          <b>{p.name}</b>
          {p.fields.map(
            (h, i) =>
              h && (
                <small key={i}>
                  {columns[i]} → {h}
                </small>
              ),
          )}
          <button
            className="accent min-h-11"
            onClick={() => {
              if (
                confirm(
                  "Xóa mẫu " + p.name + "? Các khoản trong sổ vẫn được giữ.",
                )
              )
                save({ adProfiles: data.adProfiles.filter((x) => x !== p) });
            }}
          >
            Xóa mẫu · {p.name}
          </button>
        </div>
      ))}
    </details>
  );
}
