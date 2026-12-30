import { Fragment } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import * as Icons from "../ui/Icons";
import { breadcrumbsFor } from "./breadcrumbs";

function initials(email: string): string {
  const local = email.split("@")[0] ?? email;
  const parts = local.split(/[^a-z0-9]+/i).filter(Boolean);
  if (parts.length === 0) return email.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function Topbar({
  navOpen = false,
  onToggleNav = () => {},
}: Readonly<{ navOpen?: boolean; onToggleNav?: () => void }>) {
  const { admin, logout } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const crumbs = breadcrumbsFor(pathname);
  const seenCrumbs = new Map<string, number>();
  const keyedCrumbs = crumbs.map((label) => {
    const occurrence = (seenCrumbs.get(label) ?? 0) + 1;
    seenCrumbs.set(label, occurrence);
    return { key: `${pathname}:${label}:${occurrence}`, label };
  });

  async function onLogout() {
    await logout();
    void nav("/admin/login", { replace: true });
  }

  return (
    <header
      className="h-[60px] sticky top-0 z-20 flex items-center gap-3 px-4 rule-b md:gap-6 md:px-10"
      style={{
        background: "color-mix(in oklab, var(--paper) 70%, transparent)",
        backdropFilter: "blur(16px)",
      }}
    >
      <button
        type="button"
        onClick={onToggleNav}
        aria-label={navOpen ? "Navigation schließen" : "Navigation öffnen"}
        aria-expanded={navOpen}
        className="cs-focus inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md lg:hidden"
        style={{ color: "var(--ink-2)" }}
      >
        <Icons.Menu size={18} />
      </button>

      <div
        className="flex items-center gap-2 text-[13px] min-w-0"
        style={{ color: "var(--ink-3)" }}
        aria-label="Breadcrumb"
      >
        {keyedCrumbs.map((crumb, i) => (
          <Fragment key={crumb.key}>
            {i > 0 && (
              <span style={{ color: "var(--ink-4)" }} aria-hidden="true">
                /
              </span>
            )}
            <span
              className="truncate"
              style={{
                color:
                  i === keyedCrumbs.length - 1 ? "var(--ink)" : "var(--ink-3)",
              }}
            >
              {crumb.label}
            </span>
          </Fragment>
        ))}
      </div>

      <div className="flex-1" />

      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="hidden lg:inline-flex items-center gap-1.5 text-[12.5px] cs-focus"
        style={{ color: "var(--ink-2)" }}
      >
        <Icons.External size={13} />
        Website ansehen
      </a>

      <div className="hidden md:block w-px h-5" style={{ background: "var(--rule-2)" }} />

      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center font-medium text-[11px]"
          style={{
            background: "var(--primary)",
            color: "#fff",
          }}
          title={admin?.email ?? ""}
          aria-hidden="true"
        >
          {admin ? initials(admin.email) : "··"}
        </div>
        <div className="hidden lg:block leading-tight max-w-[180px]">
          <div
            className="text-[12.5px] font-medium truncate"
            style={{ color: "var(--ink)" }}
          >
            {admin?.email ?? ""}
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="btn-ghost cs-focus ml-1 h-8 px-3 rounded-md text-[12px] font-medium"
          style={{ borderRadius: 8 }}
        >
          Abmelden
        </button>
      </div>
    </header>
  );
}
