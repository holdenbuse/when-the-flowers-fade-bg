"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { PublicSnapshot, Viewer } from "@/lib/domain/public";

interface SessionBody {
  snapshot?: PublicSnapshot | null;
  viewer?: Viewer | null;
  recoveryCode?: string | null;
  error?: { message?: string; code?: string };
}

export function useSession(sessionId: string) {
  const revision = useRef(0);
  const [snapshot, setSnapshot] = useState<PublicSnapshot | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [connected, setConnected] = useState(false);
  const recoveryCode = useSyncExternalStore(
    subscribeRecovery,
    () => sessionStorage.getItem(recoveryKey(sessionId)),
    () => null,
  );

  const apply = useCallback((body: SessionBody) => {
    if (body.snapshot) {
      setSnapshot(body.snapshot);
      revision.current = body.snapshot.revision;
    }
    if (body.viewer) setViewer(body.viewer);
    if (body.recoveryCode) {
      sessionStorage.setItem(recoveryKey(sessionId), body.recoveryCode);
      window.dispatchEvent(new Event("wtff-recovery"));
    }
  }, [sessionId]);

  const refresh = useCallback(async () => {
    let lastMessage = "The castle could not be reached. This screen will try again.";
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const response = await fetch(`/api/sessions/${sessionId}/snapshot`);
        const body = (await response.json()) as SessionBody;
        if (response.ok) {
          apply(body);
          setConnected(true);
          setError(null);
          return;
        }
        lastMessage = body.error?.message ?? lastMessage;
        const retryable = body.error?.code === "invalid" || body.error?.code === "unavailable" || response.status >= 500;
        if (!retryable) break;
      } catch {
        lastMessage = "The castle could not be reached. This screen will try again.";
      }
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
    setError(lastMessage);
    setConnected(false);
  }, [apply, sessionId]);

  useEffect(() => {
    let source: EventSource | null = null;
    let channel: { unsubscribe: () => unknown } | null = null;
    let closed = false;
    void (async () => {
      await fetch("/api/auth/anonymous", { method: "POST" });
      if (closed) return;
      await refresh();
      if (closed) return;
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseKey) {
        const { createClient } = await import("@supabase/supabase-js");
        if (closed) return;
        const supabase = createClient(supabaseUrl, supabaseKey);
        const joined = supabase.channel(`session:${sessionId}`);
        channel = joined;
        joined.on("broadcast", { event: "revision" }, () => void refresh());
        joined.subscribe((status) => setConnected(status === "SUBSCRIBED"));
        return;
      }
      source = new EventSource(`/api/sessions/${sessionId}/events`);
      source.onopen = () => setConnected(true);
      let lastReconnect = 0;
      source.onerror = () => {
        setConnected(false);
        const now = Date.now();
        if (now - lastReconnect < 3000) return;
        lastReconnect = now;
        void refresh();
      };
      source.onmessage = (event) => {
        const data = JSON.parse(event.data) as { revision: number };
        if (data.revision !== revision.current) void refresh();
      };
    })();
    const pulse = setInterval(() => {
      void fetch(`/api/sessions/${sessionId}/pulse`, { method: "POST" });
    }, 20000);
    return () => {
      closed = true;
      source?.close();
      void channel?.unsubscribe();
      clearInterval(pulse);
    };
  }, [refresh, sessionId]);

  useEffect(() => {
    if (!error) return;
    const reconnecting = error.includes("could not be reached") || error.includes("does not exist");
    if (!reconnecting) return;
    const timer = setInterval(() => void refresh(), 5000);
    return () => clearInterval(timer);
  }, [error, refresh]);

  const send = useCallback(async (type: string, payload: Record<string, unknown> = {}) => {
    setPending(true);
    setError(null);
    const commandId = crypto.randomUUID();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(`/api/sessions/${sessionId}/commands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commandId,
          expectedRevision: revision.current,
          type,
          ...payload,
        }),
      });
      const body = (await response.json()) as SessionBody;
      apply(body);
      if (response.ok) {
        setPending(false);
        setError(null);
        return true;
      }
      if ((body.error?.code === "revision_conflict" || body.error?.code === "unavailable") && attempt < 2) continue;
      setPending(false);
      setError(body.error?.message ?? "The edit was not saved.");
      return false;
    }
    setPending(false);
    return false;
  }, [apply, sessionId]);

  return { snapshot, viewer, error, pending, connected, recoveryCode, send, refresh, setError };
}

function recoveryKey(sessionId: string) {
  return `wtff-recovery-${sessionId}`;
}

function subscribeRecovery(callback: () => void) {
  window.addEventListener("wtff-recovery", callback);
  return () => window.removeEventListener("wtff-recovery", callback);
}
