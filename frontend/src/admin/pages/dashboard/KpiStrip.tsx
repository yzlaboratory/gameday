import { Card } from "../../ui";
import type {
  NewsKpi,
  SponsorKpi,
  TabViewsKpi,
  VorstandKpi,
} from "./kpi";
import {
  newsSubline,
  sponsorSubline,
  viewsSubline,
  vorstandSubline,
} from "./kpi";

interface KpiCardProps {
  label: string;
  value: string | number;
  sub: string;
  muted?: boolean;
}

function KpiCard({
  label,
  value,
  sub,
  muted = false,
}: Readonly<KpiCardProps>) {
  return (
    <Card padded={false} className="p-5">
      <div
        className="caps relative text-[10.5px]"
        style={{ color: "var(--ink-3)" }}
      >
        {label}
      </div>
      <div
        className={`font-display relative mt-2 text-[40px] leading-none ${muted ? "opacity-60" : ""}`}
      >
        {value}
      </div>
      <div
        className="relative mt-2 text-[12px]"
        style={{ color: "var(--ink-3)" }}
      >
        {sub}
      </div>
    </Card>
  );
}

export interface KpiStripProps {
  news: NewsKpi;
  sponsors: SponsorKpi;
  vorstand: VorstandKpi;
  views?: TabViewsKpi | null;
}

export function KpiStrip({
  news,
  sponsors,
  vorstand,
  views,
}: Readonly<KpiStripProps>) {
  return (
    <div
      data-testid="kpi-strip"
      className="flex flex-col gap-4"
    >
      <KpiCard label="Meldungen" value={news.published} sub={newsSubline(news)} />
      <KpiCard
        label="Seitenaufrufe / 7 T."
        value={views ? views.total : "—"}
        sub={views ? viewsSubline(views) : "Noch keine Daten"}
        muted={!views}
      />
      <KpiCard
        label="Aktive Sponsoren"
        value={sponsors.active}
        sub={sponsorSubline(sponsors)}
      />
      <KpiCard
        label="Vorstandsmitglieder"
        value={vorstand.active}
        sub={vorstandSubline(vorstand)}
      />
    </div>
  );
}
