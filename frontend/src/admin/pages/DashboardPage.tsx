import { useEffect, useState } from "react";
import { api } from "../api";
import type { News, Sponsor, Vorstand } from "../types";
import { Button, PageHeader } from "../ui";
import { ActivityCard } from "./dashboard/ActivityCard";
import { mergeActivity } from "./dashboard/activity";
import { KpiStrip } from "./dashboard/KpiStrip";
import {
  newsKpi,
  sponsorKpi,
  vorstandKpi,
  type NewsKpi,
  type SponsorKpi,
  type TabViewsKpi,
  type VorstandKpi,
} from "./dashboard/kpi";

interface DashboardData {
  news: News[];
  sponsors: Sponsor[];
  vorstand: Vorstand[];
}

interface DerivedKpis {
  news: NewsKpi;
  sponsors: SponsorKpi;
  vorstand: VorstandKpi;
}

const ZERO_KPIS: DerivedKpis = {
  news: { published: 0, drafts: 0, scheduled: 0, withdrawn: 0 },
  sponsors: { active: 0, archived: 0 },
  vorstand: { active: 0, withoutPortrait: 0 },
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [views, setViews] = useState<TabViewsKpi | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void (async () => {
      try {
        const [news, sponsors, vorstand] = await Promise.all([
          api.get<News[]>("/api/news"),
          api.get<Sponsor[]>("/api/sponsors"),
          api.get<Vorstand[]>("/api/vorstand"),
        ]);
        if (!cancelled) setData({ news, sponsors, vorstand });
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Unbekannter Fehler");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ days: number; counts: TabViewsKpi }>("/api/analytics/tabs")
      .then((res) => {
        const counts = res?.counts;
        if (!cancelled && counts) setViews(counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const now = new Date();
  const kpis: DerivedKpis = data
    ? {
        news: newsKpi(data.news),
        sponsors: sponsorKpi(data.sponsors),
        vorstand: vorstandKpi(data.vorstand),
      }
    : ZERO_KPIS;
  const activity = data
    ? mergeActivity(data.news, data.sponsors, data.vorstand, 10)
    : [];

  return (
    <div>
      <PageHeader title="Übersicht" />

      <div className="px-4 pb-14 md:px-10" data-testid="dashboard-body">
        {!data && !error && (
          <div role="status" className="sr-only">
            Lade Übersicht…
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-[13px]"
            style={{
              background: "oklch(0.5 0.18 25 / 0.12)",
              color: "var(--accent)",
              border: "1px solid oklch(0.5 0.18 25 / 0.4)",
            }}
          >
            <span>Daten konnten nicht geladen werden: {error}</span>
            <Button
              kind="ghost"
              size="sm"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Erneut versuchen
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
          <KpiStrip
            news={kpis.news}
            sponsors={kpis.sponsors}
            vorstand={kpis.vorstand}
            views={views}
          />
          <ActivityCard items={activity} now={now} />
        </div>
      </div>
    </div>
  );
}
