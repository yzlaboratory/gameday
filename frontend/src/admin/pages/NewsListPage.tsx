import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { News } from "../types";
import { Button, Card, PageHeader } from "../ui";
import * as Icons from "../ui/Icons";
import { thumbUrl } from "./media/helpers";

const ROW_COLS = "80px 1fr 140px 140px";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.slice(0, 10);
}

export default function NewsListPage() {
  const nav = useNavigate();
  const [items, setItems] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get<News[]>("/api/news?status=published")
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Unbekannter Fehler");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const visible = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.tag.toLowerCase().includes(q) ||
        n.short.toLowerCase().includes(q),
    );
  }, [items, search]);

  return (
    <div>
      <PageHeader title="News"
        subtitle="Veröffentlichte Meldungen."
        right={
          <Button
            kind="primary"
            size="md"
            leading={<Icons.Plus size={14} />}
            onClick={() => nav("/admin/news/new")}
          >
            Neue Meldung
          </Button>
        }
      />

      <div className="px-4 pb-10 md:px-10">
        {error && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-[13px]"
            style={{
              background: "oklch(0.5 0.18 25 / 0.12)",
              color: "var(--accent)",
              border: "1px solid oklch(0.5 0.18 25 / 0.4)",
            }}
          >
            <span>Meldungen konnten nicht geladen werden: {error}</span>
            <Button
              kind="ghost"
              size="sm"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Erneut versuchen
            </Button>
          </div>
        )}
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
          <div
            className="rule-b flex items-center justify-end p-3"
            style={{ minHeight: 56 }}
          >
            <label
              className="flex items-center gap-2 h-9 w-[260px] px-3 rounded-md"
              style={{
                background: "var(--paper)",
                border: "1px solid var(--rule-2)",
              }}
            >
              <Icons.Search size={14} stroke="var(--ink-3)" />
              <input
                type="search"
                placeholder="Suchen…"
                aria-label="Meldungen durchsuchen"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-transparent outline-none text-[12.5px]"
                style={{ color: "var(--ink)" }}
              />
            </label>
          </div>

          <div
            className="grid text-[10.5px] caps rule-b"
            style={{
              gridTemplateColumns: ROW_COLS,
              color: "var(--ink-3)",
            }}
          >
            <div className="px-4 py-2.5">Bild</div>
            <div className="px-4 py-2.5">Titel</div>
            <div className="px-4 py-2.5">Tag</div>
            <div className="px-4 py-2.5">Datum</div>
          </div>

          {loading && (
            <output
              className="block px-4 py-12 text-center"
              style={{ color: "var(--ink-3)" }}
            >
              Lade…
            </output>
          )}
          {!loading && !error && visible.length === 0 && (
            <div
              className="px-4 py-12 text-center"
              style={{ color: "var(--ink-3)" }}
            >
              {search.trim()
                ? `Keine Treffer für „${search}".`
                : "Keine Einträge."}
            </div>
          )}
          {!loading &&
            visible.map((n) => {
              const heroSrc = n.hero ? thumbUrl(n.hero) : null;
              return (
              <a
                key={n.id}
                href={`/admin/news/${n.id}`}
                aria-label={`${n.title || "Meldung"} bearbeiten`}
                onClick={(e) => {
                  e.preventDefault();
                  nav(`/admin/news/${n.id}`);
                }}
                onKeyDown={(e) => {
                  if (e.key === " ") {
                    e.preventDefault();
                    nav(`/admin/news/${n.id}`);
                  }
                }}
                className="row-hover grid cs-focus cursor-pointer no-underline"
                style={{
                  gridTemplateColumns: ROW_COLS,
                  borderBottom: "1px solid var(--rule)",
                  color: "inherit",
                }}
              >
                <div className="px-4 py-3 flex items-center">
                  {heroSrc ? (
                    <img
                      src={heroSrc}
                      alt=""
                      className="w-12 h-12 rounded object-cover"
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded stripes"
                      style={{ background: "var(--paper-3)" }}
                    />
                  )}
                </div>
                <div className="px-4 py-3 min-w-0">
                  <div
                    className="text-[13.5px] font-medium truncate"
                    style={{ color: "var(--ink)" }}
                  >
                    {n.title}
                  </div>
                  <div
                    className="text-[12px] mt-0.5 truncate"
                    style={{ color: "var(--ink-3)" }}
                  >
                    {n.short}
                  </div>
                </div>
                <div
                  className="px-4 py-3 text-[12.5px] flex items-center"
                  style={{ color: "var(--ink-2)" }}
                >
                  {n.tag}
                </div>
                <div
                  className="px-4 py-3 font-mono text-[12px] flex items-center"
                  style={{ color: "var(--ink-2)" }}
                >
                  {formatDate(n.publishAt ?? n.createdAt)}
                </div>
              </a>
              );
            })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
