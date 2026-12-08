"use client";

import { useState } from "react";
import { proposedConfig } from "@/content/config/defaults";
import { Portrait } from "@/components/portrait";
import { Icon } from "@/components/ui/icons";
import { Panel, ScreenTitle } from "@/components/ui/frame";
import { CHARACTERS, type CharacterDef } from "@/lib/domain/characters";
import type { PublicPlayer, PublicSnapshot } from "@/lib/domain/public";

function complexityText(character: CharacterDef): string {
  return character.complexity === "most-complex" ? "Most complex" : "Rating not yet approved";
}

export function CharacterSelect({
  snapshot,
  me,
  pending,
  onClaim,
}: {
  snapshot: PublicSnapshot;
  me: PublicPlayer;
  pending: boolean;
  onClaim: (characterId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(me.characterId ?? CHARACTERS[0]!.id);
  const selected = CHARACTERS.find((character) => character.id === selectedId) ?? CHARACTERS[0]!;
  const claimant = (id: string) => snapshot.players.find((player) => player.characterId === id) ?? null;
  const selectedOwner = claimant(selected.id);
  const takenByOther = Boolean(selectedOwner && selectedOwner.id !== me.id);
  const mine = me.characterId === selected.id;
  return (
    <div className="stack">
      <ScreenTitle level={2} title="Choose Your Character" subtitle="Select a protagonist for your adventure" />
      <div className="char-grid" role="group" aria-label="Characters">
        {CHARACTERS.map((character) => {
          const owner = claimant(character.id);
          const other = Boolean(owner && owner.id !== me.id);
          const isMine = me.characterId === character.id;
          return (
            <button
              key={character.id}
              type="button"
              className={`char-card${other ? " claimed-other" : ""}`}
              aria-pressed={selectedId === character.id}
              aria-label={character.name}
              aria-describedby={other ? `claimed-${character.id}` : undefined}
              disabled={other}
              onClick={() => setSelectedId(character.id)}
            >
              {other ? <span className="char-ribbon" id={`claimed-${character.id}`}>Claimed</span> : null}
              {isMine ? <span className="char-ribbon mine">Your character</span> : null}
              <Portrait artKey={character.id} name={character.name} size="fill" />
              <span className="char-plate" aria-hidden>
                <span className="char-name">{character.name}</span>
                <span className="char-meta">{complexityText(character)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <CharacterDetail character={selected}>
        {takenByOther ? <p className="badge badge-danger">Claimed by another player</p> : null}
        <button
          type="button"
          className="btn-primary btn-lg btn-block"
          disabled={pending || takenByOther || mine}
          onClick={() => onClaim(selected.id)}
        >
          <Icon name="swords" />
          {mine ? "Character confirmed" : "Confirm Character"}
          <Icon name="arrow" />
        </button>
      </CharacterDetail>
    </div>
  );
}

export function CharacterDetail({ character, children }: { character: CharacterDef; children?: React.ReactNode }) {
  const config = proposedConfig();
  return (
    <Panel tone="parchment" vines className="char-detail" as="article" label={`${character.name} details`}>
      <div className="char-detail-head">
        <Portrait artKey={character.id} name={character.name} size="fill" />
        <div className="stack-sm">
          <h3>{character.name}</h3>
          <p className="kicker">Character complexity: {complexityText(character)}</p>
          <p>{character.summary}</p>
          <p className="small muted">Available at every adventure complexity.</p>
        </div>
      </div>
      <ul className="trait-list">
        <li className="trait">
          <Icon name="sparkle" />
          <span>
            <strong>Character counters</strong>
            <br />
            {character.counters.length
              ? character.counters.map((counter) => `${counter.label} (starts at ${counter.initial})`).join(", ")
              : "No dedicated counter. Keep manual notes on your mat."}
          </span>
        </li>
        <li className="trait">
          <Icon name="heart" />
          <span>
            <strong>Starting statistics (proposed defaults)</strong>
            <br />
            HP {config.startingHp} · Ward {config.startingWard} · AP {config.startingAp} · Mana {config.startingMana} · Essence {config.startingEssence}
          </span>
        </li>
        <li className="trait">
          <Icon name="book" />
          <span>
            <strong>Innate abilities</strong>
            <br />
            Resolved at the table from the physical character card. This app stores counters only.
          </span>
        </li>
      </ul>
      {children}
    </Panel>
  );
}
