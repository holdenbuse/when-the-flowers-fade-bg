"use client";

import { Portrait } from "@/components/portrait";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";
import type { PublicIntention, PublicSnapshot } from "@/lib/domain/public";
import { mentionsFading, playerLabel } from "@/lib/ui/display";

export function IntentionPanel({
  snapshot,
  intention,
  viewerPlayerId,
  pending,
  onConfirm,
  large,
}: {
  snapshot: PublicSnapshot;
  intention: PublicIntention;
  viewerPlayerId?: string | null;
  pending?: boolean;
  onConfirm?: () => void;
  large?: boolean;
}) {
  const enemy = snapshot.enemies.find((entry) => entry.id === intention.enemyInstanceId);
  const enemyPhase = snapshot.phase === "enemy";
  const seated = snapshot.players.filter((player) => player.characterId);
  const confirmedByMe = Boolean(viewerPlayerId && intention.confirmedBy.includes(viewerPlayerId));
  const required = seated.filter((player) => !player.downed);
  const confirmedCount = required.filter((player) => intention.confirmedBy.includes(player.id)).length;
  return (
    <Panel
      tone="plum"
      className={`intention-panel${large ? " large" : ""}`}
      title={enemyPhase ? "Current Enemy Action" : "Current Intention"}
      icon="swords"
      kicker={enemyPhase ? `Enemy phase · action ${intention.order} of ${snapshot.intentions.length}` : "Locked for this round"}
    >
      <div className="intention-head">
        {enemy ? <Portrait artKey={enemy.artKey} name={enemy.name} boss={enemy.boss} size="md" /> : null}
        <div className="stack-sm">
          <p className="kicker">{intention.enemyName}</p>
          <p className="intention-text">{intention.text}</p>
        </div>
      </div>
      <div className="intention-meta">
        <div className="inset">
          <span className="field-label">Targets</span>
          <span>{intention.targetLabel}</span>
        </div>
        {intention.durationText ? (
          <div className="inset">
            <span className="field-label">Duration</span>
            <span>{intention.durationText}</span>
          </div>
        ) : null}
        <div className="inset">
          <span className="field-label">If the target is gone</span>
          <span>{intention.fallbackText}</span>
        </div>
        {enemyPhase ? (
          <div className="inset">
            <span className="field-label">Reaction window</span>
            <span>Open until every required player confirms. Resolve any reactions at the table first.</span>
          </div>
        ) : null}
      </div>
      {intention.dependencyNote ? <p className="note">{intention.dependencyNote}</p> : null}
      {mentionsFading(intention.text) ? (
        <p className="fading-callout">
          <Icon name="wither" />
          <span>Move the physical tracker if you accept this instruction. Do not type the tracker’s value.</span>
        </p>
      ) : null}
      <p className="small">
        Players resolve every effect at the table and enter any number changes on their own mats. Confirming does not change HP, Ward, resources, or anything else.
      </p>
      {enemyPhase ? (
        <div className="stack-sm">
          <p className="field-label">Confirmed {confirmedCount} of {required.length}</p>
          <div className="confirm-list">
            {seated.map((player) => {
              const done = intention.confirmedBy.includes(player.id);
              return (
                <span key={player.id} className={`badge ${player.downed ? "badge-danger" : done ? "badge-ready" : "badge-wait"}`}>
                  {done ? <Icon name="check" size={14} /> : null}
                  {playerLabel(player)}
                  {player.downed ? " · downed" : done ? "" : " · waiting"}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}
      {onConfirm && enemyPhase ? (
        <button type="button" className="btn-primary btn-lg btn-block" disabled={pending || confirmedByMe} onClick={onConfirm}>
          <Icon name="check" />
          {confirmedByMe ? "Confirmed. Waiting for the party" : "Confirm resolved"}
        </button>
      ) : null}
    </Panel>
  );
}

export function IntentionList({ snapshot }: { snapshot: PublicSnapshot }) {
  if (snapshot.intentions.length === 0) return <p className="muted">No intentions are locked for this round yet.</p>;
  return (
    <ol className="intention-list" aria-label="This round's intentions">
      {snapshot.intentions.map((intention) => {
        const current = intention.id === snapshot.currentIntentionId;
        const done = intention.resolution !== "pending";
        return (
          <li key={intention.id} className={`inset intention-item${current ? " current" : ""}${done ? " done" : ""}`}>
            <span className="order">{intention.order}</span>
            <span>
              <strong>{intention.enemyName}</strong> — {intention.text}
              <br />
              <span className="small muted">Targets: {intention.targetLabel}</span>
            </span>
            <span className={`badge ${done ? "badge-ready" : current ? "badge-plum" : "badge-wait"}`}>
              {intention.resolution === "pending" ? (current ? "Current" : "Waiting") : intention.resolution}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
