import Link from "next/link";
import { CARDS, HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { Portrait } from "@/components/portrait";
import { Panel, ScreenTitle } from "@/components/ui/frame";

export default function CodexPage() {
  const specified = CARDS.filter((card) => card.provenance === "specified");
  return (
    <div className="page stack">
      <ScreenTitle title="Card Codex" subtitle={`${specified.length} written clauses · ${CARDS.length} cards the castle can play`} />
      <Panel tone="parchment" vines>
        <p>The portraits are the heroes. Cards with a written clause are listed below. The other rows are playable stand-ins until the source catalog is in the repo, and their text matches the steps the castle runs.</p>
        <p><Link href="/digital">Create Adventure</Link></p>
      </Panel>
      <div className="char-grid" aria-label="Heroes">
        {HERO_ORDER.map((hero) => (
          <article key={hero} className="char-card">
            <Portrait artKey={hero} name={HERO_NAME[hero]} size="fill" />
            <span className="char-plate">
              <span className="char-name">{HERO_NAME[hero]}</span>
              <span className="char-meta">{CARDS.filter((card) => card.owner === hero).length} cards</span>
            </span>
          </article>
        ))}
      </div>
      <Panel tone="night" title="Specified clauses" icon="book">
        <div className="enemy-row">
          {specified.map((card) => (
            <article key={card.id} className="enemy-card">
              <h3 className="enemy-name">{card.name}</h3>
              <p className="enemy-sub">{card.id} · {card.ap} AP · {card.mana} Mana</p>
              <div className="parchment-inset enemy-intent"><p>{card.text}</p></div>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
