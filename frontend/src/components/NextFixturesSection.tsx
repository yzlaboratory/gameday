import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Skeleton from "./Skeleton";
import Frontpageheader from "./Frontpageheader";
import { formatKickoff, formatKickoffDay } from "../utilities/format";
import { readInitialData } from "../utilities/publicData";

export interface Fixture {
  id: number;
  slug: string;
  kickoff: string;
  home: {
    name: string;
    shortName: string;
    clubSlug?: string;
    logo: string | null;
  };
  away: {
    name: string;
    shortName: string;
    clubSlug?: string;
    logo: string | null;
  };
  ourSide: "home" | "away" | null;
  competition: string;
  competitionShort: string;
  category: string;
  live: boolean;
}

export interface FixturesPayload {
  fetchedAt: string | null;
  fixtures: Fixture[];
}

const GRID_CLASS =
  "grid w-full grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-20 lg:grid-cols-3";
const FIXTURE_SKELETON_KEYS = [
  "fixture-skeleton-1",
  "fixture-skeleton-2",
  "fixture-skeleton-3",
  "fixture-skeleton-4",
  "fixture-skeleton-5",
  "fixture-skeleton-6",
  "fixture-skeleton-7",
  "fixture-skeleton-8",
  "fixture-skeleton-9",
  "fixture-skeleton-10",
  "fixture-skeleton-11",
  "fixture-skeleton-12",
];

let cachedFixtures: FixturesPayload | null =
  readInitialData<FixturesPayload>("/api/fupa/fixtures");
let fixturesPromise: Promise<FixturesPayload> | null = null;

export function getCachedFixtures(): FixturesPayload | null {
  return cachedFixtures;
}

export function loadFixtures(): Promise<FixturesPayload> {
  fixturesPromise ??= fetch("/api/fupa/fixtures")
    .then((r) => {
      if (!r.ok) throw new Error(`fixtures: ${r.status}`);
      return r.json() as Promise<FixturesPayload>;
    })
    .then((d) => {
      cachedFixtures = d;
      return d;
    })
    .catch((error) => {
      fixturesPromise = null;
      throw error;
    });
  return fixturesPromise;
}

export function FixtureCardSkeleton({
  featured = false,
}: Readonly<{
  featured?: boolean;
}>) {
  return (
    <div className="cs-tile relative flex w-full flex-col gap-3 p-4">
      {featured && (
        <Skeleton className="inline-flex h-[20.5px] w-28 rounded-full" />
      )}
      <header className="flex items-center justify-between gap-2 text-[13px]">
        <Skeleton className="h-[18px] w-24" />
        <Skeleton className="h-[18px] w-10" />
      </header>
      <div className="flex flex-col gap-2.5">
        {[0, 1].map((row) => (
          <div key={row} className="flex items-center gap-3">
            <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
            <Skeleton
              className="h-[21px]"
              style={{ width: row === 0 ? "55%" : "70%" }}
            />
          </div>
        ))}
      </div>
      <footer className="rule-t flex items-center justify-between gap-2 pt-3 text-[13px]">
        <Skeleton className="h-[22.5px] w-[58px] rounded-md" />
        <Skeleton className="h-[18px] w-24" />
      </footer>
    </div>
  );
}

function sideLabelFor(side: Fixture["ourSide"]): string {
  if (side === "home") return "Heim";
  if (side === "away") return "Auswärts";
  return "Neutral";
}

export function FixtureCard({
  fixture,
  featured = false,
}: Readonly<{
  fixture: Fixture;
  featured?: boolean;
}>) {
  const kickoff = formatKickoff(fixture.kickoff);
  const sideLabel = sideLabelFor(fixture.ourSide);

  return (
    <article
      className="fixturecard cs-tile relative flex w-full flex-col gap-3 p-4"
      data-fixture-id={fixture.id}
      data-our-side={fixture.ourSide ?? ""}
      data-featured={featured ? "true" : undefined}
      style={featured ? { borderColor: "var(--primary)" } : undefined}
    >
      {featured && (
        <span
          className="caps inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px]"
          style={{
            background: "oklch(0.55 0.17 262 / 0.2)",
            color: "var(--primary-2)",
          }}
        >
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--primary)" }}
          />
          <span>Nächstes Spiel</span>
        </span>
      )}
      <header className="flex items-center justify-between gap-2 text-[13px]">
        <span className="font-mono" style={{ color: "var(--ink-3)" }}>
          {formatKickoffDay(kickoff)}
        </span>
        {fixture.live ? (
          <span
            className="fixture-live caps inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px]"
            style={{
              background: "oklch(0.55 0.2 25 / 0.18)",
              color: "oklch(0.85 0.15 25)",
              border: "1px solid oklch(0.55 0.2 25 / 0.4)",
            }}
          >
            <span
              className="live-dot inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: "oklch(0.7 0.2 25)" }}
            />
            <span>Live</span>
          </span>
        ) : (
          <span className="font-mono" style={{ color: "var(--ink-2)" }}>
            {kickoff.time}
          </span>
        )}
      </header>
      <div className="flex flex-col gap-2.5">
        <TeamRow team={fixture.home} emphasise={fixture.ourSide === "home"} />
        <TeamRow team={fixture.away} emphasise={fixture.ourSide === "away"} />
      </div>
      <footer
        className="rule-t flex items-center justify-between gap-2 pt-3 text-[13px]"
        style={{ color: "var(--ink-3)" }}
      >
        <span
          className="caps inline-flex shrink-0 items-center justify-center rounded-md px-2 py-0.5 text-[12px]"
          style={{
            background: "var(--paper-3)",
            border: "1px solid var(--rule-2)",
            color: "var(--ink-2)",
          }}
        >
          {sideLabel}
        </span>
        <span className="truncate">
          {fixture.competition || fixture.category}
        </span>
      </footer>
    </article>
  );
}

function TeamRow({
  team,
  emphasise,
}: Readonly<{
  team: Fixture["home"];
  emphasise: boolean;
}>) {
  return (
    <div className="flex items-center gap-3">
      {team.logo ? (
        <img
          src={team.logo}
          alt=""
          className="h-6 w-6 shrink-0 object-contain"
          loading="lazy"
        />
      ) : (
        <div
          className="h-6 w-6 shrink-0 rounded-full"
          style={{ background: "var(--paper-3)" }}
        />
      )}
      <span
        className={`truncate text-[14px] ${emphasise ? "font-semibold" : ""}`}
        style={{
          color: emphasise ? "var(--ink)" : "var(--ink-2)",
        }}
      >
        {team.name}
      </span>
    </div>
  );
}

interface Props {
  hideHeading?: boolean;
  limit?: number;
  showAllLink?: boolean;
}

export function useFixturesData(): {
  data: FixturesPayload | null;
  loaded: boolean;
} {
  const initial = getCachedFixtures();
  const [data, setData] = useState<FixturesPayload | null>(initial);
  const [loaded, setLoaded] = useState(initial !== null);

  useEffect(() => {
    let cancelled = false;
    loadFixtures()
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

  return { data, loaded };
}

export default function NextFixturesSection({
  hideHeading = false,
  limit = 3,
  showAllLink = true,
}: Readonly<Props>) {
  const { data, loaded } = useFixturesData();

  const fixtures = (data?.fixtures ?? []).slice(0, limit);

  return (
    <section className="nextfixtures flex w-full flex-col">
      {!hideHeading && <Frontpageheader text="Nächste Spiele" />}
      {!loaded && (
        <div className={GRID_CLASS}>
          {FIXTURE_SKELETON_KEYS.slice(0, limit).map((skeletonKey, index) => (
            <FixtureCardSkeleton
              key={skeletonKey}
              featured={index === 0}
            />
          ))}
        </div>
      )}
      {!loaded && (
        <div
          className="mt-4 px-4 text-right text-sm md:px-20"
          aria-hidden="true"
        >
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium opacity-0">
            <span>Alle Spiele</span>
            <span>→</span>
          </span>
        </div>
      )}
      {loaded && fixtures.length === 0 && (
        <p
          className="px-4 text-sm md:px-20"
          style={{ color: "var(--ink-3)" }}
        >
          Derzeit sind keine Spiele angesetzt.
        </p>
      )}
      {loaded && fixtures.length > 0 && (
        <div className={GRID_CLASS}>
          {fixtures.map((fixture, index) => (
            <FixtureCard
              key={fixture.id}
              fixture={fixture}
              featured={index === 0}
            />
          ))}
        </div>
      )}
      {showAllLink && loaded && fixtures.length > 0 && (
        <div className="mt-4 px-4 text-right text-sm md:px-20">
          <Link
            to="/spiele"
            className="cs-focus inline-flex items-center gap-1.5 text-[13px] font-medium"
            style={{ color: "var(--primary-2)" }}
          >
            <span>Alle Spiele</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </section>
  );
}
