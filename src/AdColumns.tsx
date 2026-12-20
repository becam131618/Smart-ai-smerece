import { useState } from "react";
import {
  columns,
  needsConfirmation,
  type AdMapping,
  type AdReport,
} from "./adReport";

export function AdColumns({
  report,
  onChange,
  check,
}: {
  report: AdReport;
  onChange: () => void;
  check: (value: AdMapping) => void;
}) {
  const [indices, choose] = useState(report.indices);
  const [confirmed, confirm] = useState(false);
  const ask = needsConfirmation(report, indices);
  const fixed = report.currencies.length > 0;
  return (
    <div className="grid gap-2 rounded-xl bg-slate-400/10 p-3">
      <b>Đối chiếu cột báo cáo</b>
      <small>
        {report.rows.length} dòng · {report.headers.length} cột. Kiểm tra dữ
        liệu dòng đầu. Mỗi dòng cần mã giao dịch riêng, không dùng mã chiến dịch
        thay thế.
      </small>
      {columns.map((title, i) =>
        i === 5 && fixed ? (
          <small key={title}>
            Kiểm tra VND theo tất cả cột tiền tệ ·{" "}
            {report.currencies.map((j) => report.headers[j]).join(", ")}
          </small>
        ) : (
          <label key={title} className="min-w-0">
            {title}
            <select
              className="w-full"
              aria-label={title}
              value={indices[i]}
              onChange={(e) => {
                choose(
                  indices.map((x, n) => (n === i ? Number(e.target.value) : x)),
                );
                confirm(false);
                onChange();
              }}
            >
              <option value={-1}>
                {i === 5 ? "Không có cột tiền tệ" : "Chọn cột"}
              </option>
              {report.headers.map((h, j) => (
                <option
                  key={j}
                  value={j}
                  disabled={report.currencies.includes(j)}
                >
                  {h}
                </option>
              ))}
            </select>
            {indices[i] >= 0 && (
              <small>
                Dòng đầu · {report.rows[0][indices[i]].slice(0, 100) || "Trống"}
              </small>
            )}
          </label>
        ),
      )}
      {ask && (
        <label className="min-h-11">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => {
              confirm(e.target.checked);
              onChange();
            }}
          />{" "}
          Tôi đã kiểm tra toàn bộ số tiền là VND
        </label>
      )}
      <small>
        Không quy đổi ngoại tệ. Dòng có đơn vị trống hoặc khác VND trong cột
        tiền tệ sẽ bị bỏ qua.
      </small>
      <button
        className="accent min-h-11"
        onClick={() => check({ indices, confirmed })}
      >
        Xem trước theo cột đã chọn
      </button>
    </div>
  );
}
