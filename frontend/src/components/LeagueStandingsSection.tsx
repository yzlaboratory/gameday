import { useEffect, useState } from "react";
import Skeleton from "./Skeleton";
import Frontpageheader from "./Frontpageheader";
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

const HEAD_CLASS = "caps text-[11px]";
const META_ROW_CLASS = "min-h-[37.5px] sm:min-h-[18.75px]";

let cachedStandings: StandingsPayload | null =
  readInitialData<StandingsPayload>("/api/fupa/standings");
let standingsPromise: Promise<StandingsPayload> | null = null;

function loadStandings(): Promise<StandingsPayload> {
  if (!standingsPromise) {
    standingsPromise = fetch("/api/fupa/standings")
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
  }
  return standingsPromise;
}

export default function LeagueStandingsSection({ hideHeading = false }: Props) {
  const [data, setData] = useState<StandingsPayload | null>(cachedStandings);
  const [loaded, setLoaded] = useState(cachedStandings !== null);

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

  const rows = data?.standings ?? [];
  const competition = data?.competition;

  return (
    <section className="leaguestandings flex w-full flex-col">
      {!hideHeading && <Frontpageheader text="Tabelle" />}

      <div
        className={`px-6 text-[12.5px] md:px-20 ${META_ROW_CLASS}`}
        style={{ color: "var(--ink-3)" }}
      >
        {!loaded ? (
          <span className="flex flex-col justify-center sm:flex-row sm:items-center sm:gap-x-3">
            <Skeleton className="h-[18.75px] w-[190px]" />
            <Skeleton className="h-[18.75px] w-[150px]" />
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
          <table className="leaguetable w-full table-fixed border-collapse text-[12.5px] md:text-[13px]">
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
                Array.from({ length: 16 }).map((_, i) => (
                  <tr
                    key={`sk-${i}`}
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
                    {Array.from({ length: 3 }).map((_, j) => (
                      <td
                        key={j}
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

              {rows.map((row) => (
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
                      <span className="truncate" title={row.team.name}>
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
      </div>
    </section>
  );
}
