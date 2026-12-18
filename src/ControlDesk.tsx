import { useState } from "react";
import {
  Sparkles,
  ChevronRight,
  CalendarClock,
  ContactRound,
  ClipboardCheck,
  FileText,
} from "lucide-react";
import { priorities, type Groups, type spotlight } from "./priorities";
import { Photo } from "./Photo";
import { money } from "./services";
import type { Data } from "./model";

export function ControlDesk({
  data,
  groups,
  now,
  go,
  offer,
  view,
}: {
  data: Data;
  groups: Groups;
  now: number;
  go: (page: number, id?: string) => void;
  offer: ReturnType<typeof spotlight>;
  view: () => void;
}) {
  const [all, expand] = useState(false);
  const list = priorities(data, groups, now);
  const shown = all ? list : list.slice(0, 3);
  return (
    <section className="control-desk mb-3">
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Sparkles />
          Điều hành hôm nay
        </h2>
        <b className="accent">
          {new Date(now).toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
          })}
        </b>
      </div>
      <small>Gợi ý theo quy tắc · Bạn quyết định từng bước</small>
      {list.length === 0 && (
        <p className="my-2">Chưa có lịch, hẹn hoặc kết quả cần xử lý.</p>
      )}
      {shown.map((row) => {
        const Icon =
          row.page === 8
            ? ContactRound
            : row.page === 6
              ? CalendarClock
              : row.page === 4
                ? FileText
                : ClipboardCheck;
        return (
          <button
            className="desk-task"
            key={row.page + "-" + row.id}
            onClick={() => go(row.page, row.id)}
          >
            <Icon />
            <span className="min-w-0 grow">
              <b>{row.label}</b>
              <small className="truncate">{row.detail}</small>
            </span>
            <ChevronRight />
          </button>
        );
      })}
      {list.length > 3 && (
        <button
          className="accent w-full"
          aria-expanded={all}
          onClick={() => expand(!all)}
        >
          {all ? "Thu gọn ưu tiên" : "Xem thêm " + (list.length - 3) + " việc"}
        </button>
      )}
      {offer ? (
        <button className="desk-pick" onClick={view}>
          <Photo p={offer.item.p} compact />
          <span className="min-w-0 grow">
            <small className="accent">Sản phẩm đáng xem</small>
            <b>
              {offer.item.p.name} · {money(offer.item.p)}
            </b>
            <small>{offer.reason}</small>
          </span>
          <ChevronRight />
        </button>
      ) : (
        <button className="desk-pick" onClick={() => go(2)}>
          <Sparkles />
          Tìm sản phẩm ngoài kho <ChevronRight />
        </button>
      )}
    </section>
  );
}
