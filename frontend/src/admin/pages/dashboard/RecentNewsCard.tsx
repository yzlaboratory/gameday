import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Card } from "../../ui";
import type { News } from "../../types";
import { formatShortDate } from "./format";

export interface RecentNewsCardProps {
  news: News[];
  limit?: number;
}

export function RecentNewsCard({
  news,
  limit = 5,
}: Readonly<RecentNewsCardProps>) {
  const visible = useMemo(
    () =>
      [...news]
        .filter((n) => n.status !== "deleted")
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
        .slice(0, limit),
    [news, limit],
  );

  return (
    <Card padded={false}>
      <div className="rule-b px-5 py-4">
        <div className="font-display text-[20px]">Zuletzt geändert</div>
      </div>

      {visible.length === 0 ? (
        <div
          className="px-5 py-8 text-center text-[13px]"
          style={{ color: "var(--ink-3)" }}
        >
          Keine Meldungen vorhanden.
        </div>
      ) : (
        visible.map((n, i) => (
          <Link
            key={n.id}
            to={`/admin/news/${n.id}`}
            className="row-hover flex items-center gap-4 px-5 py-3.5 no-underline"
            style={{
              borderTop: i ? "1px solid var(--rule)" : "none",
              color: "var(--ink)",
            }}
          >
            <div className="w-14 text-right">
              <div
                className="font-mono text-[12px]"
                style={{ color: "var(--ink-3)" }}
              >
                {formatShortDate(n.publishAt ?? n.updatedAt)}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] leading-snug font-medium">
                {n.title || "(ohne Titel)"}
              </div>
              <div
                className="mt-0.5 flex items-center gap-2 text-[12px]"
                style={{ color: "var(--ink-3)" }}
              >
                {n.tag && <span>{n.tag}</span>}
              </div>
            </div>
          </Link>
        ))
      )}
    </Card>
  );
}
