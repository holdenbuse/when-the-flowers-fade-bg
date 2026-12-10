"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/ui/frame";

export default function JoinDigitalPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch(`/api/digital/sessions/${code.trim()}/join`, { method: "POST" });
    const body = (await response.json()) as { error?: { message?: string } };
    if (!response.ok) {
      setError(body.error?.message ?? "That code did not join.");
      return;
    }
    router.push(`/digital/${code.trim()}`);
  }

  return (
    <main className="gate-layout stack">
      <Panel title="Join a digital game">
        <form onSubmit={(event) => void onSubmit(event)} className="stack-sm">
          <label>
            Join code
            <input aria-label="Join code" value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn" type="submit">Join digital game</button>
        </form>
      </Panel>
    </main>
  );
}
