"use client";

import { Portrait } from "@/components/portrait";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";
import type { PublicEnemy } from "@/lib/domain/public";
import { FAMILY_LABELS } from "@/lib/ui/display";

export function BossIntro({ enemy, onContinue }: { enemy: PublicEnemy; onContinue: () => void }) {
  return (
    <section className="boss-intro">
      <Panel tone="plum" vines title={enemy.name} icon="crown" kicker={`${FAMILY_LABELS[enemy.family] ?? enemy.family} boss`}>
        <Portrait artKey={enemy.artKey} name={enemy.name} boss size="fill" />
        <p>{enemy.blurb}</p>
        <p><strong>HP</strong> {enemy.hp} / {enemy.maxHp}</p>
        <p><strong>Ward</strong> {enemy.ward}</p>
        {enemy.phaseLabel ? <p><strong>Phase</strong> {enemy.phaseLabel}</p> : null}
        {enemy.passiveText ? <p>{enemy.passiveText}</p> : null}
        <button type="button" className="btn-primary btn-lg" onClick={onContinue}>
          <Icon name="swords" />
          Continue to combat
        </button>
      </Panel>
    </section>
  );
}
