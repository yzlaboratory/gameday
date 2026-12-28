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

export default function Sidebar({
  open = false,
  onClose = () => {},
}: Readonly<{ open?: boolean; onClose?: () => void }>) {
  const { pathname } = useLocation();

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Navigation schließen"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
        />
      )}
      <aside
        aria-label="Admin-Navigation"
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-[min(280px,85vw)] shrink-0 flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:z-10 lg:w-[248px] lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "var(--paper-2)",
          borderRight: "1px solid var(--rule)",
        }}
      >
        <div className="rule-b flex items-center justify-between px-5 py-5">
          <div className="flex min-w-0 items-center gap-3 select-none">
            <img
              src={logo}
              alt=""
              className="h-9 w-9 rounded-md"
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Navigation schließen"
            className="cs-focus inline-flex h-9 w-9 items-center justify-center rounded-md lg:hidden"
            style={{ color: "var(--ink-2)" }}
          >
            <Icons.X size={18} />
          </button>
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
    </>
  );
}
