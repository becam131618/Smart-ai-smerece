"use client";
import { Fragment, useRef, useState } from "react";
import Link from "next/link";
import {
  ListChecks,
  Menu,
  PanelLeft,
  Bell,
  Search,
  LogOut,
  LayoutDashboard,
  Bot,
  Users,
  ChartLine,
  Radar,
  PackageSearch,
  Megaphone,
  BriefcaseBusiness,
  PenTool,
  CalendarDays,
  MessagesSquare,
  PanelsTopLeft,
  Contact,
  Wallet,
  Plug,
  Settings,
  Building2,
  ShieldCheck,
  KeyRound,
  FileCode,
  Workflow,
  ScrollText,
  X,
} from "lucide-react";
import { Brand, Theme } from "./brand";
import { membership } from "@/lib/member-actions";
import { labels } from "@/lib/permissions";
import { logout } from "@/lib/actions";
import {
  officeMenu,
  officeParent,
  office,
  owner,
  normalize,
} from "@/lib/catalog";
const officeIcons = [
  LayoutDashboard,
  Bot,
  Users,
  ChartLine,
  Radar,
  PackageSearch,
  Megaphone,
  BriefcaseBusiness,
  PenTool,
  CalendarDays,
  MessagesSquare,
  PanelsTopLeft,
  Contact,
  Wallet,
  Plug,
  Settings,
  ListChecks,
];
const ownerIcons = [
  LayoutDashboard,
  Building2,
  Users,
  KeyRound,
  BriefcaseBusiness,
  ChartLine,
  Bot,
  Plug,
  FileCode,
  Workflow,
  Wallet,
  ScrollText,
  ShieldCheck,
];
export default function Shell({
  admin,
  current,
  account, choices, scope,
  alerts,
  name,
  children,
}: {
  admin: boolean;
  current: string;
  account: string; choices: {id:string; name:string; role:keyof typeof labels}[]; scope:string|null;
  alerts: string[];
  name: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false),
    [popup, setPopup] = useState(""),
    [q, setQ] = useState("");
  const trigger = useRef<HTMLElement | null>(null);
  const list = admin ? owner : office;
  const menu = admin ? owner : officeMenu;
  const active = admin ? current : officeParent(current);
  const matches = (
    admin
      ? list
      : [...officeMenu, ...office.filter(([k]) => officeParent(k) !== k)]
  ).filter(([key, title]) =>
    [title, list.find(([k]) => k === key)?.[1] ?? ""].some((label) =>
      normalize(label).includes(normalize(q)),
    ),
  );
  function toggle(k: string) {
    if (document.activeElement instanceof HTMLElement)
      trigger.current = document.activeElement;
    setPopup(popup === k ? "" : k);
  }
  return (
    <div
      className={
        "shell " +
        (collapsed ? "compact " : "") +
        (popup === "menu" ? "expanded" : "")
      }
      onKeyDown={(e) => {
        if (e.key === "Escape" && popup) {
          setPopup("");
          trigger.current?.focus();
        }
      }}
    >
      {popup && (
        <button
          className="veil"
          aria-label="Đóng"
          onClick={() => setPopup("")}
        />
      )}
      <aside>
        <div className="row">
          <Brand />
          <button
            aria-label="Đóng danh mục"
            className="mobile icon"
            onClick={() => toggle("menu")}
          >
            <X />
          </button>
        </div>
        <nav>
          {menu.map(([key, title, group], i) => {
            const Icon = admin
              ? ownerIcons[i]
              : officeIcons[office.findIndex(([k]) => k === key)];
            return (
              <Fragment key={key}>
                {!admin && menu[i - 1]?.[2] !== group && (
                  <span className="navGroup">{group}</span>
                )}
                <Link
                  title={title}
                  aria-current={key === active ? "page" : undefined}
                  href={"?m=" + key}
                  onClick={() => setPopup("")}
                >
                  <Icon />
                  <span>{title}</span>
                </Link>
              </Fragment>
            );
          })}
        </nav>
        <form action={logout}>
          <span className="account truncate mobileAccount">{account}</span>
          <button title="Đăng xuất">
            <LogOut />
            <span>Đăng xuất</span>
          </button>
        </form>
      </aside>
      <div className="workspace">
        <header className="row">
          <button
            aria-label="Mở danh mục"
            aria-expanded={popup === "menu"}
            className="icon mobile"
            onClick={() => toggle("menu")}
          >
            <Menu />
          </button>
          <button
            aria-label="Thu gọn hoặc mở rộng"
            className="icon desktop"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </button>
          {scope && choices.length>1 ? <form action={membership} className="row" style={{minWidth:0,maxWidth:"45%"}}>
            <input type="hidden" name="scope" value={scope}/>
            <select key={scope} style={{minWidth:0}} name="target" defaultValue={scope} aria-label="Văn phòng hoạt động">
              {choices.map(o=><option key={o.id} value={o.id}>{o.name} · {labels[o.role]}</option>)}
            </select>
            <button name="operation" value="switch">Đổi</button>
          </form> : <strong className="truncate">{name}</strong>}
          <small className="desktop truncate">{account}</small>
          <button
            aria-label="Tìm chức năng"
            aria-expanded={popup === "search"}
            className="icon ml-auto"
            onClick={() => toggle("search")}
          >
            <Search />
          </button>
          <Theme />
          <button
            aria-label="Thông báo"
            aria-expanded={popup === "alerts"}
            className="icon relative"
            onClick={() => toggle("alerts")}
          >
            <Bell />
            {alerts.length > 0 && <i className="dot" />}
          </button>
          {popup === "search" && (
            <div
              role="dialog"
              aria-label="Tìm chức năng"
              className="panel pop stack"
            >
              <input
                aria-label="Từ khóa tìm kiếm"
                autoFocus
                type="search"
                placeholder="Tìm chức năng"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {matches.length ? (
                matches.map(([k, title]) => (
                  <Link href={"?m=" + k} key={k} onClick={() => setPopup("")}>
                    {title}
                  </Link>
                ))
              ) : (
                <p>Không tìm thấy chức năng.</p>
              )}
            </div>
          )}
          {popup === "alerts" && (
            <div className="panel pop stack">
              <h3>Thông báo</h3>
              {alerts.length ? (
                alerts.map((a, i) => <p key={i}>{a}</p>)
              ) : (
                <p>Chưa có thông báo.</p>
              )}
            </div>
          )}
        </header>
        {children}
        {!admin && (
          <nav className="dock" aria-label="Truy cập nhanh">
            {(
              [
                ["director", "Điều phối", Bot],
                ["source", "Nguồn", Radar],
                ["analysis", "Duyệt", PackageSearch],
                ["campaign", "Kế hoạch", CalendarDays],
                ["sales", "Tư vấn", MessagesSquare],
              ] as const
            ).map(([key, title, Icon]) => (
              <Link
                key={key}
                href={"?m=" + key}
                aria-current={active === officeParent(key) ? "page" : undefined}
              >
                <Icon />
                {title}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
