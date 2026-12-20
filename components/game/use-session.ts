"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DigitalView, PresentedEvent } from "@/digital/server/view";
import { readJson } from "@/lib/client/read-json";

export type Connection = "connecting" | "online" | "reconnecting" | "missing";

export interface SendResult {
  ok: boolean;
  error?: string;
}

interface Body {
  view?: DigitalView;
  error?: { message?: string };
}

/**
 * Owns the conversation with the server. The view is always the server's projection.
 * Nothing here predicts an outcome; a refused command simply leaves the last accepted view in place.
 */
export function useSession(sessionId: string) {
  const [view, setView] = useState<DigitalView | null>(null);
  const [connection, setConnection] = useState<Connection>("connecting");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failures = useRef(0);
  const requestNumber = useRef(0);
  const busyRef = useRef(false);
  const lastBody = useRef<string | null>(null);

  // The engine fingerprint leaves out turn flags such as `finished`, so compare the whole projection.
  const accept = useCallback((next: DigitalView) => {
    const body = JSON.stringify(next);
    if (body === lastBody.current) return;
    lastBody.current = body;
    setView(next);
  }, []);

  const load = useCallback(async () => {
    if (busyRef.current) return;
    const token = ++requestNumber.current;
    try {
      const response = await fetch(`/api/digital/sessions/${sessionId}`, { cache: "no-store" });
      const body = await readJson<Body>(response);
      if (token !== requestNumber.current) return;
      if (response.status >= 500) throw new Error("Temporary connection issue");
      if (response.status === 404 || (!response.ok && !body.view)) {
        setConnection("missing");
        setError(body.error?.message ?? "This adventure is not on this server.");
        return;
      }
      failures.current = 0;
      setConnection("online");
      if (body.view) accept(body.view);
    } catch {
      if (token !== requestNumber.current) return;
      failures.current += 1;
      if (failures.current >= 2) setConnection("reconnecting");
    }
  }, [accept, sessionId]);

  useEffect(() => {
    const start = window.setTimeout(() => void load(), 0);
    const pull = window.setInterval(() => void load(), 2500);
    const visible = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(pull);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [load]);

  const send = useCallback(async (seatId: string | null, command: Record<string, unknown>): Promise<SendResult> => {
    if (!seatId || busyRef.current || !view) return { ok: false };
    requestNumber.current += 1;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const post = () => fetch(`/api/digital/sessions/${sessionId}/commands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      // Reuse the same id if the connection dropped after the server committed.
      const payload = JSON.stringify({ seatId, command: { ...command, id: `web-${crypto.randomUUID()}` },
        expected: { count: view.commandCount, generation: view.generation } });
      const response = await post().catch(post);
      const body = await readJson<Body>(response);
      failures.current = 0;
      setConnection("online");
      if (body.view) accept(body.view);
      if (!response.ok) {
        const message = body.error?.message ?? "The castle refused that action.";
        setError(message);
        return { ok: false, error: message };
      }
      return { ok: true };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "The castle did not answer.";
      setError(message);
      setConnection("reconnecting");
      return { ok: false, error: message };
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [accept, sessionId, view]);

  const reset = useCallback(async () => {
    if (busyRef.current) return;
    requestNumber.current += 1;
    busyRef.current = true;
    setBusy(true);
    try {
      const response = await fetch(`/api/digital/sessions/${sessionId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
      const body = await readJson<Body>(response);
      if (body.view) {
        lastBody.current = null;
        accept(body.view);
      }
      if (!response.ok) setError(body.error?.message ?? "The adventure did not reset.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [accept, sessionId]);

  return { view, connection, busy, error, setError, send, reset, reload: load };
}

/**
 * Returns engine events that arrived since the previous view. The first view establishes
 * the baseline, so reopening a game never replays old animations.
 */
export function useNewEvents(view: DigitalView | null): { batch: PresentedEvent[]; key: number } {
  const [state, setState] = useState<{ batch: PresentedEvent[]; key: number; last: number | null; viewId: string | null }>({ batch: [], key: 0, last: null, viewId: null });
  if (view && view.id !== state.viewId) {
    const last = view.events.reduce((max, event) => Math.max(max, event.n), 0);
    setState({ batch: [], key: state.key, last, viewId: view.id });
  } else if (view && state.last !== null) {
    const fresh = view.events.filter((event) => event.n > state.last!);
    if (fresh.length) setState({ batch: fresh, key: state.key + 1, last: fresh[fresh.length - 1]!.n, viewId: state.viewId });
    else if (view.events.length && view.events[view.events.length - 1]!.n < state.last) {
      setState({ batch: [], key: state.key, last: view.events[view.events.length - 1]!.n, viewId: state.viewId });
    }
  }
  return { batch: state.batch, key: state.key };
}
