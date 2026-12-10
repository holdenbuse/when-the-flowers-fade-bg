"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GateNav } from "@/components/shell/gate-nav";
import { Icon } from "@/components/ui/icons";
import { Panel, Plaque, SceneArt } from "@/components/ui/frame";
import { readJson } from "@/lib/client/read-json";

export function JoinDigital({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/digital/sessions/${code.trim()}/join`, { method: "POST" });
      const body = await readJson<{ error?: { message?: string } }>(response);
      if (!response.ok) {
        setError(body.error?.message ?? "That code did not join.");
        setPending(false);
        return;
      }
      router.push(`/digital/${code.trim()}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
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
        <form onSubmit={(event) => void onSubmit(event)}>
          <Panel tone="parchment" vines as="div">
            <label>
              <span className="field-label">Join code</span>
              <input className="code-input" aria-label="Join code" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" placeholder="CODE" required />
            </label>
            {error ? <p className="error" role="alert">{error}</p> : null}
            <button className="btn-primary btn-hero" type="submit" disabled={pending}>
              <Icon name="party" />
              {pending ? "Opening the door…" : "Join digital game"}
              <Icon name="arrow" />
            </button>
          </Panel>
        </form>
      </div>
      <Panel tone="forest" title="At the gate" icon="door" as="aside">
        <SceneArt name="archive" alt="The castle archive" className="summary-scene" />
        <p className="small">The host’s board shows the join code. An open seat keeps its hero until you take it. You see your own hand, not theirs.</p>
      </Panel>
    </div>
  );
}
