export default function RulesPage() {
  return (
    <div className="page stack">
      <section className="panel stack">
        <h1>How the companion fits the table</h1>
        <p>The cards are the gameplay. The table is the world. The website is the engine.</p>
        <h2>On the table</h2>
        <ul>
          <li>Starting decks, hands, draw piles, discard piles, and played cards.</li>
          <li>Library cards, prices, purchases, and equipment.</li>
          <li>Physical room cards, the castle arrangement, and character tokens.</li>
          <li>The Fading tracker. Its value is never typed into this website.</li>
          <li>Calculating damage, Ward, healing, and every other card effect.</li>
        </ul>
        <h2>In the browser</h2>
        <ul>
          <li>Personal HP, Ward, AP, Mana, Essence, and character counters.</li>
          <li>The generated room graph, discovery, and restoration.</li>
          <li>Enemy HP, Ward, marks, and the current intention only.</li>
          <li>Instructions to move the physical Fading tracker, with no number stored.</li>
          <li>Confirmations that an intention was resolved by the players.</li>
        </ul>
        <p>One to six players each use their own device. Solo play needs only one device. A shared display is optional and cannot change the adventure.</p>
      </section>
    </div>
  );
}
