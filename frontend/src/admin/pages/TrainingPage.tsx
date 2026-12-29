import { useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "../api";
import type {
  TrainingBanner,
  TrainingDay,
  TrainingSlot,
  TrainingVisibility,
} from "../types";
import {
  Button,
  Card,
  ConfirmDialog,
  Modal,
  PageHeader,
  Pill,
  useToast,
} from "../ui";
import type { PillTone } from "../ui/Pill";
import * as Icons from "../ui/Icons";

const DAYS_IN_ORDER: TrainingDay[] = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];

const VISIBILITIES: TrainingVisibility[] = [
  "offen für Gäste",
  "Anmeldung erforderlich",
  "nur Mitglieder",
];

const VISIBILITY_TONES: Record<TrainingVisibility, PillTone> = {
  "offen für Gäste": "primary",
  "Anmeldung erforderlich": "neutral",
  "nur Mitglieder": "mute",
};

function SlotRow(
  props: Readonly<{
    slot: TrainingSlot;
    onEdit: () => void;
    onHardDelete: () => void;
  }>,
) {
  const { slot, onEdit, onHardDelete } = props;
  return (
    <div
      className="flex flex-wrap items-center gap-3 rounded-md p-3"
      style={{
        background: "var(--paper)",
        border: "1px solid var(--rule)",
      }}
    >
      <div
        className="shrink-0 font-mono text-[12px] tabular-nums"
        style={{ color: "var(--ink-2)", minWidth: 92 }}
      >
        {slot.timeFrom}–{slot.timeTo}
      </div>
      <div className="min-w-0 flex-1">
        <div
          className="font-display truncate text-[15px]"
          style={{ color: "var(--ink)" }}
          title={slot.group}
        >
          {slot.group}
        </div>
        <div
          className="truncate text-[11.5px]"
          style={{ color: "var(--ink-3)" }}
        >
          {slot.trainer} · {slot.phone}
        </div>
      </div>
      <Pill tone={VISIBILITY_TONES[slot.visibility]}>{slot.visibility}</Pill>
      <div className="flex flex-wrap gap-1">
        <Button kind="ghost" size="sm" onClick={onEdit}>
          Bearbeiten
        </Button>
        <Button kind="danger" size="sm" onClick={onHardDelete}>
          Löschen
        </Button>
      </div>
    </div>
  );
}

function BannerEditor(
  props: Readonly<{
    banner: TrainingBanner;
    onSaved: (banner: TrainingBanner) => void;
  }>,
) {
  const { banner, onSaved } = props;
  const { notify } = useToast();
  const [message, setMessage] = useState(banner.message ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessage(banner.message ?? "");
  }, [banner.message]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [message]);

  const dirty = (banner.message ?? "") !== message;

  async function save(nextMessage: string | null) {
    setSaving(true);
    setError(null);
    try {
      const next = await api.patch<TrainingBanner>("/api/training/banner", {
        message: nextMessage,
      });
      onSaved(next);
      notify("Saisonbanner gespeichert");
    } catch (e) {
      if (e instanceof ApiError) setError(e.message);
      else setError("Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <div
            className="caps mb-1 text-[10.5px]"
            style={{ color: "var(--ink-3)" }}
          >
            Saisonbanner
          </div>
          <div className="text-[13px]" style={{ color: "var(--ink-2)" }}>
            Wird oben über dem Trainingsplan angezeigt. Leer lassen, um den
            Banner auszublenden.
          </div>
        </div>
        {banner.message ? (
          <Pill tone="primary">sichtbar</Pill>
        ) : (
          <Pill tone="mute">aus</Pill>
        )}
      </div>
      <textarea
        ref={textareaRef}
        value={message}
        aria-label="Saisonbanner-Text"
        onChange={(e) => setMessage(e.target.value)}
        rows={2}
        maxLength={280}
        placeholder="z. B. Sommerpause bis 9. August"
        className="cs-input"
      />
      {error && (
        <div
          role="alert"
          className="mt-2 rounded-md px-3 py-2 text-[12px]"
          style={{
            border: "1px solid oklch(0.5 0.15 25 / 0.5)",
            background: "oklch(0.25 0.15 25 / 0.25)",
            color: "oklch(0.85 0.12 25)",
          }}
        >
          {error}
        </div>
      )}
      <div className="mt-3 flex items-center justify-end gap-2">
        {banner.message && (
          <Button
            kind="ghost"
            size="sm"
            onClick={() => save(null)}
            disabled={saving}
          >
            Banner ausblenden
          </Button>
        )}
        <Button
          kind="primary"
          size="sm"
          onClick={() => save(message)}
          disabled={saving || !dirty}
        >
          {saving ? "Speichere…" : "Speichern"}
        </Button>
      </div>
    </Card>
  );
}

export default function TrainingPage() {
  const { notify } = useToast();
  const [all, setAll] = useState<TrainingSlot[]>([]);
  const [banner, setBanner] = useState<TrainingBanner>({
    message: null,
    updatedAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState<
    null | { mode: "new" } | { mode: "edit"; slot: TrainingSlot }
  >(null);
  const [pendingDelete, setPendingDelete] = useState<TrainingSlot | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [slots, b] = await Promise.all([
        api.get<TrainingSlot[]>("/api/training"),
        api.get<TrainingBanner>("/api/training/banner"),
      ]);
      setAll(slots);
      setBanner(b);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [reloadKey]);

  const byDay: Record<TrainingDay, TrainingSlot[]> = useMemo(() => {
    const grouped = Object.fromEntries(
      DAYS_IN_ORDER.map((d) => [d, [] as TrainingSlot[]]),
    ) as Record<TrainingDay, TrainingSlot[]>;
    for (const s of all) grouped[s.day].push(s);
    for (const d of DAYS_IN_ORDER) {
      grouped[d].sort((a, b) => a.timeFrom.localeCompare(b.timeFrom));
    }
    return grouped;
  }, [all]);

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await api.delete(`/api/training/${pendingDelete.id}`);
      setAll((prev) => prev.filter((s) => s.id !== pendingDelete.id));
      setPendingDelete(null);
      notify("Trainingseintrag gelöscht");
    } catch (e) {
      setPendingDelete(null);
      notify(
        e instanceof Error ? e.message : "Löschen fehlgeschlagen.",
        "error",
      );
    }
  }

  const populatedDays = DAYS_IN_ORDER.filter((day) => byDay[day].length > 0);

  return (
    <div>
      <PageHeader title="Training"
        subtitle="Wöchentliche Trainingszeiten, Trainerinnen und Trainer, sowie der Saisonbanner für die öffentliche Seite."
        right={
          <Button
            kind="primary"
            size="md"
            leading={<Icons.Plus size={14} />}
            onClick={() => setDialog({ mode: "new" })}
          >
            Neuer Trainingseintrag
          </Button>
        }
      />

      <div className="space-y-6 px-4 pb-10 md:px-10">
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-[13px]"
            style={{
              background: "oklch(0.5 0.18 25 / 0.12)",
              color: "var(--accent)",
              border: "1px solid oklch(0.5 0.18 25 / 0.4)",
            }}
          >
            <span>Trainingsplan konnte nicht geladen werden: {error}</span>
            <Button
              kind="ghost"
              size="sm"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Erneut versuchen
            </Button>
          </div>
        )}
        <BannerEditor
          banner={banner}
          onSaved={(b) => setBanner(b)}
        />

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
            ) : populatedDays.length === 0 ? (
              <div
                className="py-10 text-center text-[13px]"
                style={{ color: "var(--ink-3)" }}
              >
                Noch keine Trainingszeiten eingetragen.
              </div>
            ) : (
              <div className="space-y-5">
                {populatedDays.map((day) => {
                  const slots = byDay[day];
                  return (
                    <section key={day}>
                      <div
                        className="caps mb-2 px-1 text-[10.5px]"
                        style={{ color: "var(--ink-3)" }}
                      >
                        {day}
                      </div>
                      <div className="flex flex-col gap-2">
                        {slots.map((s) => (
                          <SlotRow
                            key={s.id}
                            slot={s}
                            onEdit={() => setDialog({ mode: "edit", slot: s })}
                            onHardDelete={() => setPendingDelete(s)}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>

      {dialog && (
        <SlotDialog
          initial={dialog.mode === "edit" ? dialog.slot : null}
          onClose={() => setDialog(null)}
          onSaved={(saved) => {
            setDialog(null);
            setAll((prev) => {
              const idx = prev.findIndex((s) => s.id === saved.id);
              if (idx === -1) return [...prev, saved];
              const next = prev.slice();
              next[idx] = saved;
              return next;
            });
            notify("Trainingseintrag gespeichert");
          }}
        />
      )}
      {pendingDelete && (
        <ConfirmDialog
          title="Trainingseintrag löschen"
          description={`„${pendingDelete.group}“ wird dauerhaft gelöscht.`}
          confirmLabel="Löschen"
          onConfirm={confirmDelete}
          onClose={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}

function SlotDialog(
  props: Readonly<{
    initial: TrainingSlot | null;
    onClose: () => void;
    onSaved: (slot: TrainingSlot) => void;
  }>,
) {
  const { initial, onClose, onSaved } = props;
  const [group, setGroup] = useState(initial?.group ?? "");
  const [day, setDay] = useState<TrainingDay>(initial?.day ?? "Montag");
  const [timeFrom, setTimeFrom] = useState(initial?.timeFrom ?? "17:00");
  const [timeTo, setTimeTo] = useState(initial?.timeTo ?? "18:30");
  const [trainer, setTrainer] = useState(initial?.trainer ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [visibility, setVisibility] = useState<TrainingVisibility>(
    initial?.visibility ?? "offen für Gäste",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  async function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (timeFrom >= timeTo) {
      setError("Endzeit muss nach Startzeit liegen.");
      return;
    }
    setSaving(true);
    const payload = {
      group,
      day,
      timeFrom,
      timeTo,
      trainer,
      phone,
      visibility,
    };
    try {
      const saved = initial
        ? await api.patch<TrainingSlot>(`/api/training/${initial.id}`, payload)
        : await api.post<TrainingSlot>("/api/training", payload);
      onSaved(saved);
    } catch (error_) {
      if (error_ instanceof ApiError) setError(error_.message);
      else setError("Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? "Trainingseintrag bearbeiten" : "Neuer Trainingseintrag"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit}>
        <div className="space-y-3">
          <label className="block">
            <span
              className="caps mb-1 block text-[11px]"
              style={{ color: "var(--ink-3)" }}
            >
              Gruppe
            </span>
            <input
              required
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="z. B. Bambini (U7)"
              className="cs-input"
            />
          </label>
          <fieldset
            className="rounded-md p-3"
            style={{ border: "1px solid var(--rule-2)" }}
          >
            <legend
              className="caps px-2 text-[10.5px]"
              style={{ color: "var(--ink-3)" }}
            >
              Wochentag
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {DAYS_IN_ORDER.map((d) => {
                const active = day === d;
                return (
                  <label
                    key={d}
                    className="cs-focus inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-[12.5px]"
                    style={{
                      border: `1px solid ${active ? "var(--primary)" : "var(--rule-2)"}`,
                      background: active
                        ? "color-mix(in oklab, var(--primary) 18%, transparent)"
                        : "transparent",
                      color: active ? "var(--ink)" : "var(--ink-2)",
                    }}
                  >
                    <input
                      type="radio"
                      name="day"
                      value={d}
                      checked={active}
                      onChange={() => setDay(d)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{
                        background: active ? "var(--primary)" : "transparent",
                        border: active ? "none" : "1px solid var(--ink-3)",
                      }}
                    />
                    {d}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span
                className="caps mb-1 block text-[11px]"
                style={{ color: "var(--ink-3)" }}
              >
                Beginn
              </span>
              <input
                required
                type="time"
                value={timeFrom}
                onChange={(e) => setTimeFrom(e.target.value)}
                className="cs-input"
              />
            </label>
            <label className="block">
              <span
                className="caps mb-1 block text-[11px]"
                style={{ color: "var(--ink-3)" }}
              >
                Ende
              </span>
              <input
                required
                type="time"
                value={timeTo}
                onChange={(e) => setTimeTo(e.target.value)}
                className="cs-input"
              />
            </label>
          </div>
          <label className="block">
            <span
              className="caps mb-1 block text-[11px]"
              style={{ color: "var(--ink-3)" }}
            >
              Trainer*in
            </span>
            <input
              required
              value={trainer}
              onChange={(e) => setTrainer(e.target.value)}
              className="cs-input"
            />
          </label>
          <label className="block">
            <span
              className="caps mb-1 block text-[11px]"
              style={{ color: "var(--ink-3)" }}
            >
              Telefon
            </span>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0151 0000 0000"
              className="cs-input"
            />
          </label>
          <fieldset
            className="rounded-md p-3"
            style={{ border: "1px solid var(--rule-2)" }}
          >
            <legend
              className="caps px-2 text-[10.5px]"
              style={{ color: "var(--ink-3)" }}
            >
              Sichtbarkeit
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {VISIBILITIES.map((v) => {
                const active = visibility === v;
                return (
                  <label
                    key={v}
                    className="cs-focus inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-[12.5px]"
                    style={{
                      border: `1px solid ${active ? "var(--primary)" : "var(--rule-2)"}`,
                      background: active
                        ? "color-mix(in oklab, var(--primary) 18%, transparent)"
                        : "transparent",
                      color: active ? "var(--ink)" : "var(--ink-2)",
                    }}
                  >
                    <input
                      type="radio"
                      name="visibility"
                      checked={active}
                      onChange={() => setVisibility(v)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{
                        background: active ? "var(--primary)" : "transparent",
                        border: active ? "none" : "1px solid var(--ink-3)",
                      }}
                    />
                    {v}
                  </label>
                );
              })}
            </div>
          </fieldset>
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
