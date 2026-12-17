import { launch, type BrandChoice } from "./launch";
import { today } from "./business";
import type { Props } from "./model";
export function LaunchView({
  b,
  save,
}: {
  b: BrandChoice;
  save: Props["save"];
}) {
  const plan = b.plan;
  if (!plan)
    return (
      <button
        className="primary my-2"
        onClick={() =>
          save({ brand: { ...b, plan: { start: today(), done: [] } } })
        }
      >
        Bắt đầu kế hoạch 30 ngày
      </button>
    );
  const day = today(),
    rows = launch(b, day);
  const next = rows.find((r) => !r.done);
  function action(row: (typeof rows)[number]) {
    return (
      <button
        key={row.n}
        aria-pressed={row.done}
        className="block w-full text-left py-3 border-b border-slate-400/20"
        onClick={() =>
          save({
            brand: {
              ...b,
              plan: {
                start: plan!.start,
                done: row.done
                  ? plan!.done.filter((n) => n !== row.n)
                  : [...plan!.done, row.n],
              },
            },
          })
        }
      >
        <small>
          Ngày {row.n} · {row.date.split("-").reverse().join("/")} ·{" "}
          {row.done
            ? "✓ Đã xong"
            : row.date === day
              ? "Hôm nay"
              : row.due
                ? "Quá hạn"
                : "Sắp tới"}
        </small>
        <div>{row.title}</div>
        <span className="accent">
          {row.done ? "Đánh dấu chưa xong" : "Đánh dấu xong"}
        </span>
      </button>
    );
  }
  return (
    <div className="my-3">
      <b>Kế hoạch 30 ngày · {plan.done.length}/30</b>
      <progress
        className="w-full accent-teal-600"
        max={30}
        value={plan.done.length}
      />
      {next ? action(next) : <p>Đã hoàn thành kế hoạch.</p>}
      <details>
        <summary>Xem toàn bộ kế hoạch</summary>
        {rows.map(action)}
      </details>
    </div>
  );
}
