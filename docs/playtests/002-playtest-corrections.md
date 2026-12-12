# Playtest corrections

Rules `digital-2`. Catalog `digital-playtest-2`. Schema 2. Live economy A. A save from an older version is not loaded and is not rewritten. Nothing here was deployed.

The presentation redesign is unchanged except for the controls these rules need: room choices, discard, Delay, the passive panel, and a Codex search that stays inside the adventure.

## What the engine does now

- When a fight ends and someone is still standing, downed heroes in that room revive at half of maximum HP, rounded up. They can move, and they fight on the next action phase. Summons and boss supports count as enemies. A party that is entirely downed is not revived. Entering a cleared room does not revive anyone again. Mid-combat rescue still costs 2 AP and returns the ally at 2 HP.
- Unplayed cards stay in hand. A round draws 2 and stops at 6. An effect draw past 6, including corruption, goes to the discard. Discarding on purpose draws nothing and can happen once before the next refresh.
- Essence comes from a kill, an extraction, a defined card, or a risk. Ending a round does not grant it. A quiet room does not draw, regenerate Mana, or refresh passives.
- The castle is a seeded branch with a path to the final chamber. Adjacent rooms show their kind and offer before entry. Enemy names stay hidden until entry.
- After a clear, the party chooses once. Restore counts toward the goal. At complexity 3 and above, Extract, Recover, and some room claims spend the room forever. Two or more living heroes must agree. The game refuses a spend that would leave too few rooms.
- Arthur records one category per combat round and can keep the stored category or replace it. The Old Stranger can read the forecast and spend 1 Fate to delay one intention. Those are the implemented advanced actions, not a full memory or foresight system.
- Party size raises enemy count, prefers a second role, and raises HP. It is not the only lever, and the simulation below shows larger parties still win more often than a solo hero.

## Simulation that actually ran

`npx vitest run tests/digital/economies.test.ts tests/digital/thousand.test.ts` on 11 December 2026. Both tests passed. Zero cutoffs. A recorded win and a recorded loss from the matrix replayed to the same hash.

Matched seeds, difficulty 2, complexity 2, 6 rooms, parties of 1, 2, and 4, aggressive policy, 1,000 games each:

| Economy | Wins | Losses | Win rate | Average rounds | Cards played | Cards drawn | Defends |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A (live) | 951 | 49 | 95.1% | 9.45 | 27.0 | 28.0 | 2,280 |
| B | 977 | 23 | 97.7% | 8.35 | 29.5 | 31.1 | 1,256 |
| C | 969 | 31 | 96.9% | 7.64 | 22.4 | 23.1 | 1,498 |

B draws 3 and regenerates 2 Mana. C grants 4 AP. Both won more often and finished faster than A, so neither replaced A. A is the tightest of the three. All three are still easy for this script on a 6-room adventure.

Same seeds, economy A, 200 games each:

| Policy | Wins | Losses | Win rate | Average rounds | Cards played |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aggressive | 184 | 16 | 92.0% | 9.66 | 27.3 |
| Defensive | 188 | 12 | 94.0% | 10.59 | 31.7 |
| Retain | 89 | 111 | 44.5% | 11.15 | 1.4 |

Defensive play won slightly more than attacking and used Defend more often (564 versus 467). Retain, which mostly Strikes and holds cards, lost more than half. That is evidence that refusing to play cards is worse. It is not evidence that a skilled plan beats straightforward offense. The defensive script also played more cards.

The 1,000-game matrix mixes difficulty, complexity, length, and party size. 683 wins, 317 losses.

| Difficulty | Games | Wins |
| --- | ---: | ---: |
| 1 | 200 | 130 |
| 2 | 200 | 157 |
| 3 | 200 | 137 |
| 4 | 200 | 137 |
| 5 | 200 | 122 |

| Party size | Games | Wins |
| --- | ---: | ---: |
| 1 | 187 | 93 |
| 2 | 187 | 127 |
| 3 | 188 | 143 |
| 4 | 188 | 154 |
| 5 | 125 | 77 |
| 6 | 125 | 89 |

| Rooms | Games | Wins |
| --- | ---: | ---: |
| 4 | 400 | 385 |
| 6 | 150 | 143 |
| 10 | 150 | 60 |
| 15 | 150 | 65 |
| 20 | 150 | 30 |

Short adventures are still easy. Length, not the difficulty number, is what this script fails. Each difficulty bucket also contains 50 extra 4-room games, so the difficulty rows are not a pure comparison. Party rows for 5 and 6 have fewer games because the extra games only use parties of 1 to 4.

## Not done

- The shared Library is 60 cards. The 24 / 32 / 36 / 40 / 48 targets were not filled. Copying effects to reach 180 would have broken the uniqueness rule.
- Starter decks still share basic Draw, Ward, and Pierce tools inside the Starter collection. The same effect is not repeated in a second collection.
- Arthur does not store a sequence of cards. The Old Stranger does not rewrite a whole round. The engine tracks the one recorded category and the one delayed intention.
- The Codex has a rules manual built from the engine constants, a card search, and the existing bestiary. It is not a separate page for every enemy ability, boss phase, and worked example, and it does not regenerate itself from every future balance change.
- No human playtest was run. Victory rates are not a claim that the game is fun.
- Economies B and C exist as data. They are not the live rules.
- This branch was not pushed and was not deployed.
