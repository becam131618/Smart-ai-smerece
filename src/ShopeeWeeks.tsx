import { Photo } from "./Photo";
import { salesText } from "./marketEvidence";
import { clearCounters } from "./shopeeTracking";
import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { vietnamDay } from "./marketEvidence";
import {
  checkpoints,
  clearHistory,
  getHistory,
  saveDay,
  shift,
  weeklyOffers,
  type History,
} from "./shopeeHistory";

export type WeeksProps = {
  history?: History;
  refresh: (data?: History) => void;
  view: () => void;
  busy: boolean;
};

function label(day: string) {
  return day.split("-").reverse().join("/");
}
export function ShopeeWeeks({ history, refresh, view, busy }: WeeksProps) {
  const today = vietnamDay(Date.now());
  const yesterday = shift(today, -1);
  const [day, choose] = useState(yesterday);
  const picker = useRef<HTMLInputElement>(null);
  const [file, select] = useState<File>();
  const [message, tell] = useState("");
  const [saving, run] = useState(false);
  const report = history && weeklyOffers(history);
  const dates = checkpoints(
    history && !report?.stale ? history.latest : yesterday,
  );
  const blocked = saving || busy;
  async function apply(remove: boolean) {
    if (
      remove &&
      !confirm(
        "Xóa tất cả mốc Shopee trên trình duyệt này? Sản phẩm đã duyệt vẫn ở trong kho.",
      )
    )
      return;
    const replace = !!history?.days[day];
    if (
      !remove &&
      replace &&
      !confirm("Thay toàn bộ mốc ngày " + label(day) + " bằng tệp mới?")
    )
      return;
    run(true);
    try {
      if (remove) await Promise.all([clearHistory(), clearCounters()]);
      else if (file) await saveDay(file, day, replace);
      else return;
      const next = await getHistory();
      refresh(next);
      select(undefined);
      tell(remove ? "Đã xóa các mốc." : "Đã lưu mốc " + label(day) + ".");
      if (next)
        choose(
          next.latest < shift(today, -7)
            ? yesterday
            : (checkpoints(next.latest).find((d) => !next.days[d]) ??
                yesterday),
        );
    } catch (error) {
      tell(
        error instanceof Error && !(error instanceof DOMException)
          ? error.message
          : "Không lưu được. Kiểm tra tệp và dung lượng trình duyệt.",
      );
    } finally {
      run(false);
    }
  }
  return (
    <details className="shopee-weeks">
      <summary>
        <CalendarDays /> Theo dõi lượt bán theo tuần
      </summary>
      <small>
        Chỉ dùng tệp Shopee có tổng đã bán tích lũy (Sales) đến cuối ngày Việt
        Nam. Cần ba mốc cách nhau 7 ngày. Bắt đầu với tệp mới nhất.
      </small>
      <div className="grid grid-cols-3 gap-1 my-3">
        {dates.map((d) => (
          <button
            key={d}
            disabled={blocked}
            aria-pressed={d === day}
            onClick={() => {
              choose(d);
              tell("");
            }}
          >
            {label(d)}
            <span>
              {history?.days[d]
                ? Object.keys(history.days[d]).length + " mục"
                : "Còn thiếu"}
            </span>
          </button>
        ))}
      </div>
      <label>
        Ngày chốt số bán
        <input
          type="date"
          min={shift(today, -21)}
          max={yesterday}
          value={day}
          disabled={blocked}
          onChange={(e) => {
            choose(e.target.value);
            tell("");
          }}
        />
      </label>
      <button
        className="w-full accent"
        disabled={blocked || !day}
        onClick={() => picker.current?.click()}
      >
        {day ? "Chọn tệp ngày " + label(day) : "Chọn ngày trước khi nhập"}
      </button>
      <input
        ref={picker}
        hidden
        aria-label="Tệp cho ngày đã chọn"
        type="file"
        accept=".csv,.json,text/csv,application/json"
        disabled={blocked}
        onChange={(e) => {
          select(e.target.files?.[0]);
          e.target.value = "";
          tell("");
        }}
      />
      {file && <small className="break-all">{file.name}</small>}
      <small>
        Ứng dụng dùng lại danh sách mới nhất khi bạn bấm Tìm hàng. Lưu thông tin
        sản phẩm và cả liên kết tiếp thị nếu có trên thiết bị. Các ngày cũ chỉ
        giữ mã, số bán và giá thấp nhất. Không kèm trong sao lưu.
      </small>
      <button
        className="primary w-full mt-2"
        disabled={!file || !day || blocked}
        onClick={() => void apply(false)}
      >
        Lưu mốc bán hàng
      </button>
      {message && (
        <p aria-live="polite" className="mt-2">
          {message}
        </p>
      )}
      {report && history && (
        <>
          {report.stale ? (
            <p>Hãy cập nhật mốc mới trong 7 ngày vừa qua.</p>
          ) : (
            <>
              <p className="mt-2">
                <b>{report.rising} sản phẩm tăng lượt bán</b> · đến{" "}
                {label(history.latest)}
              </p>
              <small>
                {report.missing} thiếu mốc · {report.reset} có tổng giảm ·{" "}
                {report.expired} hết hạn
              </small>
              {report.comparisons.length > 0 && (
                <WeekComparison
                  key={history.latest}
                  rows={report.comparisons}
                  dates={dates}
                />
              )}
              <button
                className="accent w-full"
                disabled={blocked || !report.offers.length}
                onClick={view}
              >
                Xem sản phẩm từ mốc đã lưu
              </button>
            </>
          )}
          <details>
            <summary>
              Các mốc đã lưu ({Object.keys(history.days).length})
            </summary>
            {Object.keys(history.days)
              .sort()
              .reverse()
              .map((d) => (
                <small key={d}>
                  {label(d)} · {Object.keys(history.days[d]).length} mục
                </small>
              ))}
            <button
              className="w-full"
              disabled={blocked}
              onClick={() => void apply(true)}
            >
              Xóa tất cả mốc Shopee
            </button>
          </details>
        </>
      )}
    </details>
  );
}

function WeekComparison({
  rows,
  dates,
}: {
  rows: ReturnType<typeof weeklyOffers>["comparisons"];
  dates: string[];
}) {
  const [expanded, toggle] = useState(false);
  const [mode, filter] = useState("");
  const [limit, more] = useState(5);
  const group = (row: (typeof rows)[number]) =>
    !row.price ? "unknown" : row.price.fell ? "down" : "steady";
  const selected = rows.filter((row) => !mode || group(row) === mode);
  return (
    <details className="my-3" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Đối chiếu giá và lượt bán</summary>
      <small>
        Xếp theo số lượt bán tăng thêm giữa hai tuần. Giá thấp nhất tại ba ngày
        chốt có thể thuộc các phân loại khác nhau. Chưa thể kết luận nguyên nhân
        tăng.
      </small>
      <label>
        Lọc biến động giá
        <select
          className="w-full"
          value={mode}
          onChange={(e) => {
            filter(e.target.value);
            more(5);
          }}
        >
          <option value="">Tất cả ({rows.length})</option>
          {[
            ["steady", "Không giảm"],
            ["down", "Có giảm"],
            ["unknown", "Thiếu mốc giá"],
          ].map(([value, title]) => (
            <option key={value} value={value}>
              {title} ({rows.filter((row) => group(row) === value).length})
            </option>
          ))}
        </select>
      </label>
      {!selected.length && <p>Chưa có sản phẩm trong nhóm này.</p>}
      {expanded &&
        selected.slice(0, limit).map(({ item, sales, price }) => (
          <article className="team-result my-2 min-w-0" key={item.p.code}>
            <div className="flex gap-2 items-center min-w-0">
              <Photo p={item.p} compact />
              <div className="min-w-0">
                <b>{item.p.name}</b>
                <small>{item.p.code}</small>
              </div>
            </div>
            <p className="mt-2">Lượt bán · {salesText(sales)}</p>
            <b>{price?.label ?? "Chưa đủ ba mốc giá"}</b>
            {price ? (
              <div className="my-2">
                {dates.map((d, i) => (
                  <div key={d} className="row flex-wrap">
                    <small>{label(d)}</small>
                    {price.values[i].toLocaleString("vi-VN")} ₫
                  </div>
                ))}
              </div>
            ) : (
              <small>Nhập lại tệp gốc có giá cho ngày còn thiếu nếu có.</small>
            )}
            <small>
              {price?.fell
                ? "Kiểm tra giá sau ưu đãi và hoa hồng trước khi chọn."
                : "Đối chiếu phân loại, phản hồi và điều kiện tiếp thị."}
            </small>
            <a
              className="inline-flex items-center min-h-11"
              href={item.p.url}
              target="_blank"
              rel="noreferrer"
            >
              Mở sản phẩm trên Shopee ↗
            </a>
          </article>
        ))}
      {selected.length > limit && (
        <button className="accent w-full" onClick={() => more(limit + 5)}>
          Xem thêm sản phẩm
        </button>
      )}
    </details>
  );
}
