import { useState } from "react";
import {
  ArrowRight,
  ChartColumn,
  Megaphone,
  MessagesSquare,
} from "lucide-react";
import { type Data, type Team, purchase } from "./model";
import type { Visit } from "./DraftActions";
import { productFlow } from "./productFlow";
import { Photo } from "./Photo";
import { rememberTeam, recentTeam } from "./workspace";

type Context = { data: Data; now: number; go: Visit };

export function ProductLinks({
  team,
  data,
  go,
  now,
}: Context & { team: Team }) {
  const { work } = productFlow(data, team, now);
  if (!work) return null;
  const code = team.product.code;
  const offer = purchase(team.product, now);
  const article = work.approved[0];
  return (
    <div className="mt-3">
      <small>
        {offer.expired
          ? "Ưu đãi hết hạn"
          : offer.affiliate
            ? "Đã gắn liên kết tiếp thị"
            : "Chưa gắn liên kết tiếp thị"}{" "}
        · {work.approved.length} bài đã duyệt · {work.planned.length} lịch mô
        phỏng đã duyệt
      </small>
      <div
        className={
          "grid gap-1 mt-2 " +
          (article && !offer.expired ? "grid-cols-3" : "grid-cols-2")
        }
      >
        <button
          className="accent min-h-11 text-xs flex-col gap-1 px-0"
          onClick={() => go(5, undefined, code)}
        >
          <Megaphone size={16} /> Marketing
        </button>
        {article && !offer.expired && (
          <button
            className="accent min-h-11 text-xs flex-col gap-1 px-0"
            onClick={() => go(7, article.id)}
          >
            <MessagesSquare size={16} /> Tư vấn thử
          </button>
        )}
        <button
          className="accent min-h-11 text-xs flex-col gap-1 px-0"
          onClick={() => go(10, undefined, code)}
        >
          <ChartColumn size={16} /> Báo cáo
        </button>
      </div>
    </div>
  );
}

export function ResumeTeam(props: Context) {
  const { data, go, now } = props;
  const [id, setId] = useState(recentTeam);
  const team = data.teams.find((t) => t.tasks[0] === id) ?? data.teams[0];
  if (!team) return null;
  const { state, detail, destination, action } = productFlow(data, team, now);
  const p = team.product;
  return (
    <section className="mb-3" id="resume-team">
      <div className="row">
        <h2>Tiếp tục công việc</h2>
        <span className="tag s2">{state.approved}/7</span>
      </div>
      {data.teams.length > 1 && (
        <select
          className="mt-2"
          aria-label="Quy trình đang theo dõi"
          value={team.tasks[0]}
          onChange={(e) => {
            setId(e.target.value);
            rememberTeam(e.target.value);
          }}
        >
          {data.teams.map((t) => (
            <option key={t.tasks[0]} value={t.tasks[0]}>
              {t.product.code} · {t.product.name}
            </option>
          ))}
        </select>
      )}
      <div className="with-photo my-3">
        {!state.stale && (
          <Photo compact p={data.products.find((x) => x.code === p.code)} />
        )}
        <div>
          <b>{p.name}</b>
          <small>
            {p.code}
            {p.origin === "Mẫu" || p.research?.sample ? " · Mẫu" : ""}
          </small>
          <small>{detail}</small>
        </div>
      </div>
      <button
        className="primary w-full"
        onClick={() => go(destination.page, destination.id, destination.code)}
      >
        {action}
        <ArrowRight />
      </button>
      {destination.page !== 1 && (
        <button
          className="accent w-full min-h-11"
          onClick={() => go(1, undefined, p.code)}
        >
          Xem phân công của đội
        </button>
      )}
      {!state.stale && <ProductLinks {...props} team={team} />}
    </section>
  );
}
