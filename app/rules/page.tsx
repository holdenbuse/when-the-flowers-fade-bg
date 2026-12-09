import { Panel, ScreenTitle } from "@/components/ui/frame";
import { CHARACTERS } from "@/lib/domain/characters";
import { COMPLEXITIES, DIFFICULTIES, DURATIONS } from "@/lib/domain/presets";
import { roman } from "@/lib/ui/display";

export default function RulesPage() {
  return (
    <div className="page stack">
      <ScreenTitle title="Rulebook & Guides" subtitle="How the companion fits the table" />
      <Panel tone="parchment" vines>
        <p className="center serif" style={{ fontSize: "1.35rem", fontStyle: "italic" }}>
          The cards are the gameplay. The table is the world. The website is the engine.
        </p>
      </Panel>
      <div className="rules-columns">
        <Panel tone="parchment" title="On the Table" icon="book">
          <ul className="bullet-list">
            <li><span>Starting decks, hands, draw piles, discard piles, and played cards.</span></li>
            <li><span>Library cards, prices, purchases, and equipment.</span></li>
            <li><span>Physical room cards, the castle arrangement, and character tokens.</span></li>
            <li><span>The Fading tracker. Its value is never typed into this website. Declare defeat yourselves when its condition is reached.</span></li>
            <li><span>Calculating damage, Ward, healing, and every other card effect.</span></li>
          </ul>
        </Panel>
        <Panel tone="forest" title="In the Browser" icon="castle">
          <ul className="bullet-list">
            <li><span>Personal HP, Ward, AP, Mana, and Essence. Every character uses the same five.</span></li>
            <li><span>The generated room graph, discovery, and restoration.</span></li>
            <li><span>Enemy HP, Ward, marks, and the current intention only.</span></li>
            <li><span>Instructions to move the physical Fading tracker, with no number stored.</span></li>
            <li><span>Confirmations that an intention was resolved by the players.</span></li>
          </ul>
        </Panel>
      </div>
      <Panel tone="night" title="The Round" icon="hourglass">
        <ol className="phase-list">
          <li><span><strong>Preparation.</strong> Draw your physical hand. Later rounds also refresh AP and Mana and grant Essence. Living enemies already show this round’s intention.</span></li>
          <li><span><strong>Your turn.</strong> Play cards in any order. Move to a neighboring room at any time; each move spends 1 AP automatically. You can leave a room before it is restored. Restore the room you are standing in after its enemies are defeated. That costs 1 AP and 3 Mana.</span></li>
          <li><span><strong>Enemies.</strong> Resolve each intention at the table, enter any changes, then confirm. Confirming never changes a number. Discard as the cards instruct, then ready the next round.</span></li>
        </ol>
        <p className="small muted">Everyone starts in the Grand Hall, which has no enemies. A room stays cleared after its enemies are defeated. Each step advances when every required player is ready. The enemy step also waits until every intention is confirmed. Essence purchases stay on the physical Library.</p>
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
          <p className="small muted">Adventure complexity chooses the physical collections. It never limits which characters can be played.</p>
        </Panel>
        <Panel tone="parchment" title="Duration" icon="hourglass">
          <ul className="bullet-list">
            {DURATIONS.map((entry) => <li key={entry.rooms}><span><strong>{entry.name}.</strong> {entry.label}.</span></li>)}
          </ul>
          <p className="small muted">A longer duration adds rooms to the castle.</p>
        </Panel>
      </div>
      <Panel tone="forest" title="Characters" icon="party">
        <p>{CHARACTERS.map((character) => character.name).join(", ")}. Arthur and Old Stranger are the most complex. Each character can be claimed by one player.</p>
        <p className="small muted">One to six players each use their own device. Solo play needs only one device. The host can begin before every seat is filled, and players can join with the code until the party is full. A shared display is optional and cannot change the adventure.</p>
      </Panel>
    </div>
  );
}
