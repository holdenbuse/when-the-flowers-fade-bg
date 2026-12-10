"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Glyph } from "@/components/game/emblems";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { readJson } from "@/lib/client/read-json";

export function JoinScreen({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const id = code.trim();
    if (!id) return;
    setPending(true);
    setError(null);
    sfx("confirm");
    try {
      const response = await fetch(`/api/digital/sessions/${id}/join`, { method: "POST" });
      const body = await readJson<{ error?: { message?: string } }>(response);
      if (!response.ok) {
        sfx("error");
        setError(body.error?.message ?? "That code did not open a door.");
        setPending(false);
        return;
      }
      router.push(`/digital/${id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
      setPending(false);
    }
  }

  return (
    <ScreenShell backdrop="/art/environments/grand-hall.webp" title="Join Friends" kicker="An open seat is waiting" theme="story">
      <Plate className="join-plate">
        <form onSubmit={(event) => void onSubmit(event)} className="join-form">
          <label className="join-field">
            <span className="field-label"><Glyph name="lock" size={14} /> Join code</span>
            <input className="code-input" aria-label="Join code" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Paste the code your host shared" required />
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn-gold big" type="submit" disabled={pending || !code.trim()}>
            <Glyph name="door" size={20} />{pending ? "Opening the door…" : "Join the party"}
          </button>
        </form>
        <p className="small muted">The host sees the code on their gate screen and in the pause menu. You take the next open hero. Your hand stays private, and so do theirs.</p>
      </Plate>
    </ScreenShell>
  );
}
