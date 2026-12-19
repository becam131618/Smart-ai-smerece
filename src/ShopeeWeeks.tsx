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
        giữ mã và số bán. Không kèm trong sao lưu.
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
