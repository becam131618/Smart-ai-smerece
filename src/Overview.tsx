import { type Data } from "./model";
import { today } from "./business";
import { useState } from "react";
export function Portrait({ i }: { i: number }) {
  const hair = [
    "#27344a",
    "#41293d",
    "#443731",
    "#392b52",
    "#873f29",
    "#172b3a",
    "#724437",
  ][i];
  const skin = [
    "#e5a476",
    "#ffd5ab",
    "#c68255",
    "#f4b989",
    "#efaa81",
    "#f1b984",
    "#ffcca1",
  ][i];
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className="portrait">
      {i % 2 === 1 || i === 6 ? (
        <rect x="10" y="8" width="40" height="43" rx="18" fill={hair} />
      ) : null}
      <path d="M5 63Q9 43 30 43T55 63" fill="currentColor" />
      <rect x="24" y="37" width="12" height="13" rx="6" fill={skin} />
      <rect x="14" y="11" width="32" height="33" rx="15" fill={skin} />
      <path
        fill={hair}
        d={
          [
            "M13 27Q5 5 31 6Q54 6 46 27L40 16Q33 20 17 17Z",
            "M12 28Q10 2 37 8Q52 12 46 28L33 14Q28 23 12 28",
            "M14 26L8 14L15 15L12 7L23 10Q54-4 46 25L41 18H18Z",
          ][i % 3]
        }
      />
      <g fill={hair}>
        <circle cx="23" cy="28" r="1.7" />
        <circle cx="37" cy="28" r="1.7" />
      </g>
      <path
        d="M26 35Q30 39 34 35"
        stroke="#973e37"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      {i % 3 === 0 && (
        <g stroke={hair} strokeWidth="1.5" fill="none">
          <circle cx="23" cy="28" r="5" />
          <circle cx="37" cy="28" r="5" />
          <path d="M28 28H32" />
        </g>
      )}
    </svg>
  );
}
export function Overview({ data }: { data: Data }) {
  const [sales, set] = useState(false);
  const points = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + i);
    const key = today(day.getTime());
    const value = sales
      ? data.orders
          .filter((o) => o.date === key && o.status === "Hoàn tất")
          .reduce((sum, o) => sum + o.amount, 0)
      : data.posts.filter(
          (p) => p.completed !== undefined && today(p.completed) === key,
        ).length;
    return { day: key.slice(5).split("-").reverse().join("/"), value };
  });
  const max = Math.max(1, ...points.map((p) => p.value));
  const done = data.tasks.filter((t) => t.stage === "Hoàn thành").length;
  const total = data.tasks.length;
  const percent = total ? Math.round((done * 100) / total) : 0;
  const sum = points.reduce((s, p) => s + p.value, 0);
  return (
    <div className="insights">
      <section>
        <div className="row">
          <h2>7 ngày gần nhất</h2>
          <select
            aria-label="Chỉ số biểu đồ"
            value={sales ? "sales" : "posts"}
            onChange={(e) => set(e.target.value === "sales")}
          >
            <option value="posts">Đăng mô phỏng</option>
            <option value="sales">Giá trị đơn hoàn tất</option>
          </select>
        </div>
        <b>
          {sum.toLocaleString("vi-VN")}
          {sales ? " ₫" : " bài"}
        </b>
        <div className="plot">
          {points.map((p) => (
            <div key={p.day}>
              <div className="bar">
                <div style={{ height: (100 * p.value) / max + "%" }} />
              </div>
              <small>{p.day}</small>
            </div>
          ))}
        </div>
        {sum === 0 ? (
          <small>
            Chưa có {sales ? "đơn hoàn tất" : "lượt mô phỏng"} trong 7 ngày qua.
          </small>
        ) : (
          <details>
            <summary>Số liệu từng ngày</summary>
            {points.map((p) => (
              <div className="row" key={p.day}>
                {p.day}
                <b>
                  {p.value.toLocaleString("vi-VN")}
                  {sales ? " ₫" : " bài"}
                </b>
              </div>
            ))}
          </details>
        )}
      </section>
      <section>
        <h2>Tiến độ nhiệm vụ</h2>
        <div className="flex gap-5 items-center my-4">
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(var(--accent) " + percent + "%,var(--line) 0)",
            }}
          >
            <b>{percent}%</b>
          </div>
          <div>
            <b>
              {done}/{total} hoàn thành
            </b>
            <p>
              {data.tasks.filter((t) => t.stage === "Đang làm").length} đang làm
            </p>
            <p>
              {data.tasks.filter((t) => t.stage === "Chờ xử lý").length} chờ xử
              lý
            </p>
          </div>
        </div>
        <small>Bao gồm nhiệm vụ mẫu và công việc bạn giao.</small>
      </section>
    </div>
  );
}
