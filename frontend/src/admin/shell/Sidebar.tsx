import { NavLink, useLocation } from "react-router-dom";
import * as Icons from "../ui/Icons";
import type { IconName } from "../ui/Icons";
import logo from "../../assets/logo.svg";
import { CLUB_SHORT, CLUB_DOMAIN, CLUB_NAME } from "./club";

interface NavEntry {
  id: string;
  label: string;
  icon: IconName;
  to: string;
  count?: number;
}

const CONTENT_NAV: NavEntry[] = [
  { id: "dashboard", label: "Übersicht", icon: "Dashboard", to: "/admin" },
  { id: "news", label: "News", icon: "News", to: "/admin/news" },
  { id: "media", label: "Mediathek", icon: "Media", to: "/admin/media" },
  {
    id: "sponsors",
    label: "Sponsoren",
    icon: "Sponsors",
    to: "/admin/sponsors",
  },
  {
    id: "vorstand",
    label: "Vorstand",
    icon: "Vorstand",
    to: "/admin/vorstand",
  },
  {
    id: "training",
    label: "Training",
    icon: "Schedule",
    to: "/admin/training",
  },
];

const CONFIG_NAV: NavEntry[] = [
  {
    id: "public",
    label: "Website-Vorschau",
    icon: "Globe",
    to: "/admin/public",
  },
  {
    id: "admins",
    label: "Administratoren",
    icon: "Vorstand",
    to: "/admin/admins",
  },
];

function NavItem({
  entry,
  activePath,
}: Readonly<{
  entry: NavEntry;
  activePath: string;
}>) {
  const IconComponent = Icons[entry.icon];
  const active =
    entry.to === "/admin"
      ? activePath === "/admin" || activePath === "/admin/"
      : activePath.startsWith(entry.to);

  return (
    <NavLink
      to={entry.to}
      className={`nav-item ${active ? "active" : ""}`.trim()}
      end={entry.to === "/admin"}
    >
      <IconComponent className="nav-icon" />
      <span className="flex-1">{entry.label}</span>
      {entry.count != null && (
        <span
          className="font-mono text-[11px]"
          style={{ color: active ? "var(--paper-3)" : "var(--ink-3)" }}
        >
          {entry.count}
        </span>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside
      className="sticky top-0 z-10 flex h-screen w-[248px] shrink-0 flex-col"
      style={{
        background: "color-mix(in oklab, var(--paper-2) 70%, transparent)",
        borderRight: "1px solid var(--rule)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div className="rule-b px-5 py-5">
        <div className="flex items-center gap-3 select-none">
          <img
            src={logo}
            alt=""
            className="h-9 w-9 rounded-md"
            style={{ boxShadow: "0 0 16px var(--glow)" }}
          />
          <div className="min-w-0 flex-1 leading-tight">
            <div
              className="truncate text-[12px] font-semibold tracking-[0.04em]"
              style={{ color: "var(--ink)" }}
              title={CLUB_NAME}
            >
              {CLUB_SHORT}
            </div>
            <div
              className="truncate text-[11px] tracking-[0.18em]"
              style={{ color: "var(--ink-3)" }}
            >
              {CLUB_DOMAIN}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-auto px-3" aria-label="Hauptnavigation">
        <div
          className="caps px-3 pt-4 pb-2 text-[10px]"
          style={{ color: "var(--ink-3)" }}
        >
          Inhalte
        </div>
        <div className="flex flex-col gap-0.5">
          {CONTENT_NAV.map((n) => (
            <NavItem key={n.id} entry={n} activePath={pathname} />
          ))}
        </div>

        <div
          className="caps px-3 pt-5 pb-2 text-[10px]"
          style={{ color: "var(--ink-3)" }}
        >
          Konfiguration
        </div>
        <div className="flex flex-col gap-0.5">
          {CONFIG_NAV.map((n) => (
            <NavItem key={n.id} entry={n} activePath={pathname} />
          ))}
        </div>
      </nav>
    </aside>
  );
}
