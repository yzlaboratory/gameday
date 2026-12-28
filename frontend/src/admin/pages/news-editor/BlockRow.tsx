import { useEffect, useRef, type ReactNode } from "react";
import * as Icons from "../../ui/Icons";
import type { NewsBlock } from "../../types";

interface Props {
  block: NewsBlock;
  active: boolean;
  onActivate: () => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  children: ReactNode;
}

export default function BlockRow({
  block,
  active,
  onActivate,
  onMove,
  onRemove,
  children,
}: Readonly<Props>) {
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    function onClick(event: MouseEvent) {
      const target = event.target as Element | null;
      if (
        target?.closest(
          '[data-testid="block-move-up"], [data-testid="block-move-down"], [data-testid="block-remove"]',
        )
      ) {
        return;
      }
      onActivate();
    }
    function onFocusIn() {
      onActivate();
    }
    row.addEventListener("click", onClick);
    row.addEventListener("focusin", onFocusIn);
    return () => {
      row.removeEventListener("click", onClick);
      row.removeEventListener("focusin", onFocusIn);
    };
  }, [onActivate]);

  return (
    <div
      ref={rowRef}
      className="group relative -mx-3 cursor-text rounded-md px-3 py-2"
      style={{
        background: active
          ? "color-mix(in oklab, var(--primary) 10%, transparent)"
          : "transparent",
      }}
      data-testid="block-row"
      data-active={active ? "true" : "false"}
      data-kind={block.kind}
    >
      <div className="absolute -left-[46px] top-1 flex flex-col gap-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          aria-label="Block nach oben verschieben"
          onClick={(e) => {
            e.stopPropagation();
            onMove(-1);
          }}
          className="cs-focus flex h-8 w-8 items-center justify-center rounded-md"
          style={{
            background: "var(--paper-3)",
            border: "1px solid var(--rule-2)",
          }}
          data-testid="block-move-up"
        >
          <span style={{ fontSize: 10, color: "var(--ink-2)" }}>▲</span>
        </button>
        <button
          type="button"
          aria-label="Block nach unten verschieben"
          onClick={(e) => {
            e.stopPropagation();
            onMove(1);
          }}
          className="cs-focus flex h-8 w-8 items-center justify-center rounded-md"
          style={{
            background: "var(--paper-3)",
            border: "1px solid var(--rule-2)",
          }}
          data-testid="block-move-down"
        >
          <span style={{ fontSize: 10, color: "var(--ink-2)" }}>▼</span>
        </button>
      </div>

      <div className="absolute -right-[46px] top-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          aria-label="Block entfernen"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="cs-focus flex h-8 w-8 items-center justify-center rounded-md"
          style={{
            background: "var(--paper-3)",
            border: "1px solid var(--rule-2)",
          }}
          data-testid="block-remove"
        >
          <Icons.Trash size={13} stroke="var(--accent)" />
        </button>
      </div>

      {active && (
        <div
          className="absolute bottom-2 -left-2 top-2 w-0.5 rounded-full"
          style={{
            background: "var(--primary)",
            boxShadow: "0 0 8px var(--glow)",
          }}
        />
      )}

      {children}
    </div>
  );
}
