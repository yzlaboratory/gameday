import {
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
} from "./icons";

interface Props {
  label: string;
  items: ReactNode[];
  itemClassName: string;
  gridClassName: string;
  autoAdvanceMs?: number;
}

interface Bounds {
  atStart: boolean;
  atEnd: boolean;
  first: number;
  last: number;
}

const IDLE_PAUSE_MS = 20000;

function railItemKey(item: ReactNode): string {
  if (isValidElement(item) && item.key !== null) return String(item.key);
  if (typeof item === "string" || typeof item === "number") return String(item);
  return "rail-item";
}

export default function CarouselRail({
  label,
  items,
  itemClassName,
  gridClassName,
  autoAdvanceMs,
}: Readonly<Props>) {
  const railRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const cooldownRef = useRef<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [inView, setInView] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const [bounds, setBounds] = useState<Bounds>({
    atStart: true,
    atEnd: false,
    first: 1,
    last: 1,
  });

  const canAutoAdvance = Boolean(autoAdvanceMs) && !reduceMotion;

  const measure = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const style = getComputedStyle(rail);
    const padLeft = Number.parseFloat(style.paddingLeft) || 0;
    const padRight = Number.parseFloat(style.paddingRight) || 0;
    const contentWidth = Math.max(1, rail.clientWidth - padLeft - padRight);
    const firstItem = rail.querySelector<HTMLElement>("[data-rail-item]");
    const itemWidth = firstItem
      ? firstItem.getBoundingClientRect().width
      : contentWidth;
    const gap = Number.parseFloat(style.columnGap) || 0;
    const step = Math.max(1, itemWidth + gap);
    const visible = Math.max(1, Math.round((contentWidth + gap) / step));
    const first = Math.min(
      items.length,
      Math.max(1, Math.round((rail.scrollLeft - padLeft) / step) + 1),
    );
    const last = Math.min(items.length, first + visible - 1);
    const atStart = rail.scrollLeft <= 4;
    const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    setBounds((previous) =>
      previous.atStart === atStart &&
      previous.atEnd === atEnd &&
      previous.first === first &&
      previous.last === last
        ? previous
        : { atStart, atEnd, first, last },
    );
  }, [items.length]);

  const startCooldown = useCallback(() => {
    setInteracting(true);
    if (cooldownRef.current !== null) window.clearTimeout(cooldownRef.current);
    cooldownRef.current = window.setTimeout(
      () => setInteracting(false),
      IDLE_PAUSE_MS,
    );
  }, []);

  useEffect(
    () => () => {
      if (cooldownRef.current !== null) window.clearTimeout(cooldownRef.current);
    },
    [],
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const update = () => setDocumentVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (expanded || !autoAdvanceMs) return;
    const target = viewportRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.25 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [expanded, autoAdvanceMs]);

  useEffect(() => {
    if (expanded) return;
    const rail = railRef.current;
    if (!rail) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [expanded, measure, items.length]);

  useEffect(() => {
    const rail = railRef.current;
    if (expanded || !rail) return;
    const handleFocus = () => setFocused(true);
    const handleBlur = (event: FocusEvent) => {
      if (!rail.contains(event.relatedTarget as Node | null)) {
        setFocused(false);
      }
    };
    const handleInteraction = () => startCooldown();
    rail.addEventListener("scroll", measure);
    rail.addEventListener("focusin", handleFocus);
    rail.addEventListener("focusout", handleBlur);
    rail.addEventListener("touchstart", handleInteraction, { passive: true });
    rail.addEventListener("pointerdown", handleInteraction);
    rail.addEventListener("wheel", handleInteraction, { passive: true });
    rail.addEventListener("keydown", handleInteraction);
    return () => {
      rail.removeEventListener("scroll", measure);
      rail.removeEventListener("focusin", handleFocus);
      rail.removeEventListener("focusout", handleBlur);
      rail.removeEventListener("touchstart", handleInteraction);
      rail.removeEventListener("pointerdown", handleInteraction);
      rail.removeEventListener("wheel", handleInteraction);
      rail.removeEventListener("keydown", handleInteraction);
    };
  }, [expanded, measure, startCooldown]);

  useEffect(() => {
    if (expanded || !autoAdvanceMs || reduceMotion) return;
    if (
      pausedByUser ||
      hovered ||
      focused ||
      interacting ||
      !inView ||
      !documentVisible
    ) {
      return;
    }
    const id = window.setInterval(() => {
      const rail = railRef.current;
      if (!rail) return;
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      if (atEnd) {
        rail.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const style = getComputedStyle(rail);
      const pageWidth =
        rail.clientWidth -
        (Number.parseFloat(style.paddingLeft) || 0) -
        (Number.parseFloat(style.paddingRight) || 0);
      rail.scrollBy({ left: pageWidth, behavior: "smooth" });
    }, autoAdvanceMs);
    return () => window.clearInterval(id);
  }, [
    expanded,
    autoAdvanceMs,
    reduceMotion,
    pausedByUser,
    hovered,
    focused,
    interacting,
    inView,
    documentVisible,
  ]);

  const scrollPage = (direction: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    const style = getComputedStyle(rail);
    const pageWidth =
      rail.clientWidth -
      (Number.parseFloat(style.paddingLeft) || 0) -
      (Number.parseFloat(style.paddingRight) || 0);
    rail.scrollBy({
      left: direction * pageWidth,
      behavior: reduceMotion ? "instant" : "smooth",
    });
    startCooldown();
  };

  if (expanded) {
    return (
      <div className="flex w-full flex-col gap-4">
        <div className={gridClassName}>{items}</div>
        <div className="flex justify-end px-4 md:px-20">
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="cs-focus inline-flex min-h-11 items-center px-2 text-[14px] font-medium"
            style={{ color: "var(--primary-2)" }}
          >
            Weniger anzeigen
          </button>
        </div>
      </div>
    );
  }

  const buttonStyle = {
    background: "var(--paper-2)",
    border: "1px solid var(--rule-2)",
    color: "var(--ink-2)",
  };

  return (
    <div className="flex w-full flex-col">
      <div
        ref={viewportRef}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setHovered(false);
        }}
      >
        <section
          ref={railRef}
          aria-label={label}
          className={`hidescrollbar flex w-full snap-x snap-mandatory scroll-pl-4 gap-3 overflow-x-auto px-4 pb-1 md:scroll-pl-20 md:gap-4 md:px-20 ${
            reduceMotion ? "" : "scroll-smooth"
          }`}
        >
          {items.map((item) => (
            <div
              key={railItemKey(item)}
              data-rail-item
              className={`shrink-0 snap-start ${itemClassName}`}
            >
              {item}
            </div>
          ))}
        </section>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 px-4 md:px-20">
        <span
          className="hidden text-[12px] md:inline"
          style={{ color: "var(--ink-3)" }}
        >
          {bounds.first}–{bounds.last} von {items.length}
        </span>
        <div className="flex w-full items-center justify-end gap-2 md:w-auto">
          {canAutoAdvance && (
            <button
              type="button"
              onClick={() => setPausedByUser((paused) => !paused)}
              aria-label={
                pausedByUser
                  ? "Automatisches Weiterscrollen fortsetzen"
                  : "Automatisches Weiterscrollen pausieren"
              }
              aria-pressed={pausedByUser}
              className="cs-focus inline-flex h-11 w-11 items-center justify-center rounded-full md:h-8 md:w-8"
              style={buttonStyle}
            >
              {pausedByUser ? (
                <PlayIcon className="h-3.5 w-3.5" />
              ) : (
                <PauseIcon className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollPage(-1)}
            disabled={bounds.atStart}
            aria-label="Vorherige Elemente"
            className="cs-focus inline-flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-35 md:h-8 md:w-8"
            style={buttonStyle}
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollPage(1)}
            disabled={bounds.atEnd}
            aria-label="Weitere Elemente"
            className="cs-focus inline-flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-35 md:h-8 md:w-8"
            style={buttonStyle}
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="cs-focus ml-1 inline-flex min-h-11 items-center px-2 text-[14px] font-medium"
            style={{ color: "var(--primary-2)" }}
          >
            Alle anzeigen
          </button>
        </div>
      </div>
    </div>
  );
}
