import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api, ApiError } from "../api";
import type { Media, Vorstand } from "../types";
import MediaUploader from "../components/MediaUploader";
import { Button, Card, Modal, PageHeader, useToast } from "../ui";
import * as Icons from "../ui/Icons";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "··";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + (parts.at(-1)?.[0] ?? "")).toUpperCase();
}

function SortableCard(
  props: Readonly<{
    member: Vorstand;
    onEdit: () => void;
  }>,
) {
  const { member, onEdit } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: member.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  const portrait =
    member.portrait?.variants["320w"] ||
    member.portrait?.variants["160w"] ||
    member.portrait?.variants["640w"];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="cs-card flex flex-col overflow-hidden group"
    >
      <div
        className="relative"
        style={{
          aspectRatio: "4 / 3",
          background: "var(--paper-3)",
        }}
      >
        {portrait ? (
          <img
            src={portrait}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full font-display text-[22px]"
              style={{
                background: "var(--paper-2)",
                border: "1px solid var(--rule-2)",
                color: "var(--ink-2)",
              }}
            >
              {initials(member.name)}
            </div>
          </div>
        )}
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Ziehen zum Umsortieren"
          className="cs-focus absolute top-2 left-2 inline-flex h-8 w-8 items-center justify-center rounded-md cursor-grab active:cursor-grabbing"
          style={{
            background: "color-mix(in oklab, var(--paper) 70%, transparent)",
            backdropFilter: "blur(4px)",
            color: "var(--ink-2)",
          }}
        >
          <Icons.Drag size={14} />
        </button>
      </div>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="caps text-[11px]" style={{ color: "var(--ink-3)" }}>
          {member.role}
        </div>
        <div
          className="font-display text-[18px] leading-tight"
          style={{ color: "var(--ink)", textWrap: "balance" }}
        >
          {member.name}
        </div>
        <div className="flex-1" />
        <div
          className="truncate text-[12px]"
          style={{ color: member.email ? "var(--ink-2)" : "var(--ink-3)" }}
        >
          {member.email || "Keine E-Mail"}
        </div>
        <div
          className="text-[12px]"
          style={{ color: member.phone ? "var(--ink-2)" : "var(--ink-3)" }}
        >
          {member.phone || "Keine Telefonnummer"}
        </div>
        <div className="mt-2 flex">
          <Button kind="ghost" size="sm" onClick={onEdit}>
            Bearbeiten
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddCard({ onClick }: Readonly<{ onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-2 rounded-xl cs-focus transition hover:bg-[var(--paper-3)]"
      style={{
        border: "1px dashed var(--rule-2)",
        color: "var(--ink-3)",
        minHeight: 220,
      }}
    >
      <Icons.Plus size={22} />
      <div
        className="font-display text-[16px]"
        style={{ color: "var(--ink-2)" }}
      >
        Mitglied hinzufügen
      </div>
    </button>
  );
}

export default function VorstandPage() {
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [all, setAll] = useState<Vorstand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState<
    null | { mode: "new" } | { mode: "edit"; member: Vorstand }
  >(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<Vorstand[]>("/api/vorstand");
      setAll(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, [reloadKey]);

  const editId = searchParams.get("edit");

  useEffect(() => {
    if (!editId || loading) return;
    const member = all.find((m) => m.id === Number(editId));
    if (!member) return;
    setDialog({ mode: "edit", member });
    const next = new URLSearchParams(searchParams);
    next.delete("edit");
    setSearchParams(next, { replace: true });
  }, [editId, loading, all, searchParams, setSearchParams]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = all.findIndex((m) => m.id === active.id);
    const newIdx = all.findIndex((m) => m.id === over.id);
    const next = arrayMove(all, oldIdx, newIdx);
    setAll(next);
    try {
      await api.post("/api/vorstand/reorder", {
        orderedIds: next.map((m) => m.id),
      });
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Reihenfolge konnte nicht gespeichert werden.",
        "error",
      );
      await load();
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Organisation"
        title="Vorstand"
        subtitle="Positionen, Reihenfolge und Kontaktdaten des Vereinsvorstands."
        right={
          <Button
            kind="primary"
            size="md"
            leading={<Icons.Plus size={14} />}
            onClick={() => setDialog({ mode: "new" })}
          >
            Neues Mitglied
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
            <span>Vorstand konnte nicht geladen werden: {error}</span>
            <Button
              kind="ghost"
              size="sm"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Erneut versuchen
            </Button>
          </div>
        )}
        <Card padded={false}>
          <div className="p-5">
            {loading ? (
              <div
                role="status"
                className="py-12 text-center"
                style={{ color: "var(--ink-3)" }}
              >
                Lade…
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={all.map((m) => m.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {all.map((m) => (
                      <SortableCard
                        key={m.id}
                        member={m}
                        onEdit={() => setDialog({ mode: "edit", member: m })}
                      />
                    ))}
                    <AddCard onClick={() => setDialog({ mode: "new" })} />
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </Card>
      </div>

      {dialog && (
        <VorstandDialog
          initial={dialog.mode === "edit" ? dialog.member : null}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            notify("Mitglied gespeichert");
            void load();
          }}
        />
      )}
    </div>
  );
}

function VorstandDialog(
  props: Readonly<{
    initial: Vorstand | null;
    onClose: () => void;
    onSaved: () => void;
  }>,
) {
  const { initial, onClose, onSaved } = props;
  const [name, setName] = useState(initial?.name ?? "");
  const [role, setRole] = useState(initial?.role ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [portrait, setPortrait] = useState<Media | null>(
    initial?.portrait ?? null,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  async function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = {
      name,
      role,
      email: email || null,
      phone: phone || null,
      portraitMediaId: portrait?.id ?? null,
      notes: notes || null,
    };
    try {
      if (initial) await api.patch(`/api/vorstand/${initial.id}`, payload);
      else await api.post("/api/vorstand", payload);
      onSaved();
    } catch (error_) {
      if (error_ instanceof ApiError) setError(error_.message);
      else setError("Speichern fehlgeschlagen.");
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? "Mitglied bearbeiten" : "Neues Mitglied"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit}>
        <div className="space-y-3">
          <MediaUploader
            kind="vorstand"
            value={portrait}
            onChange={setPortrait}
            label="Portrait"
            helper="PNG, JPEG oder WebP. Wird automatisch zum Quadrat skaliert."
          />
          <label className="block">
            <span
              className="mb-1 block text-[11px] caps"
              style={{ color: "var(--ink-3)" }}
            >
              Name
            </span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="cs-input"
            />
          </label>
          <label className="block">
            <span
              className="mb-1 block text-[11px] caps"
              style={{ color: "var(--ink-3)" }}
            >
              Rolle / Titel
            </span>
            <input
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="cs-input"
            />
          </label>
          <label className="block">
            <span
              className="mb-1 block text-[11px] caps"
              style={{ color: "var(--ink-3)" }}
            >
              E-Mail
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="cs-input"
            />
          </label>
          <label className="block">
            <span
              className="mb-1 block text-[11px] caps"
              style={{ color: "var(--ink-3)" }}
            >
              Telefon
            </span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="cs-input"
            />
          </label>
          <label className="block">
            <span
              className="mb-1 block text-[11px] caps"
              style={{ color: "var(--ink-3)" }}
            >
              Interne Notizen
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="cs-input"
            />
          </label>
        </div>
        {error && (
          <div
            role="alert"
            className="mt-3 rounded-md px-3 py-2 text-[12px]"
            style={{
              border: "1px solid oklch(0.5 0.15 25 / 0.5)",
              background: "oklch(0.25 0.15 25 / 0.25)",
              color: "oklch(0.85 0.12 25)",
            }}
          >
            {error}
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button kind="ghost" size="md" onClick={onClose}>
            Abbrechen
          </Button>
          <Button kind="primary" size="md" type="submit" disabled={saving}>
            {saving ? "Speichere…" : "Speichern"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
