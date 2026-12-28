import { useEffect, useMemo, useState } from "react";
import Footer from "../components/Footer";
import Skeleton from "../components/Skeleton";
import {
  FixtureCard,
  FixtureCardSkeleton,
  getCachedFixtures,
  loadFixtures,
  type Fixture,
  type FixturesPayload,
} from "../components/NextFixturesSection";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";

const SKELETON_GROUPS = [
  { id: "schedule-skeleton-group-1", cardKeys: ["schedule-skeleton-1-1"] },
  {
    id: "schedule-skeleton-group-2",
    cardKeys: [
      "schedule-skeleton-2-1",
      "schedule-skeleton-2-2",
      "schedule-skeleton-2-3",
      "schedule-skeleton-2-4",
    ],
  },
  {
    id: "schedule-skeleton-group-3",
    cardKeys: [
      "schedule-skeleton-3-1",
      "schedule-skeleton-3-2",
      "schedule-skeleton-3-3",
      "schedule-skeleton-3-4",
    ],
  },
  {
    id: "schedule-skeleton-group-4",
    cardKeys: [
      "schedule-skeleton-4-1",
      "schedule-skeleton-4-2",
      "schedule-skeleton-4-3",
      "schedule-skeleton-4-4",
    ],
  },
].map((group) => (
  <section
    key={group.id}
    className="flex flex-col gap-4 px-4 md:flex-row md:gap-6 md:px-20"
  >
    <div className="md:w-28 md:shrink-0 md:pt-4">
      <Skeleton className="h-[16.5px] w-24" />
    </div>
    <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {group.cardKeys.map((cardKey) => (
        <FixtureCardSkeleton key={cardKey} />
      ))}
    </div>
  </section>
));

const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

function monthKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unbekannt";
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export default function SchedulePage() {
  usePageTitle(pageTitle("Spiele"));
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

  const byMonth = useMemo(() => {
    const fixtures = data?.fixtures ?? [];
    const groups: Record<string, Fixture[]> = {};
    for (const f of fixtures) {
      const key = monthKey(f.kickoff);
      const group = groups[key];
      if (group) {
        group.push(f);
      } else {
        groups[key] = [f];
      }
    }
    return Object.entries(groups);
  }, [data]);

  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-10 md:mt-16 md:gap-12">
        <header className="flex flex-col gap-3 px-6 md:px-20">
          <h1
            className="section-eyebrow caps text-[13px] md:text-[14px]"
            style={{ color: "var(--ink-2)" }}
          >
            Spiele
          </h1>
        </header>

        {!loaded && SKELETON_GROUPS}

        {loaded && byMonth.length === 0 && (
          <p
            className="px-6 text-[14px] md:px-20"
            style={{ color: "var(--ink-3)" }}
          >
            Derzeit sind keine Spiele angesetzt.
          </p>
        )}

        {byMonth.map(([month, fixtures]) => (
          <section
            key={month}
            className="flex flex-col gap-4 px-4 md:flex-row md:gap-6 md:px-20"
          >
            <h2
              className="caps text-[12px] md:w-28 md:shrink-0 md:pt-4"
              style={{ color: "var(--ink-3)" }}
            >
              {month}
            </h2>
            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {fixtures.map((f) => (
                <FixtureCard key={f.id} fixture={f} />
              ))}
            </div>
          </section>
        ))}

        <Footer />
      </div>
    </div>
  );
}
