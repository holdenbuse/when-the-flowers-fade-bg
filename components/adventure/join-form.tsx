"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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
    await fetch("/api/auth/anonymous", { method: "POST" });
    const endpoint = recoveryCode.trim() ? "/api/sessions/recover" : "/api/sessions/join";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(recoveryCode.trim()
        ? { code, recoveryCode }
        : { code, role }),
    });
    const body = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(body.error?.message ?? "The adventure could not be joined.");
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
  }

  return (
    <form className="page stack" onSubmit={submit}>
      <section className="panel stack">
        <h1>Join Adventure</h1>
        <label>
          Game code
          <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} aria-label="Game code" autoComplete="off" required />
        </label>
        <fieldset>
          <legend>Role</legend>
          <div className="button-row">
            <button type="button" className={role === "player" ? "" : "secondary"} onClick={() => setRole("player")} aria-pressed={role === "player"}>Player</button>
            <button type="button" className={role === "display" ? "" : "secondary"} onClick={() => setRole("display")} aria-pressed={role === "display"}>Shared display</button>
          </div>
        </fieldset>
        <label>
          Recovery code, if this browser lost its seat
          <input value={recoveryCode} onChange={(event) => setRecoveryCode(event.target.value.toUpperCase())} aria-label="Recovery code" autoComplete="off" />
        </label>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <button type="submit" disabled={pending}>{pending ? "Joining…" : "Join the table"}</button>
      </section>
    </form>
  );
}
