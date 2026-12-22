import { PeriodStatus } from "./PeriodStatus";
import { StockReview } from "./StockReviewPanel";
import { TrendReport } from "./TrendReport";
import { draftAction } from "./offerDraft";
import { ControlDesk } from "./ControlDesk";
import { spotlight, type Groups } from "./priorities";
import { parseRequest } from "./discovery";
import { useEffect, useRef, useState } from "react";
import { Radar } from "lucide-react";
import { vietnamDay } from "./marketEvidence";
import { key } from "./preferences";
import { MarketResults } from "./MarketResults";
import type { Props } from "./model";
import {
  markFailed,
  feedListChanged,
  loadWatch,
  saveWatch,
  clearWatch,
  scanWatch,
  dailyPicks,
  type Watch,
  type WatchConfig,
} from "./watch";

export function DailyWatch({
  data,
  save,
  now,
  go,
  started,
  start,
  alertsOpen,
  setAlerts,
  groups: dailyGroups,
}: Props & {
  alertsOpen: boolean;
  setAlerts: (open: boolean) => void;
  started: boolean;
  start: (b: boolean) => void;
  groups: Groups;
  now: number;
  go: (page: number, id?: string, code?: string) => void;
}) {
  const [loading, loaded] = useState(true);
  const [watch, setWatch] = useState<Watch>();
  const [editing, edit] = useState(false);
  const [mode, setMode] = useState<WatchConfig["mode"]>("tiki");
  const [busy, run] = useState(false);
  const [error, tell] = useState("");
  const [tab, select] = useState(0);
  const [expanded, expand] = useState(false);
  const [saved, mark] = useState("");
  const current = useRef<AbortController | null>(null);
  const day = vietnamDay(now);
  async function scan(config: WatchConfig, old?: Watch, file?: File) {
    current.current?.abort();
    const ctrl = new AbortController();
    current.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 15000);
    run(true);
    tell("");
    try {
      const result = await scanWatch(config, ctrl.signal, old, file);
      if (ctrl.signal.aborted) return;
      await saveWatch(result);
      setWatch(result);
      expand(true);
      edit(false);
      select(0);
      mark("");
    } catch (e) {
      if (
        current.current === ctrl &&
        old &&
        old.config.mode === config.mode &&
        old.config.query === config.query &&
        old.config.url === config.url
      ) {
        const failedAt = Date.now();
        setWatch({ ...old, failedAt });
        try {
          await markFailed(old, failedAt);
        } catch {
          if (current.current === ctrl)
            tell("Không lưu được cảnh báo lỗi nguồn.");
          return;
        }
      }
      if (current.current === ctrl)
        tell(
          ctrl.signal.aborted
            ? "Quá thời gian chờ."
            : e instanceof TypeError
              ? "Không kết nối được nguồn. Kiểm tra mạng và quyền đọc."
              : (e as Error).message,
        );
    } finally {
      clearTimeout(timer);
      if (current.current === ctrl) run(false);
    }
  }
  useEffect(() => {
    let alive = true;
    loadWatch()
      .then(async (w) => {
        const changed = w && (await feedListChanged(w));
        if (!alive) return;
        setWatch(w);
        if (
          w &&
          w.config.mode !== "file" &&
          (changed || vietnamDay(w.at) < day)
        )
          void scan(w.config, w);
      })
      .catch(() => {
        if (alive) tell("Không đọc được danh sách trên thiết bị.");
      })
      .finally(() => {
        if (alive) loaded(false);
      });
    return () => {
      alive = false;
      current.current?.abort();
      current.current = null;
    };
  }, [day]);
  const warning =
    error ||
    (watch?.failedAt && !editing && !busy
      ? "Lần quét gần nhất thất bại. Hãy quét lại."
      : "");
  const picks = watch && dailyPicks(watch, data.products, now);
  const groups = picks ? [picks.rows, picks.newRows, picks.updates] : [];
  const pick = busy || editing || warning ? undefined : spotlight(picks);
  const [selected, focusOffer] = useState("");
  const rows =
    tab === 4
      ? (picks?.rising ?? [])
      : tab === 3
        ? (picks?.rows.filter((o) => o.p.url === selected) ?? [])
        : (groups[tab] ?? []);
  function view(url: string) {
    focusOffer(url);
    select(3);
    expand(true);
    requestAnimationFrame(() =>
      document
        .getElementById("desk-selection")
        ?.scrollIntoView({ block: "start" }),
    );
  }
  function setup() {
    setMode(watch?.config.mode ?? (localStorage.getItem(key) ? "url" : "tiki"));
    edit(true);
    tell("");
  }
  return (
    <>
      <ControlDesk
        alertsOpen={alertsOpen}
        setAlerts={setAlerts}
        dailyWatch={watch}
        readingSources={loading || busy}
        started={started}
        start={start}
        save={save}
        data={data}
        now={now}
        groups={dailyGroups}
        go={go}
        offer={pick}
        view={view}
        watch={busy || editing || warning ? undefined : watch}
        picks={picks}
        status={
          loading
            ? "Đang đọc nguồn đã lưu…"
            : busy
              ? "Đang quét nguồn…"
              : warning
                ? "Quét lỗi · Kiểm tra nguồn bên dưới"
                : editing
                  ? "Đang chỉnh nguồn"
                  : !watch
                    ? "Chưa thiết lập nguồn"
                    : !picks?.today
                      ? "Nguồn cần cập nhật"
                      : "Đã quét lúc " +
                        new Date(watch.at).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
        }
      />
      {!editing && !busy && (
        <StockReview
          data={data}
          save={save}
          now={now}
          watch={warning ? undefined : watch}
          team={(code) => go(1, undefined, code)}
        />
      )}
      <section id="watch-sources" className="daily-watch mb-3 scroll-mt-20">
        <div className="row">
          <h2 className="flex gap-2 items-center">
            <Radar />
            Săn hàng mỗi ngày
          </h2>
          {!editing && (
            <button className="accent" disabled={busy} onClick={setup}>
              {watch ? "Chỉnh" : "Thiết lập"}
            </button>
          )}
        </div>
        {!watch && !editing && (
          <small>
            Lưu tiêu chí để xem mặt hàng mới, giá và hoa hồng thay đổi trên điện
            thoại.
          </small>
        )}
        {editing && (
          <form
            className="grid gap-3 mt-2"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const query = String(form.get("query")).trim();
              const url = mode === "url" ? String(form.get("url")).trim() : "";
              if (
                watch &&
                (watch.config.mode !== mode ||
                  watch.config.url !== url ||
                  watch.config.query !== query) &&
                !confirm(
                  "Thay danh sách theo dõi hiện tại sau khi quét thành công?",
                )
              )
                return;
              void scan({ mode, query, url }, watch, form.get("file") as File);
            }}
          >
            <label>
              Nguồn theo dõi
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as WatchConfig["mode"])}
              >
                <option value="tiki">Tiki công khai · thử nghiệm</option>
                <option value="feeds">Các URL đã lưu theo sàn</option>
                <option value="url">URL danh mục CSV hoặc JSON</option>
                <option value="file">Tệp Shopee hoặc nhà cung cấp</option>
              </select>
            </label>
            {mode === "feeds" && (
              <small>
                Quét các URL phù hợp trong{" "}
                <a href="#nguon-san">Danh mục theo sàn</a>. Tệp nhập tay không
                tự làm mới. Khi mở Tổng quan mỗi ngày, từng sàn được cập nhật
                riêng. Sàn lỗi giữ mốc cũ để so sánh khi kết nối lại.
              </small>
            )}
            {mode === "url" && (
              <label>
                URL công khai
                <input
                  required
                  name="url"
                  type="url"
                  defaultValue={
                    watch?.config.url || localStorage.getItem(key) || ""
                  }
                  placeholder="https://…"
                />
              </label>
            )}
            {mode === "file" && (
              <label>
                Chọn bản cập nhật
                <input name="file" type="file" required accept=".csv,.json" />
              </label>
            )}
            <label>
              Tiêu chí mỗi ngày
              <input
                name="query"
                maxLength={140}
                defaultValue={watch?.config.query}
                placeholder="Để trống hoặc nhập tai nghe dưới 500k"
              />
            </label>
            <small>
              {mode === "file"
                ? "Chọn lại tệp mới cùng nguồn để so sánh. Tệp không tự cập nhật."
                : "Tự quét khi mở Tổng quan lần đầu mỗi ngày theo giờ Việt Nam. " +
                  (mode === "tiki"
                    ? "Từ khóa gửi tới Wikipedia và Tiki. Chưa có hoa hồng."
                    : "Cần URL HTTPS cho phép trình duyệt đọc, không chứa khóa.")}{" "}
              Lưu danh sách và liên kết trên thiết bị. Không tự nhập kho.
            </small>
            <div className="row">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  edit(false);
                  tell("");
                }}
              >
                Hủy
              </button>
              <button className="primary" disabled={busy}>
                Quét và lưu theo dõi
              </button>
            </div>
          </form>
        )}
        {busy && <p role="status">Đang kiểm tra nguồn…</p>}
        {warning && (
          <p role="alert">
            {warning}{" "}
            {watch &&
              "Vẫn giữ lần quét trước. Hãy kiểm tra lại giá và hoa hồng trước khi duyệt."}
          </p>
        )}
        {watch && picks && !editing && (
          <>
            <small>
              {watch.config.mode === "file"
                ? "Tệp trên thiết bị"
                : watch.config.mode === "tiki"
                  ? "Tiki"
                  : watch.config.mode === "feeds"
                    ? "URL theo sàn"
                    : new URL(watch.config.url).hostname}{" "}
              · {watch.config.query || "Mọi mặt hàng"} ·{" "}
              {new Date(watch.at).toLocaleString("vi-VN")}
            </small>
            {!busy && <PeriodStatus watch={watch} now={now} />}
            <small>
              {!watch.previous && !watch.sources
                ? "Lần đầu dùng làm mốc so sánh. "
                : ""}
              Danh sách bên dưới chỉ tính hàng ngoài kho.
            </small>
            {watch.warnings.map((m) => (
              <small key={m}>{m}</small>
            ))}
            <div className="row">
              <button
                className="accent"
                disabled={busy}
                onClick={() =>
                  watch.config.mode === "file"
                    ? setup()
                    : void scan(watch.config, watch)
                }
              >
                {watch.config.mode === "file"
                  ? "Cập nhật tệp"
                  : "Quét lại nguồn"}
              </button>
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    confirm(
                      "Xóa danh sách và dừng theo dõi? Sản phẩm đã duyệt vẫn ở trong kho.",
                    )
                  ) {
                    try {
                      await clearWatch();
                      setWatch(undefined);
                      tell("");
                      mark("");
                    } catch {
                      tell("Không xóa được danh sách.");
                    }
                  }
                }}
              >
                Dừng theo dõi
              </button>
            </div>
            {!picks.today && (
              <p>Dữ liệu từ ngày trước. Cập nhật trước khi duyệt.</p>
            )}
            {picks.today && !busy && !warning && (
              <TrendReport
                file={watch.config.mode === "file"}
                picks={picks}
                view={view}
              />
            )}
            <div className="markets-filter">
              {["Phù hợp", "Mới", "Biến động"].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={i === tab}
                  onClick={() => {
                    select(i);
                    expand(true);
                  }}
                >
                  {label} · {groups[i].length}
                </button>
              ))}
            </div>
            {picks.today && !busy && !warning && picks.rising.length > 0 && (
              <button
                className="accent w-full min-h-11"
                aria-pressed={tab === 4}
                onClick={() => {
                  select(tab === 4 ? 0 : 4);
                  expand(true);
                }}
              >
                {tab === 4
                  ? "Bỏ lọc"
                  : "Tăng theo tuần và có hoa hồng · " + picks.rising.length}
              </button>
            )}
            {saved && (
              <button
                id="approved-offer"
                className="primary w-full mt-2"
                onClick={() => go(1, undefined, saved)}
              >
                Mở phân công · {saved}
              </button>
            )}
            {picks.today && !busy && (
              <button
                className="accent w-full"
                aria-expanded={expanded}
                onClick={() => expand(!expanded)}
              >
                {expanded ? "Thu gọn danh sách" : "Xem danh sách"}
              </button>
            )}
            {picks.today && !busy && expanded && (
              <div
                id="desk-selection"
                className="finder space-y-3 mt-2 scroll-mt-20"
              >
                {tab === 3 && (
                  <button className="accent" onClick={() => select(0)}>
                    ← Trở về danh sách phù hợp
                  </button>
                )}
                {rows.length ? (
                  <MarketResults
                    workspace={{ data, save }}
                    prepare={draftAction({ data, save }, (id) => go(4, id))}
                    key={watch.at + "-" + tab + (tab === 3 ? selected : "")}
                    stock={data.products}
                    rows={rows}
                    team={(code) => go(1, undefined, code)}
                    maxPrice={parseRequest(watch.config.query).max}
                    approve={(p) => {
                      save({ products: [p, ...data.products] });
                      mark(p.code);
                      if (tab === 3 || tab === 4) select(0);
                    }}
                  />
                ) : (
                  <small>Chưa có mặt hàng trong nhóm này.</small>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
