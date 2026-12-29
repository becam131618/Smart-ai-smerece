import { PrimaryButton } from "@/components/ui/primary-button";
import { RoomAssignment } from "./coordination";
import { assignments } from "@/lib/coordination";
import { Ledger } from "./ledger";
import { FinancialPlan, ForecastFields } from "./finance";
import { Quotes } from "./quotes";
import { followUp } from "@/lib/sales";
import { salesBoard, vietnamDay } from "@/lib/sales-board";
import { SalesBoard } from "./sales-board";
import { Leads } from "./leads";
import { SalesScript } from "./sales-script";
import { BudgetAdvice } from "./budget-advice";
import { budgetAdvice } from "@/lib/budget-advice";
import { ChannelReport } from "./channel-report";
import { MarketingBoard } from "./marketing-board";
import { boardData } from "@/lib/marketing-board";
import { CampaignPlan, CampaignPresets } from "./campaign-plan";
import { MarketingBrief } from "./marketing-brief";
import { marketingDraft } from "@/lib/marketing";
import { AnalysisAssistant } from "./analysis-assistant";
import { analysisFacts, matchedOffer } from "@/lib/product-analysis";
import { Draft } from "./draft";
import { localModel } from "@/lib/drafting";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  UserRound,
  Check,
  FileText,
  Clock3,
} from "lucide-react";
import { office, staff, stages } from "@/lib/catalog";
import { saveSheet } from "@/lib/actions";
import { channelGuide, money, rooms, roomKeys, safeLink } from "@/lib/rooms";
import type { Task } from "@/lib/db";
import { Product } from "./product";

export const roomName = (key: string) =>
  office.find(([k]) => k === key)?.[1] ?? key;
const url = (m: string, id: string) => "?m=" + m + "&id=" + id;
export function Shortcuts({ t }: { t: Task }) {
  return (
    <div className="shortcuts">
      {roomKeys(t.stage).map((k) => (
        <Link key={k} href={url(k, t.id)}>
          {t.dossier[k] ? <Check /> : <FileText />}
          {roomName(k)}
        </Link>
      ))}
    </div>
  );
}
export function Records({ t }: { t: Task }) {
  return (
    <>
      {Object.entries(t.dossier)
        .filter(([k]) => Object.hasOwn(rooms, k))
        .map(([k, s]) => (
          <details key={k}>
            <summary>{roomName(k)}</summary>
            {rooms[k].fields.filter(([key]) => s[key]).map(([field, label, type]) => (
              <div className="entry" key={field}>
                <small>{label}</small>
                <div className="whitespace-pre-wrap">
                  {type === "money" ? money(Number(s[field])) : s[field]}
                </div>
              </div>
            ))}
          </details>
        ))}
    </>
  );
}
export function People({ tasks, compact }: { tasks: Task[]; compact?: boolean }) {
  return (
    <div className="stack">
      <p>
        Phân công nội bộ theo chuyên môn. Chỉ tính nhiệm vụ đang hoạt động có phiếu chờ nộp cho từng nhóm.
      </p>
      <div className="cards">
        {staff.map((title, i) => {
          if (compact && i === 0) return null;
          const keys =
            i === 0
              ? ["director"]
              : Object.keys(rooms).filter((k) => rooms[k].lead === i);
          const active = tasks.filter(
            (t) =>
              t.stage < 4 &&
              !t.paused && (i === 0 || assignments(t).some(a => !a.submitted && keys.includes(a.room))),
          );
          return (
            <article key={title} className="panel stack">
              <div className="row">
                <i>
                  <UserRound />
                </i>
                <small>{active.length} nhiệm vụ đang mở</small>
              </div>
              <h3>{title}</h3>
              <p>
                {
                  [
                    "Điều phối và trình chủ văn phòng duyệt",
                    "Ghi nhận tín hiệu nhu cầu",
                    "Kiểm tra sản phẩm và nguồn gốc",
                    "Biên tập nội dung và trang bán",
                    "Xây dựng kế hoạch tiếp thị",
                    "Chuẩn bị tư vấn và chăm sóc",
                    "Kiểm soát dự toán",
                  ][i]
                }
              </p>
              <small>Chưa có quyền tự thực thi</small>
              {keys.map((k) => (
                <Link key={k} href={"?m=" + k}>
                  {roomName(k)} ↗
                </Link>
              ))}
              {!!active.length && (
                <details>
                  <summary>Hồ sơ công việc</summary>
                  {active.map((t) => (
                    <Link
                      className="line"
                      href={url("director", t.id)}
                      key={t.id}
                    >
                      {t.title} · {t.paused ? "Tạm dừng" : stages[t.stage]}
                    </Link>
                  ))}
                </details>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
function Preview({ t, m }: { t: Task; m: string }) {
  const d = t.dossier,
    s = d[m];
  if (!s) return null;
  if (m === "sales")
    return (
      <div className="chat stack">
        <small>Bản nháp · Chưa gửi tin</small>
        {["question", "answer", "objection", "reply"].map((key, i) => (
          <div className={i % 2 ? "reply" : "question"} key={key}>
            <b>{i % 2 ? "Tư vấn" : d.customers?.alias || "Khách"}</b>
            <div>{s[key]}</div>
            {i === 1 && safeLink(d.source?.link) && (
              <a
                href={safeLink(d.source.link)}
                target="_blank"
                rel="noreferrer"
              >
                Xem sản phẩm ↗
              </a>
            )}
          </div>
        ))}
      </div>
    );
  if (m === "website" || m === "content")
    return (
      <article className={m === "website" ? "banner stack" : "panel stack"}>
        <small>Xem trước · Chưa xuất bản</small>
        <h2>{s.headline || s.title}</h2>
        <p className="whitespace-pre-wrap">{s.body || s.copy}</p>
        {safeLink(d.source?.link) ? (
          <a
            className="primary"
            href={safeLink(d.source.link)}
            target="_blank"
            rel="noreferrer"
          >
            {s.cta || s.button} ↗
          </a>
        ) : (
          <strong>{s.cta || s.button}</strong>
        )}
      </article>
    );
  if (m === "finance") return <FinancialPlan sheet={s} />;
  return null;
}
function Board({ m, tasks }: { m: string; tasks: Task[] }) {
  const entries = tasks.filter((t) => t.dossier[m]);
  const today = vietnamDay(new Date().getTime());
  if (m === "source" || m === "analysis")
    return (
      <div className="cards">
        {tasks
          .filter((t) => t.dossier.source)
          .sort((a, b) => Number(b.stage === 1) - Number(a.stage === 1))
          .map((t) => (
            <article className="panel stack" key={t.id}>
              <Product t={t} />
              <Link href={url(t.stage === 1 ? "analysis" : "source", t.id)}>
                {t.stage === 1 ? "Xem để duyệt" : "Mở hồ sơ"} →
              </Link>
            </article>
          ))}
      </div>
    );
  if (m === "calendar" || m === "campaign") {
    const date = (t: Task) => t.dossier[m].day || t.dossier[m].start;
    return (
      <section className="panel">
        <h3>
          {m === "calendar" ? "Lịch dự kiến · Giờ Việt Nam" : "Bảng chiến dịch"}
        </h3>
        {!entries.length && <p>Chưa có kế hoạch được lưu.</p>}
        {entries
          .sort((a, b) =>
            (date(a) + (a.dossier[m].time || "")).localeCompare(
              date(b) + (b.dossier[m].time || ""),
            ),
          )
          .map((t) => {
            const s = t.dossier[m];
            return (
              <Link key={t.id} className="line" href={url(m, t.id)}>
                <i>
                  <CalendarDays />
                </i>
                <span>
                  <small>
                    {date(t)} {s.time || "→ " + s.end} · {s.channel}
                  </small>
                  <br />
                  {s.name || t.dossier.content?.headline || t.title}
                  <p>
                    {t.paused
                      ? "Tạm dừng"
                      : t.stage > 2
                        ? "Kế hoạch đã duyệt"
                        : "Bản nháp"}{" "}
                    · Chưa đăng
                  </p>
                </span>
              </Link>
            );
          })}
      </section>
    );
  }
  if (m === "customers" && entries.some(t => t.stage !== 3))
    return (
      <div className="cards">
        {entries.filter(t => t.stage !== 3).map((t) => (
          <Link className="panel stack" href={url(m, t.id)} key={t.id}>
            <UserRound />
            {t.dossier.customers.alias}
            <p>{t.dossier.customers.need}</p>
            <small>{t.dossier.customers.status || "Mới"} · {t.other_leads.length + 1} hồ sơ</small>
            <small>{followUp(t.dossier.customers, today)}</small>
          </Link>
        ))}
      </div>
    );
  return null;
}
export function Room({
  grants,
  m,
  tasks,
  id,
  edit,
}: {
  m: string;
  grants:string[];
  tasks: Task[];
  id?: string;
  edit: boolean;
}) {
  const r = rooms[m];
  const today = vietnamDay(new Date().getTime());
  const relevant = tasks.filter(t => t.stage === r.stage || (m === "finance" && t.stage > 2));
  const t = id
    ? tasks.find((t) => t.id === id)
    : m === "source"
      ? undefined
      : relevant.find(task => task.stage === r.stage) ?? relevant[0];
  const enabled = t && edit && !t.paused && t.stage === r.stage;
  const sheet = t?.dossier[m];
  const advice = t && enabled ? budgetAdvice(t) : null;
  const marketing = enabled ? marketingDraft(t, m) : null;
  const facts = enabled && m === "analysis" ? analysisFacts(t) : null;
  return (
    <div className="stack">
      <div className="row flex-wrap">
        <span className="tag">
          <UserRound />
          {staff[r.lead]}
        </span>
        <small>Quản lý kiểm duyệt từng bước</small>
      </div>
      {(m === "calendar" || m === "campaign") && (
        <MarketingBoard data={boardData(relevant)} initial={new Date().getTime()} />
      )}
      {(m === "calendar" || m === "campaign") && <ChannelReport tasks={tasks} />}
      {(m === "sales" || m === "customers") && (
        <SalesBoard rows={salesBoard(relevant, today)} today={today} edit={edit} />
      )}
      {relevant.length > 0 && (
        <details className="panel">
          <summary>Chọn nhiệm vụ ({relevant.length})</summary>
          {relevant.map((x) => (
            <Link className="line" key={x.id} href={url(m, x.id)}>
              {x.title}{m === "finance" && x.stage !== r.stage ? " · Dự toán chỉ xem" : ""}
            </Link>
          ))}
        </details>
      )}
      {t ? (
        <div className="columns">
          <section id={m === "source" ? "source-sheet" : m === "customers" ? "lead-sheet" : undefined} className="panel stack" key={t.id + t.version + m}>
            <div>
              <small>{t.title}</small>
              <h3>{r.title}</h3>
            </div>
            {t.dossier.source && <Product t={t} />}
            {m === "source" && (
              <p>
                Mỗi nhiệm vụ có một sản phẩm. Dùng URL ảnh công khai từ nhà cung
                cấp tin cậy. Trình duyệt sẽ tải ảnh trực tiếp từ nguồn.
              </p>
            )}
            {m === "analysis" && (
              <p>Tự chấm từng tiêu chí từ 1 đến 5. Tổng tối đa 15 điểm.</p>
            )}
            {m === "calendar" && (
              <p>Lưu lịch để theo dõi. Hệ thống chưa đăng bài.</p>
            )}
            {m === "sales" && (
              <p>Chỉ ghi kịch bản thử nghiệm. Tránh nhập dữ liệu cá nhân.</p>
            )}
            {(m === "sales" || m === "customers") && t.stage >= 3 && <Leads t={t} enabled={!!enabled} room={m} />}
            <RoomAssignment t={t} room={m} />
            {enabled ? (
              <form action={saveSheet} className="stack">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="version" value={t.version} />
                <input type="hidden" name="room" value={m} />
                {advice && m === "strategy" && <BudgetAdvice advice={advice} revision={t.library_version} />}
                {m === "sales" && t.dossier.source && t.dossier.customers?.status !== "Ngừng liên hệ" && (
                  <SalesScript source={t.dossier.source} need={t.dossier.customers?.need || ""} />
                )}
                {marketing && <MarketingBrief draft={marketing} room={m} />}
                {m === "strategy" && (
                  <details>
                    <summary>Chọn kênh và cách đo hiệu quả</summary>
                    {Object.entries(channelGuide).map(([channel, tip]) => (
                      <p key={channel} className="entry"><b>{channel}</b> · {tip}</p>
                    ))}
                  </details>
                )}
                {facts && <AnalysisAssistant id={t.id} version={t.version} facts={facts} segment={t.dossier.market?.segment} enabled={!!localModel()} />}
                {t.dossier.source &&
                  (m === "strategy" || m === "content" || (m === "sales" && t.dossier.customers?.status !== "Ngừng liên hệ")) && (
                    <Draft
                      id={t.id}
                      version={t.version}
                      room={m}
                      ai={grants.includes("tools.use") && !!localModel()}
                    />
                  )}
                {(m === "finance" ? r.fields.filter(field => !field[4]) : r.fields.filter(f=>m!=="strategy" || f[0]!=="ads" || grants.includes("finance.write"))).map(([key, label, type = "text", options, optional]) => {
                  const props = {
                    name: key,
                    required: !optional,
                    defaultValue: sheet?.[key] || "",
                  };
                  return (
                    <label key={key}>
                      {label}{optional && " (tùy chọn)"}
                      {type === "memo" ? (
                        <textarea {...props} maxLength={optional ? 800 : 2000} />
                      ) : options || type === "score" ? (
                        <select {...props}>
                          <option value="">Chọn</option>
                          {(options || ["1", "2", "3", "4", "5"]).map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          {...props}
                          type={type === "money" ? "number" : type}
                          maxLength={type === "url" ? 2000 : 160}
                          min={type === "money" ? 0 : undefined}
                          max={type === "money" ? 999999999999 : undefined}
                          pattern={type === "url" ? "https://.+" : undefined}
                        />
                      )}
                    </label>
                  );
                })}
                {m === "finance" && <ForecastFields sheet={sheet} plan={matchedOffer(t).plan} price={t.dossier.source?.price} />}
                {m === "campaign" && <CampaignPresets />}
                <PrimaryButton>Lưu hồ sơ</PrimaryButton>
              </form>
            ) : (
              <p>
                {t.paused
                  ? "Nhiệm vụ đang tạm dừng."
                  : "Chỉ xem · " + stages[t.stage]}
              </p>
            )}
            {m === "strategy" && sheet && enabled && (
              <div className="stack">
                <small>Đã lưu chiến lược. Mở từng phiếu để xem và điền kế hoạch.</small>
                <Link className="outlineBtn" href={url("campaign", t.id)}>Lập chiến dịch</Link>
                <Link className="outlineBtn" href={url("finance", t.id)}>Lập dự toán</Link>
              </div>
            )}
            {(m === "campaign" || m === "calendar") && t.dossier.campaign && (
              <CampaignPlan context={{ id: t.id, version: t.version, revision: t.library_version }} library={t.library} product={enabled ? t.dossier.source?.name : undefined} key={t.id + ":" + t.version} campaign={t.dossier.campaign} ads={t.dossier.strategy?.ads} />
            )}
            {advice && (m === "campaign" || m === "calendar") && (
              <Link className="outlineBtn" href={url("strategy", t.id)}>Rà soát ngân sách chiến dịch</Link>
            )}
            {m === "sales" && <Quotes t={t} edit={edit && grants.includes("finance.write")} />}
            <Preview m={m} t={t} />
            {m === "finance" && t.stage >= 2 && <Ledger task={t} edit={edit} today={today} />}
            <Link className="outlineBtn" href={url("director", t.id)}>
              {t.stage === 1
                ? "Đến bước duyệt sản phẩm"
                : "Xem và duyệt công đoạn"}
              <ArrowRight />
            </Link>
          </section>
          <section className="panel stack">
            <h3>Hồ sơ liên quan</h3>
            <Shortcuts t={t} />
            <Records t={t} />
            {!Object.keys(t.dossier).length && <p>Chưa lưu phiếu nào.</p>}
          </section>
        </div>
      ) : (
        <section className="panel stack">
          <i>
            <Clock3 />
          </i>
          <h3>{r.title}</h3>
          <p>Chưa chọn nhiệm vụ ở bước “{stages[r.stage]}”.</p>
          {r.fields.map(([, label]) => (
            <div key={label} className="row">
              <FileText />
              {label}
            </div>
          ))}
          <Link className="primary" href="?m=director">
            Mở Giám đốc AI <ArrowRight />
          </Link>
        </section>
      )}
      <Board tasks={tasks} m={m} />
    </div>
  );
}
