import { useEffect, useState } from "react";
import Frontpageheader from "./Frontpageheader";
import {
  slotsForDay,
  telHref,
  trainingDaysInOrder,
  type SeasonalBanner,
  type TrainingSlot,
  type TrainingVisibility,
} from "../data/training";

interface ChipSpec {
  bg: string;
  fg: string;
  border: string;
  dot: string;
}

const VISIBILITY_TONE: Record<TrainingVisibility, ChipSpec> = {
  "offen für Gäste": {
    bg: "oklch(0.6 0.18 150 / 0.15)",
    fg: "oklch(0.85 0.15 150)",
    border: "oklch(0.6 0.18 150 / 0.4)",
    dot: "oklch(0.7 0.18 150)",
  },
  "Anmeldung erforderlich": {
    bg: "oklch(0.78 0.16 85 / 0.15)",
    fg: "oklch(0.86 0.14 85)",
    border: "oklch(0.6 0.16 85 / 0.4)",
    dot: "var(--warn)",
  },
  "nur Mitglieder": {
    bg: "var(--paper-3)",
    fg: "var(--ink-2)",
    border: "var(--rule-2)",
    dot: "var(--ink-3)",
  },
};

interface PublicResponse {
  slots: TrainingSlot[];
  banner: SeasonalBanner;
}

function VisibilityChip({ value }: { value: TrainingVisibility }) {
  const t = VISIBILITY_TONE[value];
  return (
    <span
      className="chip mt-1 w-fit max-w-full"
      style={{
        background: t.bg,
        color: t.fg,
        border: `1px solid ${t.border}`,
        whiteSpace: "normal",
        lineHeight: 1.3,
      }}
    >
      <span className="chip-dot" style={{ background: t.dot }} />
      {value}
    </span>
  );
}

function SlotCard({ slot }: { slot: TrainingSlot }) {
  return (
    <div
      className="trainingslot cs-tile relative flex flex-col gap-2 p-4"
      data-visibility={slot.visibility}
    >
      <div className="flex items-center gap-2">
        <span
          className="font-mono text-[12px]"
          style={{ color: "var(--ink-2)" }}
        >
          {slot.timeFrom}–{slot.timeTo}
        </span>
      </div>
      <h4
        className="font-display text-[15px] leading-tight"
        style={{ letterSpacing: "-0.01em", color: "var(--ink)" }}
      >
        {slot.group}
      </h4>
      <div
        className="flex flex-col gap-0.5 text-[12px]"
        style={{ color: "var(--ink-3)" }}
      >
        <span>Trainer: {slot.trainer}</span>
        <a
          href={telHref(slot.phone)}
          className="cs-focus underline-offset-2 hover:underline"
          style={{ color: "var(--ink-2)" }}
        >
          {slot.phone}
        </a>
      </div>
      <VisibilityChip value={slot.visibility} />
    </div>
  );
}

interface Props {
  hideHeading?: boolean;
  onLoaded?: (loaded: boolean) => void;
}

export default function TrainingSection({
  hideHeading = false,
  onLoaded,
}: Props) {
  const [slots, setSlots] = useState<TrainingSlot[]>([]);
  const [banner, setBanner] = useState<SeasonalBanner>({ message: null });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/training/public")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data: PublicResponse) => {
        if (cancelled) return;
        setSlots(data.slots ?? []);
        setBanner(data.banner ?? { message: null });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoaded(true);
          onLoaded?.(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [onLoaded]);

  return (
    <section className="trainingsection flex w-full flex-col">
      {!hideHeading && <Frontpageheader text="Training" />}

      {banner.message && (
        <div
          className="trainingbanner mx-4 mb-6 flex items-start gap-2 rounded-md p-3 text-[13px] md:mx-20"
          role="status"
          style={{
            background: "oklch(0.5 0.16 85 / 0.12)",
            border: "1px solid oklch(0.6 0.16 85 / 0.35)",
            color: "oklch(0.88 0.13 85)",
          }}
        >
          <span
            className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: "var(--warn)" }}
          />
          <span>{banner.message}</span>
        </div>
      )}

      {!loaded && (
        <p className="px-4 text-sm md:px-20" style={{ color: "var(--ink-3)" }}>
          Trainingszeiten werden geladen …
        </p>
      )}

      {loaded && slots.length === 0 && (
        <p className="px-4 text-sm md:px-20" style={{ color: "var(--ink-3)" }}>
          Trainingszeiten werden gerade aktualisiert.
        </p>
      )}

      {loaded && slots.length > 0 && (
        <div className="grid w-full grid-cols-1 gap-5 px-4 md:grid-cols-7 md:gap-3 md:px-20">
          {trainingDaysInOrder.map((day) => {
            const daySlots = slotsForDay(slots, day);
            return (
              <div
                key={day}
                className={`trainingday flex-col gap-2 ${daySlots.length === 0 ? "hidden md:flex" : "flex"}`}
                data-day={day}
              >
                <h3
                  className="caps py-1 text-[11px] md:py-2 md:text-center"
                  style={{ color: "var(--ink-3)" }}
                >
                  {day}
                </h3>
                {daySlots.length === 0 ? (
                  <div
                    className="rounded-md border border-dashed py-3 text-center text-[11.5px]"
                    style={{
                      borderColor: "var(--rule)",
                      color: "var(--ink-3)",
                    }}
                  >
                    Keine Zeiten
                  </div>
                ) : (
                  daySlots.map((slot) => <SlotCard key={slot.id} slot={slot} />)
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
