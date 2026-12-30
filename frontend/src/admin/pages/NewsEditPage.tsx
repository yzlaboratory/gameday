import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import slug from "slug";
import { api, ApiError } from "../api";
import type { Media, News, NewsBlock } from "../types";
import MediaUploader from "../components/MediaUploader";
import { Button, Card, ConfirmDialog, useToast } from "../ui";
import * as Icons from "../ui/Icons";
import BlockBody from "./news-editor/BlockBody";
import BlockInsert, {
  BLOCK_INSERT_OPTIONS,
} from "./news-editor/BlockInsert";
import BlockInspector from "./news-editor/BlockInspector";
import BlockRow from "./news-editor/BlockRow";
import MetadataPanel from "./news-editor/MetadataPanel";
import {
  blockIsEmpty,
  insertAfter,
  keyBlocks,
  type KeyedBlock,
  moveBlock,
  newBlock,
  removeBlock,
  stripKeys,
  updateBlock,
  wordCount,
} from "./news-editor/blocks";
import { useAutosave } from "./news-editor/useAutosave";

function formatSavedAgo(savedAt: number | null, now: number): string {
  if (!savedAt) return "noch nicht gespeichert";
  const secs = Math.round((now - savedAt) / 1000);
  if (secs < 5) return "gerade gespeichert";
  if (secs < 60) return `gespeichert vor ${secs} Sek.`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `gespeichert vor ${mins} Min.`;
  return `gespeichert vor ${Math.floor(mins / 60)} Std.`;
}

export default function NewsEditPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const editing = id !== undefined;
  const { notify } = useToast();

  const [loading, setLoading] = useState(editing);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");

  const [title, setTitle] = useState("");
  const [short, setShort] = useState("");
  const [tag, setTag] = useState("");
  const [slugVal, setSlugVal] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [blocks, setBlocks] = useState<KeyedBlock[]>([]);
  const [hero, setHero] = useState<Media | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [insertAfterKey, setInsertAfterKey] = useState<string | null>(null);

  const [mediaById, setMediaById] = useState<Map<number, Media>>(new Map());

  useEffect(() => {
    if (slugEdited) return;
    setSlugVal(slug(title, { lower: true }));
  }, [title, slugEdited]);

  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    api
      .get<News[]>(`/api/news`)
      .then((all) => {
        if (cancelled) return;
        const n = all.find((x) => x.id === Number(id));
        if (!n) {
          setGlobalError("Beitrag nicht gefunden.");
          setLoading(false);
          return;
        }
        setTitle(n.title);
        setShort(n.short);
        setTag(n.tag);
        setSlugVal(n.slug);
        setSlugEdited(true);
        setHero(n.hero);
        const initial = keyBlocks(
          n.blocks.length ? n.blocks : [newBlock("paragraph")],
        );
        setBlocks(initial);
        setActiveKey(initial[0]?.__key ?? null);
        setSavedSnapshot(
          JSON.stringify({
            title: n.title,
            short: n.short,
            tag: n.tag,
            slugVal: n.slug,
            blocks: initial,
            hero: n.hero,
          }),
        );
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setGlobalError(String(e));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editing, id]);

  useEffect(() => {
    if (editing) return;
    if (blocks.length > 0) return;
    const seed = keyBlocks([newBlock("paragraph")]);
    setBlocks(seed);
    setActiveKey(seed[0].__key);
    setSavedSnapshot(
      JSON.stringify({
        title: "",
        short: "",
        tag: "",
        slugVal: "",
        blocks: seed,
        hero: null,
      }),
    );
  }, [editing, blocks.length]);

  useEffect(() => {
    const unresolved = new Set<number>();
    for (const b of blocks) {
      if (b.kind === "image" && b.mediaId != null && !mediaById.has(b.mediaId)) {
        unresolved.add(b.mediaId);
      }
    }
    if (unresolved.size === 0) return;
    let cancelled = false;
    void (async () => {
      const results = await Promise.all(
        [...unresolved].map((mid) =>
          api.get<Media>(`/api/media/${mid}`).catch(() => null),
        ),
      );
      if (cancelled) return;
      setMediaById((prev) => {
        const next = new Map(prev);
        results.forEach((m) => {
          if (m) next.set(m.id, m);
        });
        return next;
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [blocks, mediaById]);

  const activeBlock = useMemo(
    () => blocks.find((b) => b.__key === activeKey) ?? null,
    [blocks, activeKey],
  );

  const formState = useMemo(
    () => ({ title, short, tag, slugVal, blocks, hero }),
    [title, short, tag, slugVal, blocks, hero],
  );
  const dirty = !loading && JSON.stringify(formState) !== savedSnapshot;

  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const buildPayload = useCallback(() => {
    const payload: Record<string, unknown> = {
      title,
      tag,
      short,
      slug: slugVal || undefined,
      blocks: stripKeys(blocks),
      heroMediaId: hero?.id ?? null,
      status: "published",
    };
    if (!editing) {
      payload.publishAt = new Date().toISOString();
    }
    return payload;
  }, [editing, title, tag, short, slugVal, blocks, hero]);

  const autosave = useAutosave({
    value: formState,
    delay: 800,
    enabled: editing && !loading,
    save: async (value) => {
      const payload = buildPayload();
      delete payload.status;
      delete payload.publishAt;
      await api.patch(`/api/news/${id}`, payload);
      setSavedSnapshot(JSON.stringify(value));
    },
  });

  const setBlockActive = useCallback((key: string) => setActiveKey(key), []);

  const onMove = useCallback((key: string, dir: -1 | 1) => {
    setBlocks((bs) => moveBlock(bs, key, dir));
  }, []);

  const onRemove = useCallback(
    (key: string) => {
      setBlocks((bs) => {
        const next = removeBlock(bs, key);
        if (activeKey === key) setActiveKey(next[0]?.__key ?? null);
        return next;
      });
    },
    [activeKey],
  );

  const onUpdate = useCallback(
    (key: string, patch: Partial<NewsBlock>) => {
      setBlocks((bs) => updateBlock(bs, key, patch));
    },
    [],
  );

  const onInsert = useCallback(
    (afterKey: string | null, kind: NewsBlock["kind"]) => {
      setBlocks((bs) => {
        const { next, insertedKey } = insertAfter(bs, afterKey, kind);
        setActiveKey(insertedKey);
        return next;
      });
      setInsertAfterKey(null);
    },
    [],
  );

  const onPickMedia = useCallback((key: string, media: Media | null) => {
    setBlocks((bs) =>
      updateBlock(bs, key, { mediaId: media?.id ?? null, srcHint: undefined }),
    );
    if (media) {
      setMediaById((prev) => {
        const next = new Map(prev);
        next.set(media.id, media);
        return next;
      });
    }
  }, []);

  const editorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (!target || !editorRef.current?.contains(target)) return;

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === "Enter") {
        if (!activeKey) return;
        e.preventDefault();
        onInsert(activeKey, "paragraph");
        return;
      }

      if ((e.key === "Backspace" || e.key === "Delete") && activeKey) {
        if (
          !(
            target instanceof HTMLTextAreaElement ||
            target instanceof HTMLInputElement
          )
        )
          return;
        if (target.value !== "") return;
        const cur = blocks.find((b) => b.__key === activeKey);
        if (!cur || !blockIsEmpty(cur)) return;
        if (blocks.length <= 1) return;
        e.preventDefault();
        onRemove(activeKey);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeKey, blocks, onInsert, onRemove]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(t);
  }, []);

  const [saving, setSaving] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  async function saveNews() {
    if (!title.trim()) {
      setGlobalError("Titel darf nicht leer sein.");
      return;
    }
    setSaving(true);
    setGlobalError(null);
    try {
      const payload = buildPayload();
      const saved = editing
        ? await api.patch<News>(`/api/news/${id}`, payload)
        : await api.post<News>(`/api/news`, payload);
      if (!editing) {
        notify("Meldung gespeichert");
        void nav(`/admin/news/${saved.id}`, { replace: true });
        return;
      }
      setSlugVal(saved.slug);
      setSavedSnapshot(JSON.stringify({ ...formState, slugVal: saved.slug }));
      await autosave.flush();
      notify("Meldung gespeichert");
    } catch (e) {
      if (e instanceof ApiError) setGlobalError(e.message);
      else setGlobalError("Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  function onBack() {
    if (dirty) {
      setLeaveOpen(true);
      return;
    }
    void nav("/admin/news");
  }

  if (loading) {
    return (
      <div
        className="px-4 py-20 text-center md:px-10"
        style={{ color: "var(--ink-3)" }}
      >
        Lade…
      </div>
    );
  }

  let autosaveStatus = formatSavedAgo(autosave.savedAt, now);
  if (autosave.status === "saving") autosaveStatus = "speichert…";
  else if (autosave.status === "error") {
    autosaveStatus = "Autosave fehlgeschlagen";
  }

  return (
    <div ref={editorRef} className="page-enter">
      <h1 className="sr-only">
        {editing ? "Meldung bearbeiten" : "Neue Meldung"}
      </h1>
      <div
        className="flex flex-wrap items-center gap-3 px-4 pt-5 text-[12.5px] md:px-10 md:pt-7"
        style={{ color: "var(--ink-3)" }}
      >
        <button
          type="button"
          onClick={onBack}
          className="cs-focus flex items-center gap-1.5 rounded-sm hover:text-[color:var(--ink)]"
        >
          <Icons.Chevron size={12} stroke="currentColor" className="rotate-180" />
          Meldungen
        </button>
        <span>/</span>
        <span style={{ color: "var(--ink)" }}>Block-Editor</span>
      </div>

      <div className="px-4 pt-4 pb-10 md:px-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="font-mono text-[11.5px]"
              data-testid="editor-status-line"
              style={{ color: "var(--ink-3)" }}
            >
              {blocks.length} {blocks.length === 1 ? "Block" : "Blöcke"} ·{" "}
              {wordCount(blocks)} Wörter
              {editing ? ` · ${autosaveStatus}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              kind="ghost"
              size="sm"
              leading={<Icons.Eye size={13} />}
              onClick={() => window.open(`/news/${slugVal}`, "_blank", "noopener")}
              disabled={!editing}
              data-testid="editor-preview"
            >
              Vorschau
            </Button>
            <Button
              kind="primary"
              size="sm"
              disabled={saving}
              onClick={saveNews}
              data-testid="editor-save"
            >
              {saving ? "Speichere…" : "Speichern"}
            </Button>
          </div>
        </div>

        {globalError && (
          <div
            role="alert"
            className="mb-4 rounded-md px-3 py-2 text-[12px]"
            style={{
              border: "1px solid oklch(0.5 0.15 25 / 0.5)",
              background: "oklch(0.25 0.15 25 / 0.25)",
              color: "oklch(0.85 0.12 25)",
            }}
          >
            {globalError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <Card padded={false}>
              <div className="p-5 pb-5 md:p-8 md:pb-6">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Titel…"
                  aria-label="Titel"
                  required
                  className="font-display w-full bg-transparent text-[28px] leading-[1.1] outline-none md:text-[38px]"
                  style={{ letterSpacing: "-0.02em" }}
                  data-testid="editor-title"
                />
                <input
                  value={short}
                  onChange={(e) => setShort(e.target.value)}
                  placeholder="Teaser…"
                  aria-label="Teaser"
                  className="mt-3 w-full bg-transparent text-[15px] outline-none"
                  style={{ color: "var(--ink-2)" }}
                  data-testid="editor-teaser"
                />
              </div>
              <div className="space-y-0 px-5 pb-6 md:px-8 md:pb-8">
                {blocks.map((b) => (
                  <div key={b.__key}>
                    <BlockRow
                      block={b}
                      active={b.__key === activeKey}
                      onActivate={() => setBlockActive(b.__key)}
                      onMove={(dir) => onMove(b.__key, dir)}
                      onRemove={() => onRemove(b.__key)}
                    >
                      <BlockBody
                        block={b}
                        onUpdate={(patch) => onUpdate(b.__key, patch)}
                        mediaForId={
                          b.kind === "image" && b.mediaId != null
                            ? (mediaById.get(b.mediaId) ?? null)
                            : null
                        }
                        onPickMedia={(m) => onPickMedia(b.__key, m)}
                      />
                    </BlockRow>
                    <BlockInsert
                      visible={insertAfterKey === b.__key}
                      onToggle={() =>
                        setInsertAfterKey((s) =>
                          s === b.__key ? null : b.__key,
                        )
                      }
                      onInsert={(kind) => onInsert(b.__key, kind)}
                    />
                  </div>
                ))}
                <div
                  className="mt-5 border-t pt-4"
                  style={{ borderColor: "var(--rule)" }}
                >
                  <div
                    className="caps mb-2 text-[10.5px]"
                    style={{ color: "var(--ink-3)" }}
                  >
                    Block hinzufügen
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BLOCK_INSERT_OPTIONS.map((o) => {
                      const IconCmp = Icons[o.icon] as React.FC<{
                        size?: number;
                        stroke?: string;
                      }>;
                      return (
                        <button
                          key={o.kind}
                          type="button"
                          onClick={() =>
                            onInsert(blocks.at(-1)?.__key ?? null, o.kind)
                          }
                          className="cs-focus inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px]"
                          style={{
                            background: "var(--paper-3)",
                            color: "var(--ink-2)",
                            border: "1px solid var(--rule-2)",
                          }}
                          data-testid={`block-add-${o.kind}`}
                        >
                          <IconCmp size={12} stroke="var(--ink-2)" />
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-5 lg:col-span-4">
            <Card padded={false}>
              <div
                className="rule-b caps px-5 py-3 text-[10.5px]"
                style={{ color: "var(--ink-3)" }}
              >
                Titelbild
              </div>
              <div className="p-5">
                <MediaUploader
                  kind="news"
                  value={hero}
                  onChange={setHero}
                  label=""
                  helper="Wird in der News-Übersicht, auf Karten und oben im Artikel angezeigt."
                />
              </div>
            </Card>

            <Card padded={false}>
              <div
                className="rule-b caps px-5 py-3 text-[10.5px]"
                style={{ color: "var(--ink-3)" }}
              >
                Block-Inspektor
              </div>
              <div className="p-5">
                <BlockInspector
                  block={activeBlock}
                  onUpdate={(patch) => activeKey && onUpdate(activeKey, patch)}
                />
              </div>
            </Card>

            <Card padded={false}>
              <div
                className="rule-b caps px-5 py-3 text-[10.5px]"
                style={{ color: "var(--ink-3)" }}
              >
                Metadaten
              </div>
              <MetadataPanel
                tag={tag}
                onTagChange={setTag}
                slug={slugVal}
                onSlugChange={(v) => {
                  setSlugVal(v);
                  setSlugEdited(true);
                }}
              />
            </Card>
          </div>
        </div>
      </div>
      {leaveOpen && (
        <ConfirmDialog
          title="Ungespeicherte Änderungen"
          description="Deine Änderungen an dieser Meldung wurden noch nicht gespeichert. Beim Verlassen gehen sie verloren."
          confirmLabel="Verwerfen"
          busyLabel="Verwerfen…"
          onConfirm={() => nav("/admin/news")}
          onClose={() => setLeaveOpen(false)}
        />
      )}
    </div>
  );
}
