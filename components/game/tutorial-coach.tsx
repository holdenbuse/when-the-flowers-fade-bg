"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/game/overlays";
import { ECONOMIES, LIVE_ECONOMY } from "@/digital/engine/economy";
import type { DigitalView } from "@/digital/server/view";

const REFRESH = ECONOMIES[LIVE_ECONOMY].refreshAp;

type Flags = { moved: boolean; fought: boolean; card: boolean; strike: boolean; ward: boolean; ended: boolean };

const EMPTY: Flags = { moved: false, fought: false, card: false, strike: false, ward: false, ended: false };

type Snap = { roomId: string; discard: number; ward: number; hp: number; ap: number; round: number; foeHp: number; phase: string };

function derive(current: Flags, before: Snap, snap: Snap): Flags {
  return {
    moved: current.moved || before.roomId !== snap.roomId,
    fought: current.fought || snap.foeHp > 0,
    card: current.card || (snap.phase === "action" && snap.discard > before.discard && before.roomId === snap.roomId),
    strike: current.strike || (before.roomId === snap.roomId && snap.phase === "action" && snap.foeHp < before.foeHp && snap.discard === before.discard),
    ward: current.ward || (before.roomId === snap.roomId && snap.phase === "action" && snap.ward > before.ward),
    ended: current.ended || (snap.round > before.round && before.foeHp > 0),
  };
}

function praiseFor(before: Snap, snap: Snap): string | null {
  if (snap.round > before.round && before.foeHp > 0) {
    const landed = snap.hp < before.hp || snap.ward < before.ward;
    return landed
      ? `The enemy acted, and Ward or HP changed. You have ${snap.ap} AP again.`
      : `The enemy acted on its intention. You have ${snap.ap} AP again.`;
  }
  if (before.roomId === snap.roomId && snap.phase === "action" && snap.foeHp < before.foeHp && snap.discard === before.discard) {
    return "Strike dealt 1 damage for 1 AP.";
  }
  if (before.roomId === snap.roomId && snap.phase === "action" && snap.ward > before.ward) {
    return "You gained Ward. It absorbs ordinary damage before HP, and leaving the room sets it to 0.";
  }
  if (snap.phase === "action" && snap.discard > before.discard && before.roomId === snap.roomId) {
    return "The card resolved. Played cards go to the discard.";
  }
  if (before.roomId !== snap.roomId) return `You changed rooms. A connected room costs 1 AP. You have ${snap.ap} AP.`;
  return null;
}

function lesson(flags: Flags, ap: number, foes: number, restored: boolean) {
  const basic = flags.strike || flags.ward;
  if (restored && flags.moved && flags.fought && flags.card) return { step: "done" as const, n: 6, title: "Lesson complete", why: "", action: "" };
  if (!flags.moved) {
    return {
      step: "move" as const, n: 1, title: "Open Travel",
      why: "You start in the Grand Hall. The fight is through a linked door, and each step spends action points.",
      action: `You have ${ap} AP. Press Travel. A connected room costs 1 AP. Enter the minor encounter.`,
    };
  }
  if (!flags.fought) {
    return {
      step: "move" as const, n: 1, title: "Enter a fight",
      why: "This room has no enemy. The lesson needs one so a card, Strike or Defend, and an enemy intention all have somewhere to land.",
      action: "Open Travel again and enter the minor encounter. That costs 1 AP.",
    };
  }
  if (!flags.card) {
    return {
      step: "card" as const, n: 2, title: "Play a card",
      why: "A card spends the AP and Mana printed on it. That is separate from Strike and Defend.",
      action: foes > 0
        ? `You have ${ap} AP. Select a card. With one enemy, that enemy is the target. If more than one is standing, choose the enemy, then press Play.`
        : "Select a card that does not need an enemy, then press Play. A card that names an enemy waits for the next fight.",
    };
  }
  if (!basic && foes > 0) {
    return {
      step: "basic" as const, n: 3, title: "Strike or Defend",
      why: "These two actions are always on the dock during a fight. Strike is 1 AP and 1 damage. Defend is 1 AP and 1 Ward.",
      action: "Press Strike or Defend. Ward absorbs ordinary damage before HP, is capped at 6, and drops to 0 when you leave the room.",
    };
  }
  if (!flags.ended && foes > 0) {
    return {
      step: "end" as const, n: 4, title: "End the turn",
      why: "The enemy is still standing. Ending the turn lets it act on its intention. Your AP then refreshes.",
      action: `Press End turn. If AP is left, confirm it. Leave the enemy standing. After it acts, AP refreshes to ${REFRESH}. Quiet rooms do not run that clock.`,
    };
  }
  if (foes > 0) {
    return {
      step: "clear" as const, n: 5, title: "Clear the room",
      why: "A room is clear when no enemy is left standing.",
      action: "Use Strike or a card until this enemy falls. Then you can restore the room.",
    };
  }
  return {
    step: "restore" as const, n: 6, title: "Restore the room",
    why: flags.ended
      ? "The room is clear. Restoring counts toward the final chamber and does not cost AP or Mana. This lesson only offers Restore."
      : "The enemy fell before it could act, so this room will not show an intention. End a later turn while an enemy is standing to see one. Restoring still counts toward the final chamber and does not cost AP or Mana.",
    action: "Press Restore room.",
  };
}

function summary(flags: Flags): string {
  const basic = flags.strike && flags.ward
    ? "You used Strike and Defend."
    : flags.strike
      ? "You used Strike. Defend, the other basic action, grants 1 Ward for 1 AP."
      : flags.ward
        ? "You used Defend. Ward absorbs ordinary damage before HP. Strike, the other basic action, deals 1 damage for 1 AP."
        : "Strike and Defend stay on the dock during a fight: 1 AP for 1 damage, or 1 AP for 1 Ward.";
  const enemy = flags.ended
    ? "You ended a turn and the enemy acted before your AP refreshed."
    : "The enemy fell before it could act. End a later turn while an enemy is standing to see its intention.";
  return `You moved through a linked room, spent action points, and played a card. ${basic} ${enemy} You cleared the room and restored it. This lesson is practice. The Book of Memories does not record it. A normal adventure does.`;
}

export function TutorialCoach({ view }: { view: DigitalView }) {
  const [flags, setFlags] = useState<Flags>(EMPTY);
  const [praise, setPraise] = useState<string | null>(null);
  const [stay, setStay] = useState(false);
  const prev = useRef<Snap | null>(null);
  const seat = view.players.find((player) => player.yours) ?? view.players[0] ?? null;
  const room = view.rooms.find((entry) => entry.id === seat?.roomId) ?? null;
  const foes = view.enemies.filter((enemy) => enemy.roomId === room?.id && !enemy.defeated && enemy.hp > 0).length;

  useEffect(() => {
    const actor = view.players.find((player) => player.yours) ?? view.players[0];
    if (!actor) return;
    const foeHp = view.enemies.filter((enemy) => enemy.roomId === actor.roomId && !enemy.defeated && enemy.hp > 0).reduce((sum, enemy) => sum + enemy.hp, 0);
    const snap: Snap = { roomId: actor.roomId, discard: actor.discardCount, ward: actor.ward, hp: actor.hp, ap: actor.ap, round: view.round, foeHp, phase: view.phase };
    const before = prev.current;
    prev.current = snap;
    if (!before) return;
    const praiseNext = praiseFor(before, snap);
    setFlags((current) => {
      const next = derive(current, before, snap);
      return next.moved === current.moved && next.fought === current.fought && next.card === current.card && next.strike === current.strike && next.ward === current.ward && next.ended === current.ended ? current : next;
    });
    if (praiseNext) setPraise(praiseNext);
  }, [view]);

  if (!seat || !room || view.outcome) return null;
  const current = lesson(flags, seat.ap, foes, room.restored);
  if (current.step === "done") {
    if (stay) {
      return (
        <section className="tutorial-coach is-done" aria-label="Tutorial" data-tutorial-step="done">
          <p className="tutorial-success">Lesson complete. This practice castle is not written into the Book of Memories.</p>
          <Link className="btn-ghost small" href="/">Return to the menu</Link>
        </section>
      );
    }
    return (
      <Modal title="Lesson complete" kicker="Tutorial">
        <p>{summary(flags)}</p>
        <div className="choice-options">
          <Link className="btn-gold" href="/">Return to the menu</Link>
          <button type="button" className="btn-ghost" onClick={() => setStay(true)}>Stay in this practice castle</button>
        </div>
      </Modal>
    );
  }

  return (
    <section className="tutorial-coach" aria-label="Tutorial" data-tutorial-step={current.step}>
      <div className="tutorial-head">
        <span className="tutorial-kicker">Tutorial · step {current.n} of 6</span>
        <Link className="btn-ghost small" href="/">Skip the lesson</Link>
      </div>
      {praise ? <p className="tutorial-success">{praise}</p> : null}
      <h2>{current.title}</h2>
      <p>{current.why}</p>
      <p><b>Do this. </b>{current.action}</p>
    </section>
  );
}
