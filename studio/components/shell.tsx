"use client";
import { useState } from "react";
import Link from "next/link";
import {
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
import { logout } from "@/lib/actions";
import { office, owner, normalize } from "@/lib/catalog";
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
  alerts,
  name,
  children,
}: {
  admin: boolean;
  current: string;
  alerts: string[];
  name: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false),
    [popup, setPopup] = useState(""),
    [q, setQ] = useState("");
  const list = admin ? owner : office;
  const matches = list.filter(([, title]) =>
    normalize(title).includes(normalize(q)),
  );
  function toggle(k: string) {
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
        if (e.key === "Escape") setPopup("");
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
          {list.map(([key, title], i) => {
            const Icon = (admin ? ownerIcons : officeIcons)[i];
            return (
              <Link
                key={key}
                title={title}
                aria-current={key === current ? "page" : undefined}
                href={"?m=" + key}
                onClick={() => setPopup("")}
              >
                <Icon />
                <span>{title}</span>
              </Link>
            );
          })}
        </nav>
        <form action={logout}>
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
          <strong className="truncate">{name}</strong>
          <button
            aria-label="Tìm chức năng"
            className="icon ml-auto"
            onClick={() => toggle("search")}
          >
            <Search />
          </button>
          <Theme />
          <button
            aria-label="Thông báo"
            className="icon relative"
            onClick={() => toggle("alerts")}
          >
            <Bell />
            {alerts.length > 0 && <i className="dot" />}
          </button>
          {popup === "search" && (
            <div className="panel pop stack">
              <input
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
                aria-current={current === key ? "page" : undefined}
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
