import {
  CalendarDays,
  Users,
  FilePenLine,
  ListChecks,
  ChevronRight,
  UserPlus,
  ReceiptText,
  LayoutGrid,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";
import { daily, shortcuts, standard } from "./daily";
export function DailyView({
  groups,
  now,
  visit,
  menu,
  selected,
  choose,
  dock,
  configure,
}: {
  groups: ReturnType<typeof daily>;
  now: number;
  visit: (page: number, id?: string) => void;
  menu: () => void;
  selected: number;
  choose: (n: number) => void;
  dock: number[];
  configure: (n: number[]) => void;
}) {
  const [options, set] = useState<number[]>();
  const [more, expand] = useState(false);
  const list = groups[selected] ?? [];
  return (
    <section className="daily">
      <div className="row">
        <h2>Việc hôm nay</h2>
        <small>
          {new Date(now).toLocaleDateString("vi-VN", {
            weekday: "short",
            day: "2-digit",
            month: "2-digit",
          })}
        </small>
        <button
          className="adjust"
          title="Tùy chỉnh thanh dưới"
          onClick={() => set(dock)}
        >
          <SlidersHorizontal />
        </button>
      </div>
      <div className="daily-grid">
        {[Users, CalendarDays, FilePenLine, ListChecks].map((Icon, i) => (
          <button
            key={i}
            aria-expanded={selected === i}
            className={"daily-tile c" + i}
            onClick={() => {
              choose(selected === i ? -1 : i);
              expand(false);
            }}
          >
            <span>
              <Icon />
              <b>{groups[i].length}</b>
            </span>
            {["Hẹn khách", "Lịch đăng", "Bản nháp", "Công việc"][i]}
          </button>
        ))}
      </div>
      {selected >= 0 && (
        <div className="today-list">
          <small>
            {
              [
                "Hẹn hôm nay và quá hạn",
                "Lịch mô phỏng hôm nay, đến hạn hoặc cần xử lý",
                "Bản nháp chưa duyệt",
                "Nhiệm vụ còn mở hoặc cần duyệt",
              ][selected]
            }
          </small>
          {!list.length && <p>Không có mục nào cần xử lý.</p>}
          {list.slice(0, more ? undefined : 4).map((x) => (
            <button
              className="item"
              key={x.id}
              onClick={() => visit(x.page, x.id)}
            >
              <div className="grow">
                <b>{x.title}</b>
                <small>{x.detail}</small>
              </div>
              <ChevronRight />
            </button>
          ))}
          {list.length > 4 && (
            <button className="accent" onClick={() => expand(!more)}>
              {more ? "Thu gọn" : "Xem tất cả (" + list.length + ")"}
            </button>
          )}
        </div>
      )}
      <div className="daily-actions">
        <button onClick={() => visit(8, "new")}>
          <UserPlus />
          Thêm khách
        </button>
        <button onClick={() => visit(10, "new")}>
          <ReceiptText />
          Ghi đơn
        </button>
        <button onClick={menu}>
          <LayoutGrid />
          Menu
        </button>
      </div>
      {options && (
        <div className="overlay">
          <section className="modal">
            <div className="row">
              <h2>Thanh dưới điện thoại</h2>
              <button title="Đóng" onClick={() => set(undefined)}>
                <X />
              </button>
            </div>
            <p>
              Tổng quan luôn đứng đầu. Chọn bốn lối tắt còn lại trên thiết bị
              này.
            </p>
            {options.map((n, i) => (
              <label key={i}>
                Vị trí {i + 2}
                <select
                  value={n}
                  onChange={(e) => {
                    const next = [...options];
                    const v = Number(e.target.value);
                    const j = next.indexOf(v);
                    if (j >= 0) next[j] = n;
                    next[i] = v;
                    set(next);
                  }}
                >
                  {shortcuts.map(
                    (s, j) =>
                      j > 0 && (
                        <option key={s} value={j}>
                          {s}
                        </option>
                      ),
                  )}
                </select>
              </label>
            ))}
            <div className="row">
              <button onClick={() => set(standard)}>Mặc định</button>
              <button
                className="primary"
                onClick={() => {
                  configure(options);
                  set(undefined);
                }}
              >
                Lưu lối tắt
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
