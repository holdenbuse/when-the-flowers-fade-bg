import { Panel, ScreenTitle } from "@/components/ui/frame";
import { CHARACTERS } from "@/lib/domain/characters";
import { COMPLEXITIES, DIFFICULTIES, DURATIONS } from "@/lib/domain/presets";
import { roman } from "@/lib/ui/display";

export default function RulesPage() {
  return (
    <div className="page stack">
      <ScreenTitle title="Rulebook & Guides" subtitle="How the castle plays" />
      <Panel tone="parchment" vines>
        <p className="center serif" style={{ fontSize: "1.35rem", fontStyle: "italic" }}>
          The castle plays the rules. You choose the actions.
        </p>
      </Panel>
      <div className="rules-columns">
        <Panel tone="parchment" title="Your choices" icon="book">
          <ul className="bullet-list">
            <li><span>Play a card, strike for 1 AP, or defend for 1 AP to gain 2 Ward.</span></li>
            <li><span>Move to a neighboring room for 1 AP. A room does not have to be restored first.</span></li>
            <li><span>Restore the room you are standing in for 1 AP and 2 Mana after its enemies are defeated.</span></li>
            <li><span>Buy or evolve in the Library, then finish the turn when you are done.</span></li>
          </ul>
        </Panel>
        <Panel tone="forest" title="The castle keeps" icon="castle">
          <ul className="bullet-list">
            <li><span>Hands, decks, the market, and every card effect.</span></li>
            <li><span>HP, Ward, AP, Mana, Essence, and Fading. Defeat comes at Fading 10.</span></li>
            <li><span>Enemy HP, Ward, and each round’s intention.</span></li>
            <li><span>Which rooms are restored, and when the final chamber opens.</span></li>
          </ul>
        </Panel>
      </div>
      <Panel tone="night" title="The Round" icon="hourglass">
        <ol className="phase-list">
          <li><span><strong>Preparation.</strong> The castle refreshes AP and Mana, grants Essence after round 1, and draws cards. Living enemies already show this round’s intention.</span></li>
          <li><span><strong>Your turn.</strong> Play cards, move, strike, defend, and restore. Everyone starts in the Grand Hall, which has no enemies.</span></li>
          <li><span><strong>Enemies.</strong> The castle resolves each intention. A cleared room stays cleared. Restore enough rooms, defeat the boss, then restore the final chamber to win.</span></li>
        </ol>
        <p className="small muted">A friend joins with the code while a seat is open. Each player sees their own hand.</p>
      </Panel>
      <div className="rules-columns">
        <Panel tone="parchment" title="Difficulty" icon="lily">
          <ul className="bullet-list">
            {DIFFICULTIES.map((entry) => <li key={entry.level}><span><strong>{roman(entry.level)} · {entry.name}.</strong> {entry.behavior}.</span></li>)}
          </ul>
        </Panel>
        <Panel tone="parchment" title="Complexity" icon="scroll">
          <ul className="bullet-list">
            {COMPLEXITIES.map((entry) => <li key={entry.level}><span><strong>{roman(entry.level)} · {entry.name}.</strong></span></li>)}
          </ul>
          <p className="small muted">Complexity opens more of the Library. It never limits which heroes can be played.</p>
        </Panel>
        <Panel tone="parchment" title="Duration" icon="hourglass">
          <ul className="bullet-list">
            {DURATIONS.map((entry) => <li key={entry.rooms}><span><strong>{entry.name}.</strong> {entry.rooms} rooms.</span></li>)}
          </ul>
          <p className="small muted">A longer duration adds rooms to the castle.</p>
        </Panel>
      </div>
      <Panel tone="forest" title="Characters" icon="party">
        <p>{CHARACTERS.map((character) => character.name).join(", ")}. Arthur and Old Stranger are the most complex. Choose one or more heroes for yourself, and leave open seats for friends.</p>
        <p className="small muted">Solo play needs only this browser. Friends join with the code until every seat is taken.</p>
      </Panel>
    </div>
  );
}
