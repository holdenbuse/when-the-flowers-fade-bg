"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/ui/frame";
import { readJson } from "@/lib/client/read-json";

export default function JoinDigitalPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const response = await fetch(`/api/digital/sessions/${code.trim()}/join`, { method: "POST" });
      const body = await readJson<{ error?: { message?: string } }>(response);
      if (!response.ok) {
        setError(body.error?.message ?? "That code did not join.");
        return;
      }
      router.push(`/digital/${code.trim()}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
    }
  }

  return (
    <main className="gate-layout stack">
      <Panel title="Join Adventure">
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
