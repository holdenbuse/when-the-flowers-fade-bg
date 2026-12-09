"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GateNav } from "@/components/shell/gate-nav";
import { Icon } from "@/components/ui/icons";
import { Panel, Plaque } from "@/components/ui/frame";

export function JoinForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [role, setRole] = useState<"player" | "display">("player");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await fetch("/api/auth/anonymous", { method: "POST" });
      const endpoint = recoveryCode.trim() ? "/api/sessions/recover" : "/api/sessions/join";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recoveryCode.trim() ? { code, recoveryCode } : { code, role }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? "The adventure could not be joined.");
        setPending(false);
        return;
      }
      if (body.recoveryCode) sessionStorage.setItem(`wtff-recovery-${body.snapshot.sessionId}`, body.recoveryCode);
      const id = body.snapshot.sessionId as string;
      const status = body.snapshot.status as string;
      const viewerRole = body.viewer.role as string;
      if (status === "lobby") router.push(`/session/${id}/lobby`);
      else if (status === "setup") router.push(`/session/${id}/setup`);
      else if (status === "completed") router.push(`/session/${id}/results`);
      else router.push(viewerRole === "display" ? `/session/${id}/display` : `/session/${id}/play`);
    } catch {
      setError("The castle could not be reached. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <div className="gate-layout with-summary">
      <GateNav />
      <div className="gate-main">
        <div className="center">
          <Plaque sub="Enter an adventure code to join your party">
            <h1>Join Adventure</h1>
          </Plaque>
        </div>
        <form onSubmit={submit}>
          <Panel tone="parchment" vines as="div">
            <label>
              <span className="field-label">Game code</span>
              <input className="code-input" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} aria-label="Game code" autoComplete="off" placeholder="CODE" required />
            </label>
            <fieldset className="stack-sm">
              <legend className="field-label">Join as</legend>
              <div className="grid-2">
                <button type="button" className={`toggle btn-lg${role === "player" ? "" : " secondary"}`} onClick={() => setRole("player")} aria-pressed={role === "player"}>
                  <Icon name="heart" />
                  Player
                </button>
                <button type="button" className={`toggle btn-lg${role === "display" ? "" : " secondary"}`} onClick={() => setRole("display")} aria-pressed={role === "display"}>
                  <Icon name="eye" />
                  Shared display
                </button>
              </div>
            </fieldset>
            <details className="disclosure" open={Boolean(recoveryCode)}>
              <summary>Lost your seat? Use a recovery code</summary>
              <label>
                <span className="field-label">Recovery code, if this browser lost its seat</span>
                <input value={recoveryCode} onChange={(event) => setRecoveryCode(event.target.value.toUpperCase())} aria-label="Recovery code" autoComplete="off" />
              </label>
            </details>
            {error ? <p className="error" role="alert">{error}</p> : null}
            <button type="submit" className="btn-primary btn-hero" disabled={pending}>
              <Icon name="key" />
              {pending ? "Opening the gate…" : "Join Adventure"}
              <Icon name="arrow" />
            </button>
          </Panel>
        </form>
      </div>
      <Panel tone="forest" title="Who Joins" icon="party" as="aside">
        <ul className="trait-list">
          <li className="trait"><Icon name="heart" /><span><strong>Players</strong><br />Each player uses their own phone or tablet as a personal character mat.</span></li>
          <li className="trait"><Icon name="eye" /><span><strong>Shared display</strong><br />A television or laptop everyone can see. It shows the castle and enemies and does not take a seat.</span></li>
          <li className="trait"><Icon name="key" /><span><strong>Recovery</strong><br />If a browser loses its seat, enter the recovery code shown when you first joined.</span></li>
          <li className="trait"><Icon name="door" /><span><strong>Open seats</strong><br />You can join after the adventure has begun, until the party is full. You start in the Grand Hall and choose a character.</span></li>
        </ul>
      </Panel>
    </div>
  );
}
