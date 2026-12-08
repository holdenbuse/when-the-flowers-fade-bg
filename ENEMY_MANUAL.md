# Enemy manual

Developer reference for the enemies, bosses, and actions the application actually loads. Hidden action pools, weights, and future intentions stay off the player screens. Numbers other than the six specified enemy mappings and the Hollow King are provisional.

## Part I — Enemy rules

### Enemy families

Nature, Crystal, Spirit, Royal, and Fading. Family changes which rooms prefer an enemy and which portrait fallback color the art script uses. It is not a Fading meter.

### Enemy statistics

Regular enemies store HP, maximum HP, Ward, and Marks. Bosses use the same counters plus a phase label and a passive sentence. Players change HP, Ward, and Marks with plus and minus buttons, one point at a time. The application does not calculate damage, healing, or Ward absorption.

### Enemy targeting

Each action has a target kind: one character, several characters, the lowest HP character, a character who damaged that enemy, the enemy itself, one or more other enemies, or no target. If the target is gone, the intention tells the table the action fizzles or the Fading instruction does not happen. The planner does not silently retarget.

### Enemy action selection

When the Intention phase begins, the planner chooses one current intention per living enemy from that enemy's action list, or from the boss's current phase list. Difficulty gates remove higher-gate actions. Ally actions are skipped unless the provisional coordination roll allows them. The result is saved with the session. Refreshing does not roll again.

### Enemy intentions

Players see the current intention's instruction, target label, fallback, and any duration note. They do not see the rest of the pool, the weights, or the next round's plan.

### Difficulty scaling

Difficulty changes restore goals, which actions are legal, how often enemies coordinate, and a provisional HP multiplier. It does not add player resources. Complexity changes physical collections and which treasure tiers can appear. It does not change the action text.

### Enemy cooperation

A coordinated intention can name another enemy, for example a ward gift or a damage buff. The buff text is an instruction. Confirming it does not change HP.

### Enemy defeat

HP 0 marks the enemy defeated and cancels that enemy's unresolved intentions. Raising HP clears the defeat flag. No reward is calculated automatically.

### Manual effect resolution

The table calculates the card or the enemy instruction, edits the counters, then confirms the intention. Confirmation never applies the effect.

### Boss phases

A boss phase is selected from current HP divided by maximum HP. Crossing a threshold changes the label, the passive sentence, and which actions the next plan may use. The current intention is not rerolled, and no transition damage is applied.

## Part II — Regular enemy encyclopedia

## nature

### Withered Bloom (`N01`)

- Family: nature
- Mapping: specified
- Base HP: 6. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N01.webp`
- Minor summon: yes
- Description: Withered Bloom is encountered among the spent gardens.
- Specialty, used only by the planner: Party debuffs
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `X01` Mana Drain (gate 1, target one-player): One character loses up to 2 Mana.
- `X03` Disarm (gate 2, target one-player): One character randomly discards one physical card if possible.

### Thornling (`N02`)

- Family: nature
- Mapping: proposed
- Base HP: 5. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N02.webp`
- Minor summon: yes
- Description: Thornling is encountered among the spent gardens.
- Specialty, used only by the planner: Small frequent attacks
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `A03` Double Strike (gate 2, target two-players): Deal 2 damage to two distinct characters, or fewer if necessary.

### Hollow Treant (`N03`)

- Family: nature
- Mapping: specified
- Base HP: 18. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N03.webp`
- Minor summon: no
- Description: Hollow Treant is encountered among the spent gardens.
- Specialty, used only by the planner: Ward / protection
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: protect
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `D01` Fortify (gate 1, target self): Gain 3 Ward.
- `D03` Shelter (gate 2, target one-enemy): Give another enemy 4 Ward.
- `D06` Reactive Barrier (gate 3, target self): Gain 2 Ward after first damage next round.
- `D07` Shared Protection (gate 4, target all-enemies): Give all active enemies 2 Ward.

### Briar Stalker (`N04`)

- Family: nature
- Mapping: proposed
- Base HP: 10. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N04.webp`
- Minor summon: no
- Description: Briar Stalker is encountered among the spent gardens.
- Specialty, used only by the planner: Vulnerable targets
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A04` Seeking Strike (gate 2, target lowest-player): Deal 4 damage to lowest-HP character.
- `A05` Retaliation (gate 2, target retaliator): Deal 3 damage to a character who damaged this enemy; requires attributed edit.

### Weeping Willow (`N05`)

- Family: nature
- Mapping: proposed
- Base HP: 16. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N05.webp`
- Minor summon: no
- Description: Weeping Willow is encountered among the spent gardens.
- Specialty, used only by the planner: Mana drain
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X01` Mana Drain (gate 1, target one-player): One character loses up to 2 Mana.
- `X05` Essence Theft (gate 3, target one-player): One character loses up to 2 Essence.
- `X09` Diminishing Light (gate 4, target all-players): All characters start next round with 1 fewer Mana.

### Rotcap (`N06`)

- Family: nature
- Mapping: proposed
- Base HP: 8. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N06.webp`
- Minor summon: no
- Description: Rotcap is encountered among the spent gardens.
- Specialty, used only by the planner: Healing disruption
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: cleanse, resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S05` Purification (gate 3, target one-enemy): Remove marks from one allied enemy.
- `X01` Mana Drain (gate 1, target one-player): One character loses up to 2 Mana.
- `D04` Cleanse (gate 2, target self): Remove up to 2 marks from self.

### Rootbound Knight (`N07`)

- Family: nature
- Mapping: proposed
- Base HP: 15. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N07.webp`
- Minor summon: no
- Description: Rootbound Knight is encountered among the spent gardens.
- Specialty, used only by the planner: Defense / retaliation
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: protect, damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A05` Retaliation (gate 2, target retaliator): Deal 3 damage to a character who damaged this enemy; requires attributed edit.
- `D01` Fortify (gate 1, target self): Gain 3 Ward.
- `D06` Reactive Barrier (gate 3, target self): Gain 2 Ward after first damage next round.

### Blossom Mimic (`N08`)

- Family: nature
- Mapping: proposed
- Base HP: 12. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N08.webp`
- Minor summon: no
- Description: Blossom Mimic is encountered among the spent gardens.
- Specialty, used only by the planner: Copy eligible actions
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: copy
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S06` Imitation (gate 3, target none): Repeat an eligible basic action; no recursive copies.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.

### Pale Dryad (`N09`)

- Family: nature
- Mapping: proposed
- Base HP: 14. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N09.webp`
- Minor summon: no
- Description: Pale Dryad is encountered among the spent gardens.
- Specialty, used only by the planner: Ally healing
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: heal
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S01` Mending Light (gate 1, target one-enemy): Restore 3 HP to another enemy.
- `D02` Recover (gate 1, target self): Restore 3 HP to self.
- `S08` Mass Restoration (gate 4, target all-enemies): Restore 3 HP to all active enemies.

### Heart of the Bramble (`N10`)

- Family: nature
- Mapping: proposed
- Base HP: 22. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/N10.webp`
- Minor summon: no
- Description: Heart of the Bramble is encountered among the spent gardens.
- Specialty, used only by the planner: Summon / empower
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: summon, buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S04` Summon (gate 2, target summon): Generate a minor enemy after manual confirmation.
- `S10` Grand Awakening (gate 5, target all-enemies): Other enemies gain 3 Ward and +1 next damaging action.

## crystal

### Crystal Wisp (`C01`)

- Family: crystal
- Mapping: proposed
- Base HP: 6. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C01.webp`
- Minor summon: yes
- Description: Crystal Wisp is encountered in the fractured glass.
- Specialty, used only by the planner: Mana disruption
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `X01` Mana Drain (gate 1, target one-player): One character loses up to 2 Mana.
- `X06` Arcane Tax (gate 3, target all-players): Each character's first ability next round costs +1 Mana.

### Shardling (`C02`)

- Family: crystal
- Mapping: proposed
- Base HP: 7. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C02.webp`
- Minor summon: yes
- Description: Shardling is encountered in the fractured glass.
- Specialty, used only by the planner: Magical power
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A07` Piercing Magic (gate 3, target one-player): Deal 2 damage ignoring Ward.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.

### Crystal Guardian (`C03`)

- Family: crystal
- Mapping: specified
- Base HP: 20. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C03.webp`
- Minor summon: no
- Description: Crystal Guardian is encountered in the fractured glass.
- Specialty, used only by the planner: Defense / attack
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage, protect
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.
- `D01` Fortify (gate 1, target self): Gain 3 Ward.
- `D02` Recover (gate 1, target self): Restore 3 HP to self.
- `D04` Cleanse (gate 2, target self): Remove up to 2 marks from self.
- `D07` Shared Protection (gate 4, target all-enemies): Give all active enemies 2 Ward.

### Fractured Sentinel (`C04`)

- Family: crystal
- Mapping: proposed
- Base HP: 14. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C04.webp`
- Minor summon: no
- Description: Fractured Sentinel is encountered in the fractured glass.
- Specialty, used only by the planner: Low-health escalation
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A04` Seeking Strike (gate 2, target lowest-player): Deal 4 damage to lowest-HP character.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.

### Prism Weaver (`C05`)

- Family: crystal
- Mapping: proposed
- Base HP: 12. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C05.webp`
- Minor summon: no
- Description: Prism Weaver is encountered in the fractured glass.
- Specialty, used only by the planner: Mark manipulation
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: cleanse, mark
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `D04` Cleanse (gate 2, target self): Remove up to 2 marks from self.
- `S05` Purification (gate 3, target one-enemy): Remove marks from one allied enemy.
- `X02` Exhaust (gate 2, target one-player): One character starts next round with 1 fewer AP.

### Mirror Construct (`C06`)

- Family: crystal
- Mapping: proposed
- Base HP: 13. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C06.webp`
- Minor summon: no
- Description: Mirror Construct is encountered in the fractured glass.
- Specialty, used only by the planner: Reflection
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `D10` Arcane Reflection (gate 5, target self): Next character to damage self receives 2 damage.
- `A05` Retaliation (gate 2, target retaliator): Deal 3 damage to a character who damaged this enemy; requires attributed edit.

### Amethyst Watcher (`C07`)

- Family: crystal
- Mapping: proposed
- Base HP: 11. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C07.webp`
- Minor summon: no
- Description: Amethyst Watcher is encountered in the fractured glass.
- Specialty, used only by the planner: Damage buffs
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S07` Overcharge (gate 4, target one-enemy): Ally's next damaging action gains 3 damage.

### Resonant Colossus (`C08`)

- Family: crystal
- Mapping: proposed
- Base HP: 26. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C08.webp`
- Minor summon: no
- Description: Resonant Colossus is encountered in the fractured glass.
- Specialty, used only by the planner: Charged attacks
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage, buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.
- `S07` Overcharge (gate 4, target one-enemy): Ally's next damaging action gains 3 damage.
- `D01` Fortify (gate 1, target self): Gain 3 Ward.

### Glass Revenant (`C09`)

- Family: crystal
- Mapping: proposed
- Base HP: 9. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C09.webp`
- Minor summon: no
- Description: Glass Revenant is encountered in the fractured glass.
- Specialty, used only by the planner: Escalates when weakened
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A04` Seeking Strike (gate 2, target lowest-player): Deal 4 damage to lowest-HP character.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.

### The Crystalline Eye (`C10`)

- Family: crystal
- Mapping: proposed
- Base HP: 17. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/C10.webp`
- Minor summon: no
- Description: The Crystalline Eye is encountered in the fractured glass.
- Specialty, used only by the planner: Coordination
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S09` Resonant Command (gate 5, target one-enemy): Another enemy performs one eligible extra basic action.
- `S10` Grand Awakening (gate 5, target all-enemies): Other enemies gain 3 Ward and +1 next damaging action.

## spirit

### Forgotten Spirit (`S01`)

- Family: spirit
- Mapping: specified
- Base HP: 8. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S01.webp`
- Minor summon: no
- Description: Forgotten Spirit is encountered where the halls remember.
- Specialty, used only by the planner: Physical Fading pressure
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: fadingInstruction, resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `F01` Decay (gate 1, target none): Advance physical Fading by 1.
- `F02` Cruel Choice (gate 2, target all-players): Choose +1 physical Fading or 2 damage to each character.
- `F03` Withering Demand (gate 3, target all-players): Collectively spend 5 Essence or advance Fading by 1.
- `F05` Dying Light (gate 4, target all-players): Collectively spend 6 Mana or advance Fading by 1.

### Wandering Soul (`S02`)

- Family: spirit
- Mapping: proposed
- Base HP: 6. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S02.webp`
- Minor summon: yes
- Description: Wandering Soul is encountered where the halls remember.
- Specialty, used only by the planner: Attack / support
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage, buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S03` Rally (gate 2, target two-enemies): Give up to two allies 2 Ward each.

### Silent Mourner (`S03`)

- Family: spirit
- Mapping: proposed
- Base HP: 10. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S03.webp`
- Minor summon: no
- Description: Silent Mourner is encountered where the halls remember.
- Specialty, used only by the planner: Physical discard
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X03` Disarm (gate 2, target one-player): One character randomly discards one physical card if possible.
- `X08` Memory Loss (gate 4, target one-player): One character draws 2 fewer cards next round.

### Echo of Yesterday (`S04`)

- Family: spirit
- Mapping: proposed
- Base HP: 12. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S04.webp`
- Minor summon: no
- Description: Echo of Yesterday is encountered where the halls remember.
- Specialty, used only by the planner: Repeat prior action
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: copy
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S06` Imitation (gate 3, target none): Repeat an eligible basic action; no recursive copies.

### Memory Thief (`S05`)

- Family: spirit
- Mapping: proposed
- Base HP: 11. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S05.webp`
- Minor summon: no
- Description: Memory Thief is encountered where the halls remember.
- Specialty, used only by the planner: Resource drain
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X01` Mana Drain (gate 1, target one-player): One character loses up to 2 Mana.
- `X05` Essence Theft (gate 3, target one-player): One character loses up to 2 Essence.
- `X10` Collapse (gate 5, target all-players): All lose up to 1 Essence and start next round with 1 fewer AP.

### Hollow Apparition (`S06`)

- Family: spirit
- Mapping: proposed
- Base HP: 9. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S06.webp`
- Minor summon: no
- Description: Hollow Apparition is encountered where the halls remember.
- Specialty, used only by the planner: Temporary protection
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: protect
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `D01` Fortify (gate 1, target self): Gain 3 Ward.
- `D08` Sanctuary (gate 4, target self): Prevent next instance of damage to self.

### Forgotten Scholar (`S07`)

- Family: spirit
- Mapping: specified
- Base HP: 13. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S07.webp`
- Minor summon: no
- Description: Forgotten Scholar is encountered where the halls remember.
- Specialty, used only by the planner: Heal / empower
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: heal, buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S01` Mending Light (gate 1, target one-enemy): Restore 3 HP to another enemy.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S05` Purification (gate 3, target one-enemy): Remove marks from one allied enemy.
- `S08` Mass Restoration (gate 4, target all-enemies): Restore 3 HP to all active enemies.

### The Faceless (`S08`)

- Family: spirit
- Mapping: proposed
- Base HP: 16. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S08.webp`
- Minor summon: no
- Description: The Faceless is encountered where the halls remember.
- Specialty, used only by the planner: Unpredictable intentions
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `A03` Double Strike (gate 2, target two-players): Deal 2 damage to two distinct characters, or fewer if necessary.
- `X02` Exhaust (gate 2, target one-player): One character starts next round with 1 fewer AP.

### Phantom Conductor (`S09`)

- Family: spirit
- Mapping: proposed
- Base HP: 15. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S09.webp`
- Minor summon: no
- Description: Phantom Conductor is encountered where the halls remember.
- Specialty, used only by the planner: Extra actions
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: copy
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S06` Imitation (gate 3, target none): Repeat an eligible basic action; no recursive copies.
- `S09` Resonant Command (gate 5, target one-enemy): Another enemy performs one eligible extra basic action.

### Keeper of Lost Memories (`S10`)

- Family: spirit
- Mapping: proposed
- Base HP: 23. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/S10.webp`
- Minor summon: no
- Description: Keeper of Lost Memories is encountered where the halls remember.
- Specialty, used only by the planner: Sequence manipulation
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: copy, buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S06` Imitation (gate 3, target none): Repeat an eligible basic action; no recursive copies.
- `S09` Resonant Command (gate 5, target one-enemy): Another enemy performs one eligible extra basic action.
- `S10` Grand Awakening (gate 5, target all-enemies): Other enemies gain 3 Ward and +1 next damaging action.

## royal

### Fallen Squire (`R01`)

- Family: royal
- Mapping: proposed
- Base HP: 8. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R01.webp`
- Minor summon: no
- Description: Fallen Squire is encountered beneath a faded banner.
- Specialty, used only by the planner: Basic offense
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.

### Hollow Knight (`R02`)

- Family: royal
- Mapping: proposed
- Base HP: 14. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R02.webp`
- Minor summon: no
- Description: Hollow Knight is encountered beneath a faded banner.
- Specialty, used only by the planner: Attack / defense
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage, protect
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A05` Retaliation (gate 2, target retaliator): Deal 3 damage to a character who damaged this enemy; requires attributed edit.
- `D01` Fortify (gate 1, target self): Gain 3 Ward.

### Royal Phantom (`R03`)

- Family: royal
- Mapping: proposed
- Base HP: 16. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R03.webp`
- Minor summon: no
- Description: Royal Phantom is encountered beneath a faded banner.
- Specialty, used only by the planner: Targets unprotected players
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A04` Seeking Strike (gate 2, target lowest-player): Deal 4 damage to lowest-HP character.
- `A06` Wardbreaker (gate 3, target one-player): Remove up to 3 Ward, then deal 2 damage.

### Crownless Guard (`R04`)

- Family: royal
- Mapping: proposed
- Base HP: 18. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R04.webp`
- Minor summon: no
- Description: Crownless Guard is encountered beneath a faded banner.
- Specialty, used only by the planner: Ally protection
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: protect
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `D03` Shelter (gate 2, target one-enemy): Give another enemy 4 Ward.
- `D07` Shared Protection (gate 4, target all-enemies): Give all active enemies 2 Ward.

### Forgotten Jester (`R05`)

- Family: royal
- Mapping: proposed
- Base HP: 10. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R05.webp`
- Minor summon: no
- Description: Forgotten Jester is encountered beneath a faded banner.
- Specialty, used only by the planner: Unpredictable targeting
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A03` Double Strike (gate 2, target two-players): Deal 2 damage to two distinct characters, or fewer if necessary.
- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.

### Palace Enchanter (`R06`)

- Family: royal
- Mapping: specified
- Base HP: 12. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R06.webp`
- Minor summon: no
- Description: Palace Enchanter is encountered beneath a faded banner.
- Specialty, used only by the planner: Damage amplification
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S03` Rally (gate 2, target two-enemies): Give up to two allies 2 Ward each.
- `S07` Overcharge (gate 4, target one-enemy): Ally's next damaging action gains 3 damage.
- `S10` Grand Awakening (gate 5, target all-enemies): Other enemies gain 3 Ward and +1 next damaging action.

### Withered Bishop (`R07`)

- Family: royal
- Mapping: proposed
- Base HP: 14. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R07.webp`
- Minor summon: no
- Description: Withered Bishop is encountered beneath a faded banner.
- Specialty, used only by the planner: Healing / cleansing
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: heal, cleanse
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S01` Mending Light (gate 1, target one-enemy): Restore 3 HP to another enemy.
- `S05` Purification (gate 3, target one-enemy): Remove marks from one allied enemy.
- `D04` Cleanse (gate 2, target self): Remove up to 2 marks from self.

### Golden Executioner (`R08`)

- Family: royal
- Mapping: proposed
- Base HP: 20. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R08.webp`
- Minor summon: no
- Description: Golden Executioner is encountered beneath a faded banner.
- Specialty, used only by the planner: Charged heavy attacks
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.
- `A10` Final Judgment (gate 5, target all-players): Deal 5 damage to all standing characters.

### The False Prince (`R09`)

- Family: royal
- Mapping: proposed
- Base HP: 19. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R09.webp`
- Minor summon: no
- Description: The False Prince is encountered beneath a faded banner.
- Specialty, used only by the planner: Copies royal actions
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: copy, damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S06` Imitation (gate 3, target none): Repeat an eligible basic action; no recursive copies.
- `A08` Overwhelming Force (gate 3, target one-player): Deal 6 damage to one character.

### Crown of the Forsaken (`R10`)

- Family: royal
- Mapping: proposed
- Base HP: 24. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/R10.webp`
- Minor summon: no
- Description: Crown of the Forsaken is encountered beneath a faded banner.
- Specialty, used only by the planner: Command / empower
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: buffDamage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S02` Empower (gate 2, target one-enemy): Ally's next damaging action gains 2 damage.
- `S10` Grand Awakening (gate 5, target all-enemies): Other enemies gain 3 Ward and +1 next damaging action.
- `S09` Resonant Command (gate 5, target one-enemy): Another enemy performs one eligible extra basic action.

## fading

### Fading Fragment (`F01`)

- Family: fading
- Mapping: proposed
- Base HP: 5. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F01.webp`
- Minor summon: yes
- Description: Fading Fragment is encountered at the edge of the color.
- Specialty, used only by the planner: Physical Fading pressure
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: fadingInstruction
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `F01` Decay (gate 1, target none): Advance physical Fading by 1.

### Colorless Flower (`F02`)

- Family: fading
- Mapping: proposed
- Base HP: 8. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F02.webp`
- Minor summon: no
- Description: Colorless Flower is encountered at the edge of the color.
- Specialty, used only by the planner: Removes marks
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: cleanse
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `D04` Cleanse (gate 2, target self): Remove up to 2 marks from self.
- `S05` Purification (gate 3, target one-enemy): Remove marks from one allied enemy.

### Ashen Wanderer (`F03`)

- Family: fading
- Mapping: proposed
- Base HP: 12. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F03.webp`
- Minor summon: no
- Description: Ashen Wanderer is encountered at the edge of the color.
- Specialty, used only by the planner: Resource drain
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X02` Exhaust (gate 2, target one-player): One character starts next round with 1 fewer AP.
- `X05` Essence Theft (gate 3, target one-player): One character loses up to 2 Essence.

### The Unwritten (`F04`)

- Family: fading
- Mapping: proposed
- Base HP: 10. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F04.webp`
- Minor summon: no
- Description: The Unwritten is encountered at the edge of the color.
- Specialty, used only by the planner: Draw disruption
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X03` Disarm (gate 2, target one-player): One character randomly discards one physical card if possible.
- `X08` Memory Loss (gate 4, target one-player): One character draws 2 fewer cards next round.

### Petalless One (`F05`)

- Family: fading
- Mapping: proposed
- Base HP: 14. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F05.webp`
- Minor summon: no
- Description: Petalless One is encountered at the edge of the color.
- Specialty, used only by the planner: Resource-spending pressure
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X02` Exhaust (gate 2, target one-player): One character starts next round with 1 fewer AP.
- `X05` Essence Theft (gate 3, target one-player): One character loses up to 2 Essence.
- `X10` Collapse (gate 5, target all-players): All lose up to 1 Essence and start next round with 1 fewer AP.

### Empty Vessel (`F06`)

- Family: fading
- Mapping: proposed
- Base HP: 17. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F06.webp`
- Minor summon: no
- Description: Empty Vessel is encountered at the edge of the color.
- Specialty, used only by the planner: Absorbs enemy power
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: copy, heal
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `S06` Imitation (gate 3, target none): Repeat an eligible basic action; no recursive copies.
- `D02` Recover (gate 1, target self): Restore 3 HP to self.

### The Last Whisper (`F07`)

- Family: fading
- Mapping: proposed
- Base HP: 11. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F07.webp`
- Minor summon: no
- Description: The Last Whisper is encountered at the edge of the color.
- Specialty, used only by the planner: Physical Fading choices
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: fadingInstruction
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `F01` Decay (gate 1, target none): Advance physical Fading by 1.
- `F02` Cruel Choice (gate 2, target all-players): Choose +1 physical Fading or 2 damage to each character.

### Fractured Reality (`F08`)

- Family: fading
- Mapping: proposed
- Base HP: 19. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F08.webp`
- Minor summon: no
- Description: Fractured Reality is encountered at the edge of the color.
- Specialty, used only by the planner: Temporary combat rules
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X04` Silence (gate 3, target one-player): One character cannot use innate ability next action phase.
- `X06` Arcane Tax (gate 3, target all-players): Each character's first ability next round costs +1 Mana.

### Herald of the End (`F09`)

- Family: fading
- Mapping: proposed
- Base HP: 22. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F09.webp`
- Minor summon: no
- Description: Herald of the End is encountered at the edge of the color.
- Specialty, used only by the planner: Escalating pressure
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: fadingInstruction, damage
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A02` Pulse (gate 1, target all-players): Deal 2 damage to every standing character.
- `F01` Decay (gate 1, target none): Advance physical Fading by 1.
- `F06` Approaching End (gate 5, target none): Advance physical Fading by 2.
- `A10` Final Judgment (gate 5, target all-players): Deal 5 damage to all standing characters.

### Embodiment of Silence (`F10`)

- Family: fading
- Mapping: proposed
- Base HP: 28. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: `public/art/enemies/F10.webp`
- Minor summon: no
- Description: Embodiment of Silence is encountered at the edge of the color.
- Specialty, used only by the planner: Multi-resource disruption
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: resourceDrain
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

- `A01` Strike (gate 1, target one-player): Deal 3 damage to one character.
- `X01` Mana Drain (gate 1, target one-player): One character loses up to 2 Mana.
- `X07` Severance (gate 4, target one-player): Remove all Ward from one character.
- `X09` Diminishing Light (gate 4, target all-players): All characters start next round with 1 fewer Mana.
- `X10` Collapse (gate 5, target all-players): All lose up to 1 Essence and start next round with 1 fewer AP.


## Part III — Boss encyclopedia

One adventure has one boss, chosen when the castle is created and stored on the session. Volume I uses the Hollow King. A random adventure draws once from the bosses whose difficulty, complexity, and duration gates match the settings.

## nature

### Briar Regent (`briar-regent`)

- Family: nature
- Mapping: proposed
- Base HP: 30. Starting Ward: 2. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/briar-regent.webp`. One image covers every phase.
- Appearance: A humanoid shape of braided briar, with a circlet of closed roses.
- Lore: The Regent does not fight alone. Small thorns answer the crown of vines.
- Table description, shown after the boss is revealed: A flowering ruler who shields the thicket and calls its thorns forward.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: N02
- Planner personality, not shown to players: protect, summon
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The thicket shelters its own.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D01` Fortify: Gain 3 Ward.; `S04` Summon: Generate a minor enemy after manual confirmation.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: Thorns step in for the crown.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D03` Shelter: Give another enemy 4 Ward.; `S02` Empower: Ally's next damaging action gains 2 damage.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The roses open only to cut.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A05` Retaliation: Deal 3 damage to a character who damaged this enemy; requires attributed edit.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.


### Orchard Mourner (`orchard-mourner`)

- Family: nature
- Mapping: proposed
- Base HP: 28. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/orchard-mourner.webp`. One image covers every phase.
- Appearance: A willow-tall figure with fruit-stones for eyes and sap-stained hands.
- Lore: The Mourner tends a dead orchard and asks the living to pay for every blossom.
- Table description, shown after the boss is revealed: A grieving dryad who spends the party's strength instead of striking hard.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: resourceDrain, heal
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Grief drinks mana.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X01` Mana Drain: One character loses up to 2 Mana.; `D02` Recover: Restore 3 HP to self.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The orchard mends itself slowly.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X05` Essence Theft: One character loses up to 2 Essence.; `S01` Mending Light: Restore 3 HP to another enemy.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: Nothing ripe remains.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X09` Diminishing Light: All characters start next round with 1 fewer Mana.; `D09` Reconstitution: Restore 25% maximum HP (rounding unresolved).


### Thorn Matriarch (`thorn-matriarch`)

- Family: nature
- Mapping: proposed
- Base HP: 34. Starting Ward: 4. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/thorn-matriarch.webp`. One image covers every phase.
- Appearance: A seated trunk in a gown of thorns, with a face grown shut.
- Lore: She is not a larger treant. She is the hedge that decides who may pass.
- Table description, shown after the boss is revealed: An old treant who walls the path and strikes anyone who breaks her bark.
- Difficulty eligibility: adventure difficulty 2 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: N03
- Planner personality, not shown to players: protect, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Bark takes the first blow.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D01` Fortify: Gain 3 Ward.; `D06` Reactive Barrier: Gain 2 Ward after first damage next round.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The hedge answers cuts.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A05` Retaliation: Deal 3 damage to a character who damaged this enemy; requires attributed edit.; `D07` Shared Protection: Give all active enemies 2 Ward.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The path closes.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A08` Overwhelming Force: Deal 6 damage to one character.; `D10` Arcane Reflection: Next character to damage self receives 2 damage.


### Root Choir (`root-choir`)

- Family: nature
- Mapping: proposed
- Base HP: 38. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/root-choir.webp`. One image covers every phase.
- Appearance: A ring of pale roots with a single open mouth at the center.
- Lore: The Choir is a circle, not a champion. Hurt one voice and the others close it.
- Table description, shown after the boss is revealed: Many roots speaking as one voice, mending whatever still stands.
- Difficulty eligibility: adventure difficulty 3 or higher.
- Complexity eligibility: adventure complexity 2 or higher.
- Duration eligibility: 6 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one rare treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: N09
- Planner personality, not shown to players: heal, protect
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The circle mends.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S01` Mending Light: Restore 3 HP to another enemy.; `D02` Recover: Restore 3 HP to self.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: Voices lend their bark.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S08` Mass Restoration: Restore 3 HP to all active enemies.; `D03` Shelter: Give another enemy 4 Ward.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The last voice drinks the rest.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D09` Reconstitution: Restore 25% maximum HP (rounding unresolved).; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.


### Bloom That Remembers (`bloom-that-remembers`)

- Family: nature
- Mapping: proposed
- Base HP: 42. Starting Ward: 3. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/bloom-that-remembers.webp`. One image covers every phase.
- Appearance: A huge pale flower whose petals rearrange into other creatures' shapes.
- Lore: It learned the castle by watching other enemies, not by growing larger.
- Table description, shown after the boss is revealed: A mimic blossom that repeats what the room has already done.
- Difficulty eligibility: adventure difficulty 4 or higher.
- Complexity eligibility: adventure complexity 3 or higher.
- Duration eligibility: 10 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one epic treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: copy, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: It studies the room.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: It repeats a simpler blow.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S09` Resonant Command: Another enemy performs one eligible extra basic action.; `A04` Seeking Strike: Deal 4 damage to lowest-HP character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: It remembers only the cut.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.


### Green Eclipse (`green-eclipse`)

- Family: nature
- Mapping: proposed
- Base HP: 48. Starting Ward: 6. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/green-eclipse.webp`. One image covers every phase.
- Appearance: A canopy of black-green leaves with a dim sun caught in the branches.
- Lore: The Eclipse is the garden deciding the castle should end in leaves.
- Table description, shown after the boss is revealed: A living canopy that calls a court of vines and then darkens the hall.
- Difficulty eligibility: adventure difficulty 5 or higher.
- Complexity eligibility: adventure complexity 4 or higher.
- Duration eligibility: 15 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one legendary treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: N10
- Planner personality, not shown to players: summon, buffDamage, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The canopy calls.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S04` Summon: Generate a minor enemy after manual confirmation.; `S02` Empower: Ally's next damaging action gains 2 damage.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The court strikes together.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S07` Overcharge: Ally's next damaging action gains 3 damage.; `A08` Overwhelming Force: Deal 6 damage to one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The sun goes out.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.


## crystal

### Prism Saint (`prism-saint`)

- Family: crystal
- Mapping: proposed
- Base HP: 32. Starting Ward: 3. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/prism-saint.webp`. One image covers every phase.
- Appearance: A kneeling figure of clear crystal, halo cracked into colored shards.
- Lore: Pilgrims carved the saint to guard a chapel. The chapel is gone. The guard remains.
- Table description, shown after the boss is revealed: A glass saint who shelters the room and answers with a clean strike.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: protect, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The halo holds.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D01` Fortify: Gain 3 Ward.; `D02` Recover: Restore 3 HP to self.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: Light finds a seam.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A08` Overwhelming Force: Deal 6 damage to one character.; `D08` Sanctuary: Prevent next instance of damage to self.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The saint stands up.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A07` Piercing Magic: Deal 2 damage ignoring Ward.; `D10` Arcane Reflection: Next character to damage self receives 2 damage.


### Glass Confessor (`glass-confessor`)

- Family: crystal
- Mapping: proposed
- Base HP: 27. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/glass-confessor.webp`. One image covers every phase.
- Appearance: A narrow mirror with a mouth behind the glass and no body below it.
- Lore: Confession here is a toll. Every secret costs a little magic.
- Table description, shown after the boss is revealed: A whispering prism that taxes spells and spends the party's mana.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: resourceDrain
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Speech costs mana.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X01` Mana Drain: One character loses up to 2 Mana.; `X06` Arcane Tax: Each character's first ability next round costs +1 Mana.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The toll rises.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X05` Essence Theft: One character loses up to 2 Essence.; `X07` Severance: Remove all Ward from one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The mirror keeps the rest.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X09` Diminishing Light: All characters start next round with 1 fewer Mana.; `X10` Collapse: All lose up to 1 Essence and start next round with 1 fewer AP.


### Shard Sovereign (`shard-sovereign`)

- Family: crystal
- Mapping: proposed
- Base HP: 36. Starting Ward: 4. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/shard-sovereign.webp`. One image covers every phase.
- Appearance: A crown of floating shards above an empty glass gown.
- Lore: The Sovereign never stands in front. The guardian is the throne.
- Table description, shown after the boss is revealed: A monarch of broken glass who fights behind a guardian of the same crystal.
- Difficulty eligibility: adventure difficulty 2 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: C03
- Planner personality, not shown to players: protect, buffDamage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The guardian is the throne.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D03` Shelter: Give another enemy 4 Ward.; `S02` Empower: Ally's next damaging action gains 2 damage.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: Shards sharpen an ally.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S07` Overcharge: Ally's next damaging action gains 3 damage.; `D07` Shared Protection: Give all active enemies 2 Ward.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The crown falls forward.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A08` Overwhelming Force: Deal 6 damage to one character.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.


### Resonant Tyrant (`resonant-tyrant`)

- Family: crystal
- Mapping: proposed
- Base HP: 40. Starting Ward: 2. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/resonant-tyrant.webp`. One image covers every phase.
- Appearance: A faceted torso like a struck bell, with cracks that glow when it rings.
- Lore: The Tyrant does not sing. It makes every other strike louder.
- Table description, shown after the boss is revealed: A bell-bodied colossus that charges the room's next blow.
- Difficulty eligibility: adventure difficulty 3 or higher.
- Complexity eligibility: adventure complexity 2 or higher.
- Duration eligibility: 6 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one rare treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: buffDamage, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The bell is quiet.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S02` Empower: Ally's next damaging action gains 2 damage.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The next blow rings.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S07` Overcharge: Ally's next damaging action gains 3 damage.; `A08` Overwhelming Force: Deal 6 damage to one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The note breaks.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.


### Mirror Cathedral (`mirror-cathedral`)

- Family: crystal
- Mapping: proposed
- Base HP: 44. Starting Ward: 5. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/mirror-cathedral.webp`. One image covers every phase.
- Appearance: A small cathedral of mirrors on four glass legs, windows lit from inside.
- Lore: It is a place that learned to move. Reflections do the fighting.
- Table description, shown after the boss is revealed: A walking chapel of mirrors that copies a blow and returns the next one.
- Difficulty eligibility: adventure difficulty 4 or higher.
- Complexity eligibility: adventure complexity 3 or higher.
- Duration eligibility: 10 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one epic treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: copy, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Windows watch.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: A reflection repeats.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D10` Arcane Reflection: Next character to damage self receives 2 damage.; `S09` Resonant Command: Another enemy performs one eligible extra basic action.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: Every window breaks outward.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A09` Arcane Barrage: Deal 2 damage to up to three distinct characters.; `A08` Overwhelming Force: Deal 6 damage to one character.


### Unbroken Lens (`unbroken-lens`)

- Family: crystal
- Mapping: proposed
- Base HP: 50. Starting Ward: 6. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/unbroken-lens.webp`. One image covers every phase.
- Appearance: An enormous violet lens in a ring of gold wire, hovering without a body.
- Lore: The Lens does not blink. It chooses which ally strikes, then strikes itself.
- Table description, shown after the boss is revealed: A single vast eye of crystal that aims the whole room.
- Difficulty eligibility: adventure difficulty 5 or higher.
- Complexity eligibility: adventure complexity 4 or higher.
- Duration eligibility: 15 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one legendary treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: C10
- Planner personality, not shown to players: buffDamage, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The eye assigns a target.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S02` Empower: Ally's next damaging action gains 2 damage.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The room strikes as told.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S07` Overcharge: Ally's next damaging action gains 3 damage.; `A09` Arcane Barrage: Deal 2 damage to up to three distinct characters.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The lens focuses to a point.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `A08` Overwhelming Force: Deal 6 damage to one character.


## spirit

### Lantern Widow (`lantern-widow`)

- Family: spirit
- Mapping: proposed
- Base HP: 26. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/lantern-widow.webp`. One image covers every phase.
- Appearance: A veiled spirit holding a dark lantern, hems fading into the floor.
- Lore: She carries a lantern that has no flame, only a instruction for the tracker.
- Table description, shown after the boss is revealed: A mourning light that asks the table to advance the physical Fading tracker.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: fadingInstruction
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The lantern is only a instruction.
- Actions: `A02` Pulse: Deal 2 damage to every standing character.; `F01` Decay: Advance physical Fading by 1.; `A01` Strike: Deal 3 damage to one character.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The choice is cruel.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F02` Cruel Choice: Choose +1 physical Fading or 2 damage to each character.; `F03` Withering Demand: Collectively spend 5 Essence or advance Fading by 1.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The light asks for more.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F06` Approaching End: Advance physical Fading by 2.; `X05` Essence Theft: One character loses up to 2 Essence.


### Choir of One (`choir-of-one`)

- Family: spirit
- Mapping: proposed
- Base HP: 29. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/choir-of-one.webp`. One image covers every phase.
- Appearance: A single pale figure whose shadow splits into a row of singers.
- Lore: The Choir of One refuses to be a soldier. It is the room's physician.
- Table description, shown after the boss is revealed: One spirit wearing many voices, spent on mending other enemies.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: S02
- Planner personality, not shown to players: heal
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Voices mend.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S01` Mending Light: Restore 3 HP to another enemy.; `D02` Recover: Restore 3 HP to self.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The choir steadies its allies.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S08` Mass Restoration: Restore 3 HP to all active enemies.; `S05` Purification: Remove marks from one allied enemy.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The last voice keeps itself.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D09` Reconstitution: Restore 25% maximum HP (rounding unresolved).; `S01` Mending Light: Restore 3 HP to another enemy.


### Archivist Wraith (`archivist-wraith`)

- Family: spirit
- Mapping: proposed
- Base HP: 33. Starting Ward: 1. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/archivist-wraith.webp`. One image covers every phase.
- Appearance: A hollow robe stuffed with loose pages, spectacles floating where a face was.
- Lore: It files blows the way it once filed books. Nothing new, only copies.
- Table description, shown after the boss is revealed: A librarian's ghost that repeats an earlier action and hides behind a scholar.
- Difficulty eligibility: adventure difficulty 2 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: S07
- Planner personality, not shown to players: copy, buffDamage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Pages record the room.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.; `S02` Empower: Ally's next damaging action gains 2 damage.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: A simpler action is copied.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S09` Resonant Command: Another enemy performs one eligible extra basic action.; `D04` Cleanse: Remove up to 2 marks from self.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The index closes.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A04` Seeking Strike: Deal 4 damage to lowest-HP character.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.


### Quiet Procession (`quiet-procession`)

- Family: spirit
- Mapping: proposed
- Base HP: 37. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/quiet-procession.webp`. One image covers every phase.
- Appearance: Six translucent mourners sharing one pair of feet.
- Lore: The Procession does not hate the party. It subtracts them, one resource at a time.
- Table description, shown after the boss is revealed: A walking funeral that empties hands, mana, and the next draw.
- Difficulty eligibility: adventure difficulty 3 or higher.
- Complexity eligibility: adventure complexity 2 or higher.
- Duration eligibility: 6 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one rare treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: resourceDrain
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The line takes mana.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X01` Mana Drain: One character loses up to 2 Mana.; `X03` Disarm: One character randomly discards one physical card if possible.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The line takes the next draw.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X08` Memory Loss: One character draws 2 fewer cards next round.; `X05` Essence Theft: One character loses up to 2 Essence.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The line takes what is left.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X10` Collapse: All lose up to 1 Essence and start next round with 1 fewer AP.; `X07` Severance: Remove all Ward from one character.


### Memory Crown (`memory-crown`)

- Family: spirit
- Mapping: proposed
- Base HP: 41. Starting Ward: 2. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/memory-crown.webp`. One image covers every phase.
- Appearance: A silver circlet hanging in the air, with pale hands rising under it.
- Lore: The Crown is a conductor. The dead do the striking.
- Table description, shown after the boss is revealed: A crown worn by nobody, directing the remembered dead.
- Difficulty eligibility: adventure difficulty 4 or higher.
- Complexity eligibility: adventure complexity 3 or higher.
- Duration eligibility: 10 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one epic treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: S10
- Planner personality, not shown to players: buffDamage, copy
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The crown points.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S02` Empower: Ally's next damaging action gains 2 damage.; `S09` Resonant Command: Another enemy performs one eligible extra basic action.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: An ally repeats a basic action.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S07` Overcharge: Ally's next damaging action gains 3 damage.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The crown remembers a heavier blow.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.


### The Unforgotten (`the-unforgotten`)

- Family: spirit
- Mapping: proposed
- Base HP: 46. Starting Ward: 3. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/the-unforgotten.webp`. One image covers every phase.
- Appearance: A person-shaped tear in the air, edges embroidered with names.
- Lore: Being remembered is how it stays. The tracker is the price of that memory.
- Table description, shown after the boss is revealed: A spirit that refuses to leave and pushes the physical Fading tracker as it frays.
- Difficulty eligibility: adventure difficulty 5 or higher.
- Complexity eligibility: adventure complexity 4 or higher.
- Duration eligibility: 15 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one legendary treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: fadingInstruction, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Names hold it here.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F01` Decay: Advance physical Fading by 1.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: It offers a cruel bargain.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F03` Withering Demand: Collectively spend 5 Essence or advance Fading by 1.; `A08` Overwhelming Force: Deal 6 damage to one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The names burn away.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F06` Approaching End: Advance physical Fading by 2.; `A10` Final Judgment: Deal 5 damage to all standing characters.


## royal

### Hollow King (`hollow-king`)

- Family: royal
- Mapping: specified
- Base HP: 36. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/hollow-king.webp`. One image covers every phase.
- Appearance: A tall royal silhouette in a cracked crown, with no face inside the gold.
- Lore: Volume I places the Hollow King in the final chamber. The crown is empty, and the hall still answers it.
- Table description, shown after the boss is revealed: A crowned absence on the final throne.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Volume I uses this boss.
- Random pool: yes
- Treasure eligibility: one legendary treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: damage, buffDamage, fadingInstruction
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The crown still answers.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A02` Pulse: Deal 2 damage to every standing character.; `S02` Empower: Ally's next damaging action gains 2 damage.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The hall grows quiet.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A08` Overwhelming Force: Deal 6 damage to one character.; `F01` Decay: Advance physical Fading by 1.; `S07` Overcharge: Ally's next damaging action gains 3 damage.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: Silence takes the throne.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `F06` Approaching End: Advance physical Fading by 2.; `X10` Collapse: All lose up to 1 Essence and start next round with 1 fewer AP.


### Banner Without a Lord (`banner-without-a-lord`)

- Family: royal
- Mapping: proposed
- Base HP: 31. Starting Ward: 3. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/banner-without-a-lord.webp`. One image covers every phase.
- Appearance: A tattered royal banner upright with no pole, a guard's shadow beneath it.
- Lore: The banner outlived the oath. The guard still believes the cloth.
- Table description, shown after the boss is revealed: A standard that still commands a guard, though no lord holds it.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: R04
- Planner personality, not shown to players: protect
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The cloth covers an ally.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D03` Shelter: Give another enemy 4 Ward.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The guard shares the wall.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D07` Shared Protection: Give all active enemies 2 Ward.; `A05` Retaliation: Deal 3 damage to a character who damaged this enemy; requires attributed edit.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The banner falls like a blade.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A08` Overwhelming Force: Deal 6 damage to one character.; `D10` Arcane Reflection: Next character to damage self receives 2 damage.


### Gilded Silence (`gilded-silence`)

- Family: royal
- Mapping: proposed
- Base HP: 34. Starting Ward: 1. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/gilded-silence.webp`. One image covers every phase.
- Appearance: A gilt mask with stitched lips, floating above an empty collar of office.
- Lore: Silence is the spell. The room becomes louder because of it.
- Table description, shown after the boss is revealed: A court enchanter who never speaks and makes every other blow heavier.
- Difficulty eligibility: adventure difficulty 2 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: R06
- Planner personality, not shown to players: buffDamage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The mask listens.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S02` Empower: Ally's next damaging action gains 2 damage.; `D02` Recover: Restore 3 HP to self.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The next blow is heavier.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S07` Overcharge: Ally's next damaging action gains 3 damage.; `S03` Rally: Give up to two allies 2 Ward each.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: Silence breaks into force.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.; `A08` Overwhelming Force: Deal 6 damage to one character.


### Execution Bell (`execution-bell`)

- Family: royal
- Mapping: proposed
- Base HP: 39. Starting Ward: 2. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/execution-bell.webp`. One image covers every phase.
- Appearance: A black-iron bell with a golden clapper shaped like an axe.
- Lore: The bell does not judge guilt. It judges who is already hurt.
- Table description, shown after the boss is revealed: A headsman's bell that seeks the most wounded character.
- Difficulty eligibility: adventure difficulty 3 or higher.
- Complexity eligibility: adventure complexity 2 or higher.
- Duration eligibility: 6 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one rare treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The bell is still.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A02` Pulse: Deal 2 damage to every standing character.; `D01` Fortify: Gain 3 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: It finds the lowest life.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A04` Seeking Strike: Deal 4 damage to lowest-HP character.; `A08` Overwhelming Force: Deal 6 damage to one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The last note is for everyone.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `A06` Wardbreaker: Remove up to 3 Ward, then deal 2 damage.


### Court of Ash (`court-of-ash`)

- Family: royal
- Mapping: proposed
- Base HP: 43. Starting Ward: 3. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/court-of-ash.webp`. One image covers every phase.
- Appearance: Five charred chairs in a circle, each holding a gray crown of soot.
- Lore: Ash cannot invent. It can only repeat the last legal blow.
- Table description, shown after the boss is revealed: The remains of a court that imitates whatever violence it just saw.
- Difficulty eligibility: adventure difficulty 4 or higher.
- Complexity eligibility: adventure complexity 3 or higher.
- Duration eligibility: 10 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one epic treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: copy, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The court observes.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.; `D04` Cleanse: Remove up to 2 marks from self.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: Ash repeats a basic action.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S09` Resonant Command: Another enemy performs one eligible extra basic action.; `A05` Retaliation: Deal 3 damage to a character who damaged this enemy; requires attributed edit.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The chairs collapse inward.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A09` Arcane Barrage: Deal 2 damage to up to three distinct characters.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.


### Last Coronation (`last-coronation`)

- Family: royal
- Mapping: proposed
- Base HP: 52. Starting Ward: 5. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/last-coronation.webp`. One image covers every phase.
- Appearance: A cathedral aisle of floating crowns, ending in an empty throne of gold leaf.
- Lore: The rite finishes even if the heir is missing. The crown lands on the weapon.
- Table description, shown after the boss is revealed: A coronation with no heir, crowning every enemy in the room and then the blade.
- Difficulty eligibility: adventure difficulty 5 or higher.
- Complexity eligibility: adventure complexity 4 or higher.
- Duration eligibility: 15 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one legendary treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: R10
- Planner personality, not shown to players: buffDamage, protect, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Crowns are offered.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S02` Empower: Ally's next damaging action gains 2 damage.; `D07` Shared Protection: Give all active enemies 2 Ward.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The room is anointed.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S10` Grand Awakening: Other enemies gain 3 Ward and +1 next damaging action.; `A08` Overwhelming Force: Deal 6 damage to one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The throne takes the last crown.
- Actions: `A01` Strike: Deal 3 damage to one character.; `A10` Final Judgment: Deal 5 damage to all standing characters.; `F06` Approaching End: Advance physical Fading by 2.


## fading

### Pale Threshold (`pale-threshold`)

- Family: fading
- Mapping: proposed
- Base HP: 24. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/pale-threshold.webp`. One image covers every phase.
- Appearance: A white doorframe standing without a wall, darkness only inside the frame.
- Lore: Crossing it is not movement. The tracker is the toll.
- Table description, shown after the boss is revealed: A doorway that is also a creature, asking the table to move the Fading tracker.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: fadingInstruction
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The frame is a toll.
- Actions: `A02` Pulse: Deal 2 damage to every standing character.; `F01` Decay: Advance physical Fading by 1.; `A01` Strike: Deal 3 damage to one character.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The toll can be paid in pain.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F02` Cruel Choice: Choose +1 physical Fading or 2 damage to each character.; `X02` Exhaust: One character starts next round with 1 fewer AP.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The frame asks twice.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F05` Dying Light: Collectively spend 6 Mana or advance Fading by 1.; `F06` Approaching End: Advance physical Fading by 2.


### Color Eater (`color-eater`)

- Family: fading
- Mapping: proposed
- Base HP: 30. Starting Ward: 0. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/color-eater.webp`. One image covers every phase.
- Appearance: A moth the size of a cloak, wings the color of washed paper.
- Lore: It does not grow stronger. It makes the room plainer.
- Table description, shown after the boss is revealed: A pale moth-thing that strips marks and then the mana that made them.
- Difficulty eligibility: adventure difficulty 1 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: cleanse, resourceDrain
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Color lifts off.
- Actions: `A01` Strike: Deal 3 damage to one character.; `D04` Cleanse: Remove up to 2 marks from self.; `S05` Purification: Remove marks from one allied enemy.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: Marks are eaten.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X01` Mana Drain: One character loses up to 2 Mana.; `D04` Cleanse: Remove up to 2 marks from self.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: What remains is spent.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X05` Essence Theft: One character loses up to 2 Essence.; `X07` Severance: Remove all Ward from one character.


### Margin Walker (`margin-walker`)

- Family: fading
- Mapping: proposed
- Base HP: 35. Starting Ward: 1. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/margin-walker.webp`. One image covers every phase.
- Appearance: A thin person drawn only in outline, one foot always off the floor.
- Lore: The Walker is the margin, not a soldier who wandered into it.
- Table description, shown after the boss is revealed: A figure that lives in the blank edge of the page and taxes every resource.
- Difficulty eligibility: adventure difficulty 2 or higher.
- Complexity eligibility: adventure complexity 1 or higher.
- Duration eligibility: 4 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one common treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: resourceDrain
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The margin takes a little.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X01` Mana Drain: One character loses up to 2 Mana.; `X02` Exhaust: One character starts next round with 1 fewer AP.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The next round starts poorer.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X06` Arcane Tax: Each character's first ability next round costs +1 Mana.; `X08` Memory Loss: One character draws 2 fewer cards next round.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The outline fills with nothing.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X10` Collapse: All lose up to 1 Essence and start next round with 1 fewer AP.; `X09` Diminishing Light: All characters start next round with 1 fewer Mana.


### Unwritten Queen (`unwritten-queen`)

- Family: fading
- Mapping: proposed
- Base HP: 40. Starting Ward: 2. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/unwritten-queen.webp`. One image covers every phase.
- Appearance: A royal gown with a blank oval where the portrait should be.
- Lore: She cannot be remembered, so she borrows the last thing the room did.
- Table description, shown after the boss is revealed: A queen with no written name, copying blows because she has no chronicle of her own.
- Difficulty eligibility: adventure difficulty 3 or higher.
- Complexity eligibility: adventure complexity 2 or higher.
- Duration eligibility: 6 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one rare treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: F06
- Planner personality, not shown to players: copy, resourceDrain
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The portrait is blank.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S06` Imitation: Repeat an eligible basic action; no recursive copies.; `X03` Disarm: One character randomly discards one physical card if possible.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: She borrows a basic action.
- Actions: `A01` Strike: Deal 3 damage to one character.; `S09` Resonant Command: Another enemy performs one eligible extra basic action.; `X05` Essence Theft: One character loses up to 2 Essence.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The gown empties the room.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X10` Collapse: All lose up to 1 Essence and start next round with 1 fewer AP.; `A08` Overwhelming Force: Deal 6 damage to one character.


### Second Dusk (`second-dusk`)

- Family: fading
- Mapping: proposed
- Base HP: 45. Starting Ward: 3. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/second-dusk.webp`. One image covers every phase.
- Appearance: A low red sun held in gray hands, light that does not reach the floor.
- Lore: The first dusk belongs to the sky. This one belongs to the castle.
- Table description, shown after the boss is revealed: A second sunset inside the castle that both wounds and advances the Fading tracker.
- Difficulty eligibility: adventure difficulty 4 or higher.
- Complexity eligibility: adventure complexity 3 or higher.
- Duration eligibility: 10 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one epic treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: none
- Planner personality, not shown to players: fadingInstruction, damage
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: Dusk is a warning.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F01` Decay: Advance physical Fading by 1.; `A02` Pulse: Deal 2 damage to every standing character.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: The sun offers a bargain.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F02` Cruel Choice: Choose +1 physical Fading or 2 damage to each character.; `A08` Overwhelming Force: Deal 6 damage to one character.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The sun touches everyone.
- Actions: `A01` Strike: Deal 3 damage to one character.; `F06` Approaching End: Advance physical Fading by 2.; `A10` Final Judgment: Deal 5 damage to all standing characters.


### Still Garden (`still-garden`)

- Family: fading
- Mapping: proposed
- Base HP: 54. Starting Ward: 4. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: `public/art/bosses/still-garden.webp`. One image covers every phase.
- Appearance: A formal garden in grayscale, paths intact, every petal transparent.
- Lore: This is not a stronger flower. It is the place after the flowers.
- Table description, shown after the boss is revealed: A garden where color has already left, draining every resource the party still holds.
- Difficulty eligibility: adventure difficulty 5 or higher.
- Complexity eligibility: adventure complexity 4 or higher.
- Duration eligibility: 15 rooms or more.
- Story volume: Not assigned to a story volume.
- Random pool: yes
- Treasure eligibility: one legendary treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.
- Supporting enemies: F10
- Planner personality, not shown to players: resourceDrain, fadingInstruction
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

#### Above two thirds

- Condition: While HP divided by maximum HP is above 0.66.
- Passive shown to the table: The beds are empty.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X01` Mana Drain: One character loses up to 2 Mana.; `F01` Decay: Advance physical Fading by 1.

#### From one third through two thirds

- Condition: While HP divided by maximum HP is above 0.33 and no longer above 0.66.
- Passive shown to the table: What you carry thins.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X09` Diminishing Light: All characters start next round with 1 fewer Mana.; `X05` Essence Theft: One character loses up to 2 Essence.

#### At or below one third

- Condition: While HP divided by maximum HP is above -1 and no longer above 0.33.
- Passive shown to the table: The garden asks the tracker to move.
- Actions: `A01` Strike: Deal 3 damage to one character.; `X10` Collapse: All lose up to 1 Essence and start next round with 1 fewer AP.; `F06` Approaching End: Advance physical Fading by 2.



## Part IV — Enemy action reference

### Strike (`A01`)

- Instruction: Deal 3 damage to one character.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Withered Bloom, Thornling, Hollow Treant, Briar Stalker, Weeping Willow, Rotcap, Rootbound Knight, Blossom Mimic, Pale Dryad, Heart of the Bramble, Shardling, Crystal Guardian, Fractured Sentinel, Prism Weaver, Mirror Construct, Amethyst Watcher, Resonant Colossus, Glass Revenant, The Crystalline Eye, Wandering Soul, Silent Mourner, Echo of Yesterday, Memory Thief, Forgotten Scholar, The Faceless, Phantom Conductor, Keeper of Lost Memories, Fallen Squire, Hollow Knight, Royal Phantom, Crownless Guard, Forgotten Jester, Palace Enchanter, Withered Bishop, Golden Executioner, The False Prince, Crown of the Forsaken, Colorless Flower, Ashen Wanderer, The Unwritten, Petalless One, Empty Vessel, Fractured Reality, Embodiment of Silence, Hollow King, Briar Regent, Orchard Mourner, Thorn Matriarch, Root Choir, Bloom That Remembers, Green Eclipse, Prism Saint, Glass Confessor, Shard Sovereign, Resonant Tyrant, Mirror Cathedral, Unbroken Lens, Lantern Widow, Choir of One, Archivist Wraith, Quiet Procession, Memory Crown, The Unforgotten, Banner Without a Lord, Gilded Silence, Execution Bell, Court of Ash, Last Coronation, Pale Threshold, Color Eater, Margin Walker, Unwritten Queen, Second Dusk, Still Garden

### Pulse (`A02`)

- Instruction: Deal 2 damage to every standing character.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-players
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Withered Bloom, Thornling, Blossom Mimic, Crystal Wisp, Crystal Guardian, Forgotten Spirit, Wandering Soul, Hollow Apparition, The Faceless, Fallen Squire, Forgotten Jester, Fading Fragment, The Last Whisper, Herald of the End, Hollow King, Lantern Widow, Execution Bell, Pale Threshold, Second Dusk

### Double Strike (`A03`)

- Instruction: Deal 2 damage to two distinct characters, or fewer if necessary.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: two-players
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Thornling, The Faceless, Forgotten Jester

### Seeking Strike (`A04`)

- Instruction: Deal 4 damage to lowest-HP character.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: lowest-player
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Briar Stalker, Fractured Sentinel, Glass Revenant, Royal Phantom, Bloom That Remembers, Archivist Wraith, Execution Bell

### Retaliation (`A05`)

- Instruction: Deal 3 damage to a character who damaged this enemy; requires attributed edit.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: retaliator
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Briar Stalker, Rootbound Knight, Mirror Construct, Hollow Knight, Briar Regent, Thorn Matriarch, Banner Without a Lord, Court of Ash

### Wardbreaker (`A06`)

- Instruction: Remove up to 3 Ward, then deal 2 damage.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Royal Phantom, Execution Bell

### Piercing Magic (`A07`)

- Instruction: Deal 2 damage ignoring Ward.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Shardling, Prism Saint

### Overwhelming Force (`A08`)

- Instruction: Deal 6 damage to one character.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Shardling, Crystal Guardian, Fractured Sentinel, Resonant Colossus, Glass Revenant, Golden Executioner, The False Prince, Hollow King, Thorn Matriarch, Green Eclipse, Prism Saint, Shard Sovereign, Resonant Tyrant, Mirror Cathedral, Unbroken Lens, The Unforgotten, Banner Without a Lord, Gilded Silence, Execution Bell, Last Coronation, Unwritten Queen, Second Dusk

### Arcane Barrage (`A09`)

- Instruction: Deal 2 damage to up to three distinct characters.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: three-players
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Mirror Cathedral, Unbroken Lens, Court of Ash

### Final Judgment (`A10`)

- Instruction: Deal 5 damage to all standing characters.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-players
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: damage
- Used by: Golden Executioner, Herald of the End, Hollow King, Bloom That Remembers, Green Eclipse, Resonant Tyrant, Unbroken Lens, Memory Crown, The Unforgotten, Execution Bell, Last Coronation, Second Dusk

### Fortify (`D01`)

- Instruction: Gain 3 Ward.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: protect
- Used by: Hollow Treant, Rootbound Knight, Crystal Guardian, Resonant Colossus, Hollow Apparition, Hollow Knight, Hollow King, Briar Regent, Thorn Matriarch, Bloom That Remembers, Prism Saint, Resonant Tyrant, Mirror Cathedral, The Unforgotten, Banner Without a Lord, Execution Bell

### Recover (`D02`)

- Instruction: Restore 3 HP to self.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: heal
- Used by: Pale Dryad, Crystal Guardian, Empty Vessel, Orchard Mourner, Root Choir, Prism Saint, Choir of One, Gilded Silence

### Shelter (`D03`)

- Instruction: Give another enemy 4 Ward.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-enemy, and another active enemy must be present
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: protect
- Used by: Hollow Treant, Crownless Guard, Briar Regent, Root Choir, Shard Sovereign, Banner Without a Lord

### Cleanse (`D04`)

- Instruction: Remove up to 2 marks from self.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: cleanse
- Used by: Rotcap, Crystal Guardian, Prism Weaver, Withered Bishop, Colorless Flower, Archivist Wraith, Court of Ash, Color Eater

### Regeneration (`D05`)

- Instruction: Restore 2 HP at end of next two enemy phases.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: End of the next two enemy phases
- Tags used by the planner: heal
- Used by: none

### Reactive Barrier (`D06`)

- Instruction: Gain 2 Ward after first damage next round.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next round
- Tags used by the planner: protect
- Used by: Hollow Treant, Rootbound Knight, Thorn Matriarch

### Shared Protection (`D07`)

- Instruction: Give all active enemies 2 Ward.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-enemies, and another active enemy must be present
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: protect
- Used by: Hollow Treant, Crystal Guardian, Crownless Guard, Thorn Matriarch, Shard Sovereign, Banner Without a Lord, Last Coronation

### Sanctuary (`D08`)

- Instruction: Prevent next instance of damage to self.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next instance of damage
- Tags used by the planner: protect
- Used by: Hollow Apparition, Prism Saint

### Reconstitution (`D09`)

- Instruction: Restore 25% maximum HP (rounding unresolved).
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: heal
- Used by: Orchard Mourner, Root Choir, Choir of One

### Arcane Reflection (`D10`)

- Instruction: Next character to damage self receives 2 damage.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: self
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next character who damages this enemy
- Tags used by the planner: damage
- Used by: Mirror Construct, Thorn Matriarch, Prism Saint, Mirror Cathedral, Banner Without a Lord

### Mending Light (`S01`)

- Instruction: Restore 3 HP to another enemy.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-enemy, and another active enemy must be present
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: heal
- Used by: Pale Dryad, Forgotten Scholar, Withered Bishop, Orchard Mourner, Root Choir, Choir of One

### Empower (`S02`)

- Instruction: Ally's next damaging action gains 2 damage.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-enemy, and another active enemy must be present
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: buffDamage
- Used by: Heart of the Bramble, Amethyst Watcher, The Crystalline Eye, Wandering Soul, Forgotten Scholar, Palace Enchanter, Crown of the Forsaken, Hollow King, Briar Regent, Green Eclipse, Shard Sovereign, Resonant Tyrant, Unbroken Lens, Archivist Wraith, Memory Crown, Gilded Silence, Last Coronation

### Rally (`S03`)

- Instruction: Give up to two allies 2 Ward each.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: two-enemies, and another active enemy must be present
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: protect
- Used by: Wandering Soul, Palace Enchanter, Gilded Silence

### Summon (`S04`)

- Instruction: Generate a minor enemy after manual confirmation.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: summon
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: summon
- Used by: Heart of the Bramble, Briar Regent, Green Eclipse

### Purification (`S05`)

- Instruction: Remove marks from one allied enemy.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-enemy, and another active enemy must be present
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: cleanse
- Used by: Rotcap, Prism Weaver, Forgotten Scholar, Withered Bishop, Colorless Flower, Choir of One, Color Eater

### Imitation (`S06`)

- Instruction: Repeat an eligible basic action; no recursive copies.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: none
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: copy
- Used by: Blossom Mimic, Echo of Yesterday, Phantom Conductor, Keeper of Lost Memories, The False Prince, Empty Vessel, Bloom That Remembers, Mirror Cathedral, Archivist Wraith, Memory Crown, Court of Ash, Unwritten Queen

### Overcharge (`S07`)

- Instruction: Ally's next damaging action gains 3 damage.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-enemy, and another active enemy must be present
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: buffDamage
- Used by: Amethyst Watcher, Resonant Colossus, Palace Enchanter, Hollow King, Green Eclipse, Shard Sovereign, Resonant Tyrant, Unbroken Lens, Memory Crown, Gilded Silence

### Mass Restoration (`S08`)

- Instruction: Restore 3 HP to all active enemies.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-enemies, and another active enemy must be present
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: heal
- Used by: Pale Dryad, Forgotten Scholar, Root Choir, Choir of One

### Resonant Command (`S09`)

- Instruction: Another enemy performs one eligible extra basic action.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-enemy, and another active enemy must be present
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: copy
- Used by: The Crystalline Eye, Phantom Conductor, Keeper of Lost Memories, Crown of the Forsaken, Bloom That Remembers, Mirror Cathedral, Archivist Wraith, Memory Crown, Court of Ash, Unwritten Queen

### Grand Awakening (`S10`)

- Instruction: Other enemies gain 3 Ward and +1 next damaging action.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-enemies, and another active enemy must be present
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: buffDamage, protect
- Used by: Heart of the Bramble, The Crystalline Eye, Keeper of Lost Memories, Palace Enchanter, Crown of the Forsaken, Briar Regent, Root Choir, Green Eclipse, Shard Sovereign, Resonant Tyrant, Unbroken Lens, Memory Crown, Gilded Silence, Last Coronation

### Mana Drain (`X01`)

- Instruction: One character loses up to 2 Mana.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: resourceDrain
- Used by: Withered Bloom, Weeping Willow, Rotcap, Crystal Wisp, Memory Thief, Embodiment of Silence, Orchard Mourner, Glass Confessor, Quiet Procession, Color Eater, Margin Walker, Still Garden

### Exhaust (`X02`)

- Instruction: One character starts next round with 1 fewer AP.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next round
- Tags used by the planner: resourceDrain
- Used by: Prism Weaver, The Faceless, Ashen Wanderer, Petalless One, Pale Threshold, Margin Walker

### Disarm (`X03`)

- Instruction: One character randomly discards one physical card if possible.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: resourceDrain
- Used by: Withered Bloom, Silent Mourner, The Unwritten, Quiet Procession, Unwritten Queen

### Silence (`X04`)

- Instruction: One character cannot use innate ability next action phase.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next action phase
- Tags used by the planner: resourceDrain
- Used by: Fractured Reality

### Essence Theft (`X05`)

- Instruction: One character loses up to 2 Essence.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: resourceDrain
- Used by: Weeping Willow, Memory Thief, Ashen Wanderer, Petalless One, Orchard Mourner, Glass Confessor, Lantern Widow, Quiet Procession, Color Eater, Unwritten Queen, Still Garden

### Arcane Tax (`X06`)

- Instruction: Each character's first ability next round costs +1 Mana.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-players
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next round
- Tags used by the planner: resourceDrain
- Used by: Crystal Wisp, Fractured Reality, Glass Confessor, Margin Walker

### Severance (`X07`)

- Instruction: Remove all Ward from one character.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: resourceDrain
- Used by: Embodiment of Silence, Glass Confessor, Quiet Procession, Color Eater

### Memory Loss (`X08`)

- Instruction: One character draws 2 fewer cards next round.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: one-player
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next round
- Tags used by the planner: resourceDrain
- Used by: Silent Mourner, The Unwritten, Quiet Procession, Margin Walker

### Diminishing Light (`X09`)

- Instruction: All characters start next round with 1 fewer Mana.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-players
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next round
- Tags used by the planner: resourceDrain
- Used by: Weeping Willow, Embodiment of Silence, Orchard Mourner, Glass Confessor, Margin Walker, Still Garden

### Collapse (`X10`)

- Instruction: All lose up to 1 Essence and start next round with 1 fewer AP.
- Fallback if it cannot be resolved: The action fizzles. No effect is applied.
- Target requirement: all-players
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: Next round
- Tags used by the planner: resourceDrain
- Used by: Memory Thief, Petalless One, Embodiment of Silence, Hollow King, Glass Confessor, Quiet Procession, Margin Walker, Unwritten Queen, Still Garden

### Decay (`F01`)

- Instruction: Advance physical Fading by 1.
- Fallback if it cannot be resolved: The physical Fading instruction does not happen. Do not move the tracker.
- Target requirement: none
- Difficulty gate: 1. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: fadingInstruction
- Used by: Forgotten Spirit, Fading Fragment, The Last Whisper, Herald of the End, Hollow King, Lantern Widow, The Unforgotten, Pale Threshold, Second Dusk, Still Garden

### Cruel Choice (`F02`)

- Instruction: Choose +1 physical Fading or 2 damage to each character.
- Fallback if it cannot be resolved: The physical Fading instruction does not happen. Do not move the tracker.
- Target requirement: all-players
- Difficulty gate: 2. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: fadingInstruction, damage
- Used by: Forgotten Spirit, The Last Whisper, Lantern Widow, Pale Threshold, Second Dusk

### Withering Demand (`F03`)

- Instruction: Collectively spend 5 Essence or advance Fading by 1.
- Fallback if it cannot be resolved: The physical Fading instruction does not happen. Do not move the tracker.
- Target requirement: all-players
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: fadingInstruction, resourceDrain
- Used by: Forgotten Spirit, Lantern Widow, The Unforgotten

### Corrupted Gift (`F04`)

- Instruction: Each may gain 2 Essence if party agrees to +1 Fading.
- Fallback if it cannot be resolved: The physical Fading instruction does not happen. Do not move the tracker.
- Target requirement: all-players
- Difficulty gate: 3. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: fadingInstruction
- Used by: none

### Dying Light (`F05`)

- Instruction: Collectively spend 6 Mana or advance Fading by 1.
- Fallback if it cannot be resolved: The physical Fading instruction does not happen. Do not move the tracker.
- Target requirement: all-players
- Difficulty gate: 4. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: fadingInstruction, resourceDrain
- Used by: Forgotten Spirit, Pale Threshold

### Approaching End (`F06`)

- Instruction: Advance physical Fading by 2.
- Fallback if it cannot be resolved: The physical Fading instruction does not happen. Do not move the tracker.
- Target requirement: none
- Difficulty gate: 5. The planner will not choose it when the adventure difficulty is lower.
- Duration text: none
- Tags used by the planner: fadingInstruction
- Used by: Herald of the End, Hollow King, Lantern Widow, The Unforgotten, Last Coronation, Pale Threshold, Second Dusk, Still Garden


## Part V — Enemy balancing

### Regular enemy difficulty distribution

There are 50 regular enemies, 6 of them with action lists marked specified: N01, N03, C03, S01, S07, R06. The other mappings are provisional. Each family has 10 nature, 10 crystal, 10 spirit, 10 royal, and 10 fading enemies.

### Encounter composition

A room's budget comes from the provisional encounter budget, party size, and depth. The final chamber does not use that budget. It spawns the chosen boss and up to two supporting enemies named on that boss. Discovery spawns those enemies once.

### Boss difficulty distribution

- Difficulty 1 minimum: Hollow King, Briar Regent, Orchard Mourner, Prism Saint, Glass Confessor, Lantern Widow, Choir of One, Banner Without a Lord, Pale Threshold, Color Eater
- Difficulty 2 minimum: Thorn Matriarch, Shard Sovereign, Archivist Wraith, Gilded Silence, Margin Walker
- Difficulty 3 minimum: Root Choir, Resonant Tyrant, Quiet Procession, Execution Bell, Unwritten Queen
- Difficulty 4 minimum: Bloom That Remembers, Mirror Cathedral, Memory Crown, Court of Ash, Second Dusk
- Difficulty 5 minimum: Green Eclipse, Unbroken Lens, The Unforgotten, Last Coronation, Still Garden

Higher difficulties can also meet bosses from lower bands when the complexity and duration gates allow it. A short, simple random adventure therefore sees a smaller pool.

### Potential balance concerns

- Boss HP multipliers and the Hollow King's 36 base HP were not playtested against the new roster.
- Several provisional bosses share the same three HP bands. Their difference is the action list, personality, support, and Ward, not a new rule.
- Support enemies can make a final room much harder than the boss's own HP suggests, especially when the support is an elite.
- Treasure on the boss is the first catalog entry of the boss's tier. It appears only when complexity already allows that tier.

### Unfinished content

- Official room-card names.
- Story volumes after Volume I.
- Final character, enemy, boss, and room artwork. The webp paths are ready to replace.
- Approval of the 44 provisional enemy mappings and all bosses except the Hollow King.

### Recommended playtesting priorities

1. Volume I at difficulty 1 with the Hollow King and no support.
2. A random skirmish, which should only offer difficulty-1 bosses.
3. One difficulty 5 epic adventure, checking that a single boss and its supports are enough and that the final room does not roll a different boss after refresh.
4. Confirm that Marks are the only extra enemy counter the table needs.
