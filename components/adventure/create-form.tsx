"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { COMPLEXITIES, DIFFICULTIES, DURATIONS, proposedRestoreGoal } from "@/lib/domain/presets";
import type { AdventureSettings } from "@/lib/domain/public";

export function CreateForm({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const [settings, setSettings] = useState<AdventureSettings>({
    adventureSource: "volume-1",
    difficulty: 1,
    complexity: 1,
    durationRooms: 4,
    playerCount: 3,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    await fetch("/api/auth/anonymous", { method: "POST" });
    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    const body = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(body.error?.message ?? "The adventure could not be created.");
      return;
    }
    if (body.recoveryCode) sessionStorage.setItem(`wtff-recovery-${body.snapshot.sessionId}`, body.recoveryCode);
    router.push(`/session/${body.snapshot.sessionId}/lobby`);
  }

  const form = (
    <form className={embedded ? "tome tome-create" : "tome"} onSubmit={onSubmit}>
        <h1>Create Adventure</h1>
        <p className="lede">This device opens the table and does not take a seat. Only players who join with the code are counted.</p>
        <div className="grid-2">
          <label>
            Story source
            <select value={settings.adventureSource} onChange={(event) => setSettings({ ...settings, adventureSource: event.target.value as AdventureSettings["adventureSource"] })}>
              <option value="volume-1">Volume I</option>
              <option value="random">Random adventure</option>
            </select>
          </label>
          <label>
            Difficulty
            <select value={settings.difficulty} onChange={(event) => setSettings({ ...settings, difficulty: Number(event.target.value) as AdventureSettings["difficulty"] })}>
              {DIFFICULTIES.map((entry) => <option key={entry.level} value={entry.level}>{entry.level} {entry.name}</option>)}
            </select>
          </label>
          <label>
            Complexity
            <select value={settings.complexity} onChange={(event) => setSettings({ ...settings, complexity: Number(event.target.value) as AdventureSettings["complexity"] })}>
              {COMPLEXITIES.map((entry) => <option key={entry.level} value={entry.level}>{entry.name}</option>)}
            </select>
          </label>
          <label>
            Duration
            <select value={settings.durationRooms} onChange={(event) => setSettings({ ...settings, durationRooms: Number(event.target.value) as AdventureSettings["durationRooms"] })}>
              {DURATIONS.map((entry) => <option key={entry.rooms} value={entry.rooms}>{entry.name} · {entry.label}</option>)}
            </select>
          </label>
          <label>
            Player count
            <select value={settings.playerCount} onChange={(event) => setSettings({ ...settings, playerCount: Number(event.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
        </div>
        <p>Proposed rooms to restore, excluding the final chamber: {proposedRestoreGoal(settings)}. Whether the entrance and Library count is still an open rule.</p>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Adventure"}</button>
    </form>
  );
  if (embedded) return form;
  return <div className="gate gate-single">{form}</div>;
}
