import { useEffect, useRef, useState } from "react";

export type AutosaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface Options<T> {
  value: T;
  save: (value: T) => Promise<void>;
  delay?: number;
  enabled?: boolean;
}

interface Result {
  status: AutosaveStatus;
  savedAt: number | null;
  error: string | null;
  flush: () => Promise<void>;
}

export function useAutosave<T>({
  value,
  save,
  delay = 800,
  enabled = true,
}: Options<T>): Result {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const valueRef = useRef(value);
  const lastSavedRef = useRef<T>(value);
  const timerRef = useRef<number | null>(null);
  const inflightRef = useRef(false);
  const pendingAfterFlightRef = useRef(false);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  async function doSave() {
    const snapshot = valueRef.current;
    if (inflightRef.current) {
      pendingAfterFlightRef.current = true;
      return;
    }
    if (Object.is(snapshot, lastSavedRef.current)) {
      setStatus("saved");
      return;
    }
    inflightRef.current = true;
    setStatus("saving");
    setError(null);
    try {
      await save(snapshot);
      lastSavedRef.current = snapshot;
      setSavedAt(Date.now());
      setStatus("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Speichern fehlgeschlagen.");
      setStatus("error");
    } finally {
      inflightRef.current = false;
      if (pendingAfterFlightRef.current) {
        pendingAfterFlightRef.current = false;
        void doSave();
      }
    }
  }

  useEffect(() => {
    if (!enabled) return;
    if (Object.is(value, lastSavedRef.current)) return;
    setStatus("pending");
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void doSave();
    }, delay);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [value, enabled, delay]);

  async function flush() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    await doSave();
  }

  return { status, savedAt, error, flush };
}
