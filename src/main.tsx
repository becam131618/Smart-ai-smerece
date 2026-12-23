/// <reference types="vite/client" />
import { ReviewDesk } from "./ReviewDesk";
import { ResumeTeam } from "./ResumeTeam";
import { DailyWatch } from "./DailyWatch";
import { TeamBoard, TeamList } from "./TeamBoard";
import { teamForTask } from "./handoff";
import { Inbox } from "./Inbox";
import { clearWorkspace } from "./workspace";
import { PhoneStart } from "./PhoneStart";
import { DailyView } from "./DailyView";
import { daily, loadDock, shortcuts } from "./daily";
import { Customers, Reports } from "./BusinessViews";
import { due, today } from "./business";
import { Planner, Automation } from "./Planner";
import { simulate, state } from "./schedule";
import { Studio } from "./Studio";
import { Affiliate } from "./Affiliate";
import { shopeePrefill } from "./scout";
import { Hunt } from "./Hunt";
import { createRoot } from "react-dom/client";
import { useState, useRef, useEffect, useEffectEvent } from "react";
import {
  LayoutDashboard,
  Bot,
  Radar,
  Package,
  Clapperboard,
  Megaphone,
  CalendarDays,
  MessagesSquare,
  Users,
  Workflow,
  ChartNoAxesCombined,
  Settings2,
  Moon,
  Sun,
  Menu,
  Bell,
  Box,
  Database,
  X,
} from "lucide-react";
import { Office } from "./Office";
import { Products } from "./Products";
import { Sales } from "./Sales";
import { Settings } from "./Settings";
import { storage, StorageConflict } from "./services";
import type { Data, Props } from "./model";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./style.css";
const pages = [
  "Tổng quan",
  "Văn phòng AI",
  "Săn sản phẩm",
  "Kho sản phẩm",
  "Xưởng nội dung",
  "Marketing",
  "Lịch đăng bài",
  "Bán hàng AI",
  "Khách hàng",
  "Tự động hóa",
  "Báo cáo",
  "Cài đặt và kết nối",
];
const icons = [
  LayoutDashboard,
  Bot,
  Radar,
  Package,
  Clapperboard,
  Megaphone,
  CalendarDays,
  MessagesSquare,
  Users,
  Workflow,
  ChartNoAxesCombined,
  Settings2,
];
type Place = { page: number; id?: string; code?: string };
const shortcutsByHash = new Map([
  ["#duyet-lich", 0],
  ["#chien-dich", 0],
  ["#san-moi", 0],
  ["#dieu-hanh", 0],
  ["#canh-bao", 0],
  ["#van-phong", 1],
  ["#tim-hang", 2],
  ["#kiem-tra-san", 2],
  ["#nguon-san", 2],
  ["#shopee-affiliate", 2],
  ["#noi-dung", 4],
  ["#marketing", 5],
  ["#lich-dang", 6],
  ["#tu-van", 7],
  ["#khach-hang", 8],
  ["#bao-cao", 10],
  ["#dong-bo", 11],
]);
function App({ initial }: { initial: Data }) {
  const [shared, setShared] = useState(() => shopeePrefill(location.hash));
  const [data, update] = useState(initial),
    [page, route] = useState(
      shared ? 2 : (shortcutsByHash.get(location.hash) ?? 0),
    ),
    [open, toggle] = useState(false),
    [notice, show] = useState(false),
    [toast, tell] = useState(""),
    [error, fail] = useState("");
  const timer = useRef(0);
  const [alertsOpen, setAlerts] = useState(location.hash === "#canh-bao");
  const [brief, startBrief] = useState(location.hash === "#dieu-hanh");
  const [dock, setDock] = useState(loadDock);
  const [selected, choose] = useState(-1);
  const [deskTab, setDeskTab] = useState(
    location.hash === "#duyet-lich"
      ? 1
      : location.hash === "#chien-dich"
        ? 3
        : -1,
  );
  const [target, focus] = useState<string>();
  const [trail, setTrail] = useState<Place[]>([]);
  const from = trail.at(-1);
  const [productCode, selectProduct] = useState<string>();
  function changeAlerts(open: boolean) {
    setAlerts(open);
    if (open || location.hash === "#canh-bao")
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + (open ? "#canh-bao" : ""),
      );
  }
  function closeShare() {
    setShared("");
    if (shopeePrefill(location.hash))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    function receive() {
      const url = shopeePrefill(location.hash);
      setShared(url);
      const destination = url ? 2 : shortcutsByHash.get(location.hash);
      if (destination !== undefined) {
        setNow(Date.now());
        setDeskTab(
          location.hash === "#duyet-lich"
            ? 1
            : location.hash === "#chien-dich"
              ? 3
              : -1,
        );
        setAlerts(location.hash === "#canh-bao");
        if (destination === 0) startBrief(location.hash === "#dieu-hanh");
        route(destination);
        setTrail([]);
        selectProduct(undefined);
        focus(undefined);
        toggle(false);
        show(false);
        window.scrollTo(0, 0);
      }
    }
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, []);
  function go(
    i: number,
    id?: string,
    code?: string,
    originId?: string,
    returning = false,
  ) {
    if (shared) closeShare();
    if (i === 0 && !returning) changeAlerts(false);
    if (i === 0 && returning && alertsOpen) changeAlerts(true);
    if (
      shortcutsByHash.has(location.hash) &&
      shortcutsByHash.get(location.hash) !== i
    )
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    if (i === 4 && id)
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + "#noi-dung",
      );
    if (i === 1 && id) {
      const team = teamForTask(data, id);
      if (team) {
        code = team;
        id = undefined;
      }
    }
    const previous = {
      page,
      id: page === 4 || page === 6 ? (originId ?? target) : target,
      code: page === 4 && originId ? undefined : productCode,
    };
    if (returning) setTrail(trail.slice(0, -1));
    else if (id || code) setTrail([...trail, previous].slice(-12));
    else setTrail([]);
    selectProduct(code);
    focus(id);
    setNow(Date.now());
    route(i);
    toggle(false);
    show(false);
    window.scrollTo(0, 0);
  }
  const save: Props["save"] = async (patch) => {
    if (patch.version) {
      toggleAuto(false);
      clearWorkspace();
    }
    const next = { ...data, ...patch };
    update(next);
    try {
      await storage.save(next);
      fail("");
      tell("Đã lưu trên thiết bị");
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => tell(""), 2200);
    } catch (e) {
      fail(
        e instanceof StorageConflict
          ? "Dữ liệu đã đổi ở thẻ khác. Thẻ này chưa lưu. Xuất sao lưu trước khi tải lại."
          : "Không lưu được. Hãy xuất sao lưu trước khi tải lại.",
      );
      tell("");
    }
  };
  const [auto, toggleAuto] = useState(false);
  const [now, setNow] = useState(Date.now);
  const tick = useEffectEvent(() => {
    if (document.hidden) return;
    const time = Date.now();
    setNow(time);
    if (auto && !error) {
      const posts = simulate(data, time, "Tự động");
      if (posts.some((p, i) => p !== data.posts[i])) save({ posts });
    }
  });
  useEffect(() => {
    const timer = window.setInterval(() => tick(), 10000);
    const resume = () => tick();
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
  useEffect(() => {
    if (page === 5 && target?.startsWith("campaign:"))
      document
        .getElementById("selected-campaign")
        ?.scrollIntoView({ block: "start" });
    if (page === 10 && target?.startsWith("settlement:"))
      document.getElementById("settlement")?.scrollIntoView();
    if (page === 10 && target?.startsWith("decision:"))
      document.getElementById("performance")?.scrollIntoView();
    if (target && (page === 4 || page === 6))
      document
        .getElementById(
          page === 4
            ? "preview"
            : productCode
              ? "schedule-source"
              : "focus-post",
        )
        ?.scrollIntoView({ block: "start" });
    if (page === 0 && alertsOpen)
      document.querySelector(".control-desk")?.scrollIntoView();
  }, [target, page, alertsOpen, productCode]);
  const groups = page === 0 ? daily(data, now) : [];
  const props = { data, save, target };
  const scheduling = { ...props, go, now, auto, toggleAuto };
  return (
    <div className={data.dark ? "app dark" : "app"}>
      {open && <div className="overlay" onClick={() => toggle(false)} />}
      <aside className={open ? "open" : ""}>
        <div className="brand">
          <i>
            <Box />
          </i>
          Smart AI <span>Commerce</span>
        </div>
        <nav>
          {icons.map((Icon, i) => (
            <button
              key={i}
              className={page === i ? "selected" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {pages[i]}
            </button>
          ))}
        </nav>
        <footer>
          <Database /> Dữ liệu cục bộ <span className="ml-auto">v8.50.0</span>
        </footer>
      </aside>
      <header>
        <button className="mobile" title="Menu" onClick={() => toggle(true)}>
          <Menu />
        </button>
        <h2 className="grow">{pages[page]}</h2>
        <span className="status">
          <span className="dot" /> Chế độ thử nghiệm
        </span>
        <button
          title="Đổi giao diện"
          onClick={() => save({ dark: !data.dark })}
        >
          {data.dark ? <Sun /> : <Moon />}
        </button>
        <button
          className="relative"
          title="Thông báo"
          onClick={() => show(!notice)}
        >
          <Bell />
          <span className="dot absolute right-2 top-2" />
        </button>
        <i className="avatar">GĐ</i>
        {notice && (
          <section className="notices">
            <div className="row">
              <h2>Thông báo</h2>
              <button title="Đóng" onClick={() => show(false)}>
                <X />
              </button>
            </div>
            <p>
              {data.tasks.filter((t) => t.stage === "Chờ xử lý").length} nhiệm
              vụ chờ xử lý.
            </p>
            <p>
              {data.products.filter((p) => !p.url && !p.affiliate).length} sản
              phẩm thiếu liên kết.
            </p>
            <button
              className="accent min-h-11"
              onClick={() => {
                go(0);
                startBrief(false);
                changeAlerts(true);
                requestAnimationFrame(() =>
                  document.querySelector(".control-desk")?.scrollIntoView(),
                );
              }}
            >
              Cảnh báo kinh doanh →
            </button>
            <button className="accent" onClick={() => go(6)}>
              {
                data.posts.filter((p) => state(data, p, now) === "Đến hạn")
                  .length
              }{" "}
              lịch đến hạn · Xem lịch
            </button>
            <button className="accent" onClick={() => go(8)}>
              {data.customers.filter((c) => due(c, today(now))).length} khách
              đến hẹn chăm sóc
            </button>
            <p>
              Thử nghiệm với dữ liệu mẫu. Nhân viên AI và tư vấn được mô phỏng.
              Không đăng bài hoặc gửi tin thật.
            </p>
          </section>
        )}
      </header>
      <main key={page}>
        {page === 0 && (
          <ReviewDesk
            {...props}
            go={go}
            groups={groups}
            now={now}
            tab={deskTab}
            choose={setDeskTab}
          />
        )}
        {page === 0 && !brief && <ResumeTeam data={data} now={now} go={go} />}
        {page === 0 && (
          <DailyWatch
            alertsOpen={alertsOpen}
            setAlerts={changeAlerts}
            started={brief}
            start={startBrief}
            groups={groups}
            {...props}
            go={go}
            now={now}
          />
        )}
        {page === 0 && brief && <ResumeTeam data={data} now={now} go={go} />}
        {page === 0 && <PhoneStart data={data} go={go} />}
        {page === 0 && (
          <DailyView
            groups={groups}
            now={now}
            visit={go}
            selected={selected}
            choose={choose}
            menu={() => toggle(true)}
            dock={dock}
            configure={(ids) => {
              setDock(ids);
              try {
                localStorage.setItem("smart-dock", JSON.stringify(ids));
              } catch {
                alert("Chỉ áp dụng trong lần mở này.");
              }
            }}
          />
        )}
        {page === 0 && (
          <Inbox data={data} save={save} now={now} hunt={() => go(2)} />
        )}
        {from && (
          <button
            className="accent"
            onClick={() => go(from.page, from.id, from.code, undefined, true)}
          >
            ← {from.page === 0 ? "Việc hôm nay" : pages[from.page]}
          </button>
        )}
        {page === 1 && !productCode && (
          <TeamList now={now} data={data} go={go} />
        )}
        {page === 1 && productCode ? (
          <TeamBoard
            now={now}
            {...props}
            key={productCode}
            code={productCode}
            go={go}
          />
        ) : page < 2 ? (
          <Office {...props} home={!page} go={go} />
        ) : page === 2 ? (
          <Hunt
            openResearchTask={(id) => go(1, id)}
            key={shared}
            shared={shared}
            closeShare={closeShare}
            {...props}
            campaign={(code) => go(5, undefined, code)}
            team={(code) => go(1, undefined, code)}
            editDraft={(id) => go(4, id)}
          />
        ) : page === 3 ? (
          <Products
            openDraft={(id) => go(4, id)}
            {...props}
            team={(code) => go(1, undefined, code)}
            composeFor={(code) => go(4, undefined, code)}
          />
        ) : page === 4 ? (
          <Studio {...props} go={go} productCode={productCode} />
        ) : page === 5 ? (
          <Affiliate
            openTask={(id) => go(1, id)}
            report={(code) => go(10, undefined, code)}
            {...props}
            productCode={productCode}
            editDraft={(id) => go(4, id)}
          />
        ) : page === 6 ? (
          <Planner sourceCode={productCode} {...scheduling} />
        ) : page === 9 ? (
          <Automation {...scheduling} />
        ) : page === 7 ? (
          <Sales
            key={target ?? productCode ?? "session"}
            {...props}
            customerId={productCode}
            openProfile={(id) => go(8, id)}
          />
        ) : page === 8 ? (
          <Customers
            {...props}
            now={now}
            consult={(id) => go(7, undefined, id)}
          />
        ) : page === 10 ? (
          <Reports
            key={productCode}
            productCode={productCode}
            all={() => go(10)}
            {...props}
            now={now}
            team={(code) => go(1, undefined, code)}
          />
        ) : (
          <Settings {...props} blocked={!!error} />
        )}
        <p className="text-xs my-5">
          Thử nghiệm · Dữ liệu mẫu và dữ liệu bạn nhập được lưu cục bộ. AI mô
          phỏng.
        </p>
      </main>
      <div className="dock" role="navigation" aria-label="Lối tắt">
        {[0, ...dock].map((n) => {
          const Icon = icons[n];
          return (
            <button
              key={n}
              aria-current={page === n ? "page" : undefined}
              onClick={() => go(n)}
            >
              <Icon />
              {shortcuts[n]}
            </button>
          );
        })}
      </div>
      {(error || toast) && (
        <div className="toast" role="status">
          {error || toast}
        </div>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
storage
  .load()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      "Không đọc được dữ liệu. Hãy kiểm tra quyền IndexedDB và tải lại trang.",
    ),
  );

if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => console.warn("Chưa thể bật chế độ ngoại tuyến."));
