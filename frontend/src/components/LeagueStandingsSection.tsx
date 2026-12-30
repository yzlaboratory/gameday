import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Skeleton from "./Skeleton";
import Frontpageheader from "./Frontpageheader";
import { ChevronDownIcon } from "./icons";
import { formatDate } from "../utilities/format";
import { readInitialData } from "../utilities/publicData";

interface StandingRow {
  rank: number;
  matches: number;
  wins: number;
  draws: number;
  defeats: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  penaltyPoints: number;
  team: {
    slug: string;
    clubSlug?: string;
    name: string;
    shortName: string;
    logo: string | null;
  };
  isOwnClub: boolean;
}

interface StandingsPayload {
  fetchedAt: string | null;
  competition: { slug: string; name: string; season: string } | null;
  standings: StandingRow[];
}

interface Props {
  hideHeading?: boolean;
}

const HEAD_CLASS = "caps text-[12px]";
const META_ROW_CLASS = "min-h-[37.5px] sm:min-h-[18.75px]";
const ROW_RADIUS = 2;
const SKELETON_ROW_KEYS = Array.from(
  { length: ROW_RADIUS * 2 + 1 },
  (_, i) => `skeleton-row-${i}`,
);
const SKELETON_CELL_KEYS = ["skeleton-s", "skeleton-u", "skeleton-n"];

let cachedStandings: StandingsPayload | null =
  readInitialData<StandingsPayload>("/api/fupa/standings");
let standingsPromise: Promise<StandingsPayload> | null = null;

function loadStandings(): Promise<StandingsPayload> {
  standingsPromise ??= fetch("/api/fupa/standings")
    .then((r) => {
      if (!r.ok) throw new Error(`standings: ${r.status}`);
      return r.json() as Promise<StandingsPayload>;
    })
    .then((d) => {
      cachedStandings = d;
      return d;
    })
    .catch((error) => {
      standingsPromise = null;
      throw error;
    });
  return standingsPromise;
}

export default function LeagueStandingsSection({ hideHeading = false }: Readonly<Props>) {
  const [data, setData] = useState<StandingsPayload | null>(cachedStandings);
  const [loaded, setLoaded] = useState(cachedStandings !== null);
  const [expanded, setExpanded] = useState(false);
  const tableId = useId();
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const animationStartHeightRef = useRef<number | null>(null);
  const animationCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadStandings()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      animationCleanupRef.current?.();
    };
  }, []);

  useLayoutEffect(() => {
    const wrap = tableWrapRef.current;
    const from = animationStartHeightRef.current;
    animationCleanupRef.current?.();
    animationCleanupRef.current = null;
    animationStartHeightRef.current = null;
    if (!wrap || from === null) return;
    wrap.style.transition = "";
    wrap.style.height = "";
    wrap.style.overflow = "";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = wrap.scrollHeight;
    if (Math.abs(to - from) < 1) return;
    wrap.style.transition = "none";
    wrap.style.height = `${from}px`;
    wrap.style.overflow = "hidden";
    wrap.style.height = `${wrap.offsetHeight}px`;
    wrap.style.transition = "height 280ms cubic-bezier(0.2, 0.7, 0.2, 1)";
    wrap.style.height = `${to}px`;
    const finish = (event: TransitionEvent) => {
      if (event.propertyName !== "height") return;
      wrap.style.transition = "";
      wrap.style.height = "";
      wrap.style.overflow = "";
      animationCleanupRef.current = null;
      wrap.removeEventListener("transitionend", finish);
    };
    wrap.addEventListener("transitionend", finish);
    animationCleanupRef.current = () => {
      wrap.removeEventListener("transitionend", finish);
    };
  }, [expanded]);

  const toggleExpanded = () => {
    const wrap = tableWrapRef.current;
    if (wrap) animationStartHeightRef.current = wrap.getBoundingClientRect().height;
    setExpanded((value) => !value);
  };

  const rows = data?.standings ?? [];
  const competition = data?.competition;
  const ownIndex = rows.findIndex((row) => row.isOwnClub);
  const collapsedRows =
    ownIndex >= 0
      ? rows.slice(
          Math.max(0, ownIndex - ROW_RADIUS),
          ownIndex + ROW_RADIUS + 1,
        )
      : rows.slice(0, ROW_RADIUS * 2 + 1);
  const visibleRows = expanded ? rows : collapsedRows;
  const canToggle = collapsedRows.length < rows.length;

  let footer: ReactNode = null;
  if (!loaded) {
    footer = (
      <div
        className="flex min-h-11 items-center justify-center px-4 py-3"
        style={{ borderTop: "1px solid var(--rule)" }}
      >
        <Skeleton className="h-5 w-[170px]" />
      </div>
    );
  } else if (canToggle) {
    footer = (
      <button
        type="button"
        onClick={toggleExpanded}
        aria-expanded={expanded}
        aria-controls={tableId}
        className="cs-focus flex min-h-11 w-full items-center justify-center gap-1.5 px-4 py-3 text-[13px] leading-5 font-medium"
        style={{
          borderTop: "1px solid var(--rule)",
          color: "var(--primary-2)",
        }}
      >
        {expanded ? "Weniger anzeigen" : "Alle Plätze anzeigen"}
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>
    );
  }

  return (
    <section className="leaguestandings flex w-full flex-col">
      {!hideHeading && <Frontpageheader text="Tabelle" />}

      <div
        className={`px-6 text-[13px] md:px-20 ${META_ROW_CLASS}`}
        style={{ color: "var(--ink-3)" }}
      >
        {!loaded ? (
          <span className="flex flex-col justify-center sm:flex-row sm:items-center sm:gap-x-3">
            <Skeleton className="h-[19.5px] w-[190px]" />
            <Skeleton className="h-[19.5px] w-[150px]" />
          </span>
        ) : (
          <>
            {competition && (
              <span className="mr-3" style={{ color: "var(--ink-2)" }}>
                {competition.name} · Saison {competition.season}
              </span>
            )}
            <span>
              zuletzt aktualisiert: {formatDate(data?.fetchedAt)}
            </span>
          </>
        )}
      </div>

      <div className="mt-4 w-full px-4 md:px-20">
        <div className="cs-card w-full overflow-hidden p-0">
          <div ref={tableWrapRef} className="overflow-hidden">
            <table
              id={tableId}
              className="leaguetable w-full table-fixed border-collapse text-[13px] md:text-[14px]"
            >
            <thead>
              <tr
                className={HEAD_CLASS}
                style={{
                  background: "var(--paper-3)",
                  color: "var(--ink-3)",
                }}
              >
                <th className="w-10 py-2.5 pr-1 pl-2 text-right">#</th>
                <th className="py-2.5 pl-3 text-left">Team</th>
                <th className="w-11 py-2.5 text-center">Sp</th>
                <th className="hidden w-11 py-2.5 text-center md:table-cell">
                  S
                </th>
                <th className="hidden w-11 py-2.5 text-center md:table-cell">
                  U
                </th>
                <th className="hidden w-11 py-2.5 text-center md:table-cell">
                  N
                </th>
                <th className="hidden w-20 py-2.5 text-center md:table-cell">
                  Tore
                </th>
                <th className="w-14 py-2.5 text-center">Diff.</th>
                <th className="w-11 py-2.5 pr-3 text-right">P</th>
              </tr>
            </thead>
            <tbody>
              {!loaded &&
                SKELETON_ROW_KEYS.map((rowKey) => (
                  <tr
                    key={rowKey}
                    style={{ borderTop: "1px solid var(--rule)" }}
                  >
                    <td className="py-2.5 pr-1 pl-2">
                      <Skeleton className="ml-auto h-5 w-4" />
                    </td>
                    <td className="py-2.5 pl-3">
                      <Skeleton className="h-5 w-[140px]" />
                    </td>
                    <td className="py-2.5">
                      <Skeleton className="mx-auto h-5 w-[18px]" />
                    </td>
                    {SKELETON_CELL_KEYS.map((cellKey) => (
                      <td
                        key={cellKey}
                        className="hidden py-2.5 text-center md:table-cell"
                      >
                        <Skeleton className="mx-auto h-5 w-[18px]" />
                      </td>
                    ))}
                    <td className="hidden py-2.5 text-center md:table-cell">
                      <Skeleton className="mx-auto h-5 w-10" />
                    </td>
                    <td className="py-2.5 text-center">
                      <Skeleton className="mx-auto h-5 w-[26px]" />
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <Skeleton className="ml-auto h-5 w-[18px]" />
                    </td>
                  </tr>
                ))}

              {loaded && rows.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-6 text-center text-sm"
                    style={{ color: "var(--ink-3)" }}
                  >
                    Die Tabelle ist derzeit nicht verfügbar.
                  </td>
                </tr>
              )}

              {visibleRows.map((row) => (
                <tr
                  key={row.team.slug}
                  data-own-club={row.isOwnClub ? "true" : "false"}
                  className="row-hover"
                  style={{
                    borderTop: "1px solid var(--rule)",
                    background: row.isOwnClub
                      ? "oklch(0.55 0.17 262 / 0.16)"
                      : "transparent",
                    color: row.isOwnClub ? "var(--ink)" : "var(--ink-2)",
                    fontWeight: row.isOwnClub ? 600 : 400,
                  }}
                >
                  <td className="py-2.5 pr-1 pl-2 text-right font-mono">
                    {row.rank}
                  </td>
                  <td className="py-2.5 pl-3">
                    <span className="flex min-w-0 items-center gap-2">
                      {row.team.logo && (
                        <img
                          src={row.team.logo}
                          alt=""
                          className="h-5 w-5 shrink-0 object-contain"
                          loading="lazy"
                        />
                      )}
                      <span
                        className="min-w-0 whitespace-normal break-words leading-snug"
                        title={row.team.name}
                      >
                        {row.team.name}
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 text-center font-mono">
                    {row.matches}
                  </td>
                  <td className="hidden py-2.5 text-center font-mono md:table-cell">
                    {row.wins}
                  </td>
                  <td className="hidden py-2.5 text-center font-mono md:table-cell">
                    {row.draws}
                  </td>
                  <td className="hidden py-2.5 text-center font-mono md:table-cell">
                    {row.defeats}
                  </td>
                  <td className="hidden py-2.5 text-center font-mono md:table-cell">
                    {row.goalsFor}:{row.goalsAgainst}
                  </td>
                  <td className="py-2.5 text-center font-mono">
                    {row.goalDifference > 0 ? "+" : ""}
                    {row.goalDifference}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono font-bold">
                    {row.points}
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
          {footer}
        </div>
      </div>
    </section>
  );
}
