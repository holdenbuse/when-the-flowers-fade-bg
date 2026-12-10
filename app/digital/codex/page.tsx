import Link from "next/link";
import { CARDS, HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { Panel } from "@/components/ui/frame";

export default function CodexPage() {
  const specified = CARDS.filter((card) => card.provenance === "specified");
  return (
    <main className="gate-layout stack">
      <Panel title="Codex" kicker={CARDS.length + " executable rows"}>
        <p><Link href="/digital">Back to the digital game</Link></p>
        <p>{specified.length} cards use the written clauses. The rest are versioned as digital-candidate-1 because the source CSV is not in this repo. Candidate text matches the steps the engine runs.</p>
        {HERO_ORDER.map((hero) => (
          <p key={hero}>{HERO_NAME[hero]}: {CARDS.filter((card) => card.owner === hero).length} cards.</p>
        ))}
      </Panel>
      <Panel title="Specified clauses">
        {specified.map((card) => (
          <p key={card.id}><strong>{card.id}</strong> {card.name}. {card.ap} AP, {card.mana} Mana. {card.text}</p>
        ))}
      </Panel>
    </main>
  );
}
