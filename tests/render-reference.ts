import { writeFileSync } from "node:fs";
import { ACTIONS } from "@/content/actions/catalog";
import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { ROOM_TEMPLATES } from "@/content/rooms/templates";
import { TREASURES } from "@/content/treasures/catalog";
import { CHARACTERS } from "@/lib/domain/characters";
import type { ActionDef, BossDef, EnemyDef } from "@/lib/domain/types";

const families = ["nature", "crystal", "spirit", "royal", "fading"] as const;

function usersOf(actionId: string): string[] {
  const enemies = ENEMIES.filter((enemy) => enemy.actions.includes(actionId)).map((enemy) => enemy.name);
  const bosses = BOSSES.filter((boss) => boss.phases.some((phase) => phase.actions.includes(actionId))).map((boss) => boss.name);
  return [...enemies, ...bosses];
}

function phaseCondition(boss: BossDef, index: number): string {
  const phase = boss.phases[index]!;
  const higher = boss.phases[index - 1];
  if (!higher) return `While HP divided by maximum HP is above ${phase.minRatioExclusive}.`;
  return `While HP divided by maximum HP is above ${phase.minRatioExclusive} and no longer above ${higher.minRatioExclusive}.`;
}

function enemySection(enemy: EnemyDef): string {
  const actions = enemy.actions.map((id) => ACTIONS.find((action) => action.id === id)).filter((action): action is ActionDef => Boolean(action));
  return `### ${enemy.name} (\`${enemy.id}\`)

- Family: ${enemy.family}
- Mapping: ${enemy.mappingStatus}
- Base HP: ${enemy.baseHp}. Ward at spawn: 0. A session may scale HP by the provisional difficulty multiplier. The app does not apply damage.
- Artwork: \`public/art/enemies/${enemy.id}.webp\`
- Minor summon: ${enemy.minor ? "yes" : "no"}
- Description: ${enemy.publicBlurb}
- Specialty, used only by the planner: ${enemy.specialty}
- Passive abilities: none are stored. Marks are the only extra counter, because existing action text tells the table to add or remove marks.
- Difficulty: the enemy can be placed by the castle generator in a room of its family. Individual actions are limited by their gate.
- Targeting and selection: the planner may choose only from this action list, then only actions legal for the current difficulty, targets, and allies. The chosen intention is locked for the round. Weights and the pool are not shown to players.
- Synergies: ${enemy.personality.join(", ") || "none recorded"}
- Encounter note: family rooms prefer this family. A boss may also list this id as a support.

${actions.map((action) => `- \`${action.id}\` ${action.name} (gate ${action.gate}, target ${action.target}): ${action.instruction}`).join("\n")}
`;
}

function bossSection(boss: BossDef): string {
  return `### ${boss.name} (\`${boss.id}\`)

- Family: ${boss.family}
- Mapping: ${boss.mappingStatus}
- Base HP: ${boss.baseHp}. Starting Ward: ${boss.baseWard}. HP may be scaled by the provisional difficulty multiplier. Ward is not scaled. The app does not apply damage or healing.
- Artwork: \`public/art/bosses/${boss.id}.webp\`. One image covers every phase.
- Appearance: ${boss.appearance}
- Lore: ${boss.lore}
- Table description, shown after the boss is revealed: ${boss.publicBlurb}
- Difficulty eligibility: adventure difficulty ${boss.minDifficulty} or higher.
- Complexity eligibility: adventure complexity ${boss.minComplexity} or higher.
- Duration eligibility: ${boss.minDurationRooms} rooms or more.
- Story volume: ${boss.storyVolume === 1 ? "Volume I uses this boss." : "Not assigned to a story volume."}
- Random pool: ${boss.randomPool ? "yes" : "no"}
- Treasure eligibility: ${boss.treasureTier ? `one ${boss.treasureTier} treasure instruction, only when that tier is already allowed by the adventure complexity. The app still does not know a physical card.` : "none"}
- Supporting enemies: ${boss.supportIds.length ? boss.supportIds.join(", ") : "none"}
- Planner personality, not shown to players: ${boss.personality.join(", ")}
- Strategic behavior: the current phase supplies the only legal action list. Changing phase updates the label and passive text and does not resolve an effect.

${boss.phases.map((phase, index) => `#### ${phase.label}

- Condition: ${phaseCondition(boss, index)}
- Passive shown to the table: ${phase.passive}
- Actions: ${phase.actions.map((id) => {
    const action = ACTIONS.find((entry) => entry.id === id);
    return action ? `\`${action.id}\` ${action.name}: ${action.instruction}` : `\`${id}\` missing from the action catalog`;
  }).join("; ")}
`).join("\n")}
`;
}

function actionSection(action: ActionDef): string {
  const users = usersOf(action.id);
  return `### ${action.name} (\`${action.id}\`)

- Instruction: ${action.instruction}
- Fallback if it cannot be resolved: ${action.fallback}
- Target requirement: ${action.target}${action.needsAlly ? ", and another active enemy must be present" : ""}
- Difficulty gate: ${action.gate}. The planner will not choose it when the adventure difficulty is lower.
- Duration text: ${action.durationText ?? "none"}
- Tags used by the planner: ${action.tags.join(", ")}
- Used by: ${users.length ? users.join(", ") : "none"}
`;
}

const enemyManual = `# Enemy manual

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

${families.map((family) => `## ${family}\n\n${ENEMIES.filter((enemy) => enemy.family === family).map(enemySection).join("\n")}`).join("\n")}

## Part III — Boss encyclopedia

One adventure has one boss, chosen when the castle is created and stored on the session. Volume I uses the Hollow King. A random adventure draws once from the bosses whose difficulty, complexity, and duration gates match the settings.

${families.map((family) => `## ${family}\n\n${BOSSES.filter((boss) => boss.family === family).map(bossSection).join("\n")}`).join("\n")}

## Part IV — Enemy action reference

${ACTIONS.map(actionSection).join("\n")}

## Part V — Enemy balancing

### Regular enemy difficulty distribution

There are ${ENEMIES.length} regular enemies, ${ENEMIES.filter((enemy) => enemy.mappingStatus === "specified").length} of them with action lists marked specified: ${ENEMIES.filter((enemy) => enemy.mappingStatus === "specified").map((enemy) => enemy.id).join(", ")}. The other mappings are provisional. Each family has ${ENEMIES.filter((enemy) => enemy.family === "nature").length} nature, ${ENEMIES.filter((enemy) => enemy.family === "crystal").length} crystal, ${ENEMIES.filter((enemy) => enemy.family === "spirit").length} spirit, ${ENEMIES.filter((enemy) => enemy.family === "royal").length} royal, and ${ENEMIES.filter((enemy) => enemy.family === "fading").length} fading enemies.

### Encounter composition

A room's budget comes from the provisional encounter budget, party size, and depth. The final chamber does not use that budget. It spawns the chosen boss and up to two supporting enemies named on that boss. Discovery spawns those enemies once.

### Boss difficulty distribution

${[1, 2, 3, 4, 5].map((level) => `- Difficulty ${level} minimum: ${BOSSES.filter((boss) => boss.minDifficulty === level).map((boss) => boss.name).join(", ")}`).join("\n")}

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
`;

const artwork = `# Artwork guide

Replace a file at the path below. Do not change gameplay code. The app tries the webp first. If that file is missing or fails to load, it uses the matching svg fallback where one exists, then a plain silhouette.

Recommended format: webp. Keep the filename exactly.

| Use | Dimensions |
| --- | --- |
| Character portrait | 768 × 1024 |
| Regular enemy | 768 × 768 |
| Boss | 1280 × 1280 |
| Castle room | 640 × 640 |
| Treasure | 512 × 512 |
| Background or scene | 1920 × 1080 |

## Playable characters

${CHARACTERS.map((character) => `- [ ] \`${character.name}\` — \`public/art/characters/${character.id}.webp\``).join("\n")}

## Regular enemies

${ENEMIES.map((enemy) => `- [ ] \`${enemy.id}\` ${enemy.name} — \`public/art/enemies/${enemy.id}.webp\``).join("\n")}

## Bosses

${BOSSES.map((boss) => `- [ ] \`${boss.id}\` ${boss.name} — \`public/art/bosses/${boss.id}.webp\``).join("\n")}

## Castle rooms

These names are stand-ins. The manual does not list the official room cards.

${ROOM_TEMPLATES.map((room) => `- [ ] \`${room.id}\` ${room.name.replace(/^Placeholder — /, "")} — \`public/art/rooms/${room.id}.webp\``).join("\n")}

## Backgrounds and scenes

- [ ] Night castle — \`public/art/scenes/castle-night.webp\` (svg fallback already used)
- [ ] Library archive — \`public/art/scenes/archive.webp\` (svg fallback already used)
- [ ] Menu forest background — painted into the page. A replacement scene can use \`public/art/scenes/menu.webp\` once a screen is pointed at it.

## Frames, icons, and decoration

Frames, lilies, flourishes, and resource icons are drawn in code (\`components/ui\`). They are not image files. Replace them only by editing those components.

## Treasure illustrations

Treasures are instructions, not cards. Optional art:

${TREASURES.map((treasure) => `- [ ] \`${treasure.id}\` ${treasure.name} — \`public/art/treasures/${treasure.id}.webp\``).join("\n")}

## Completion checklist

- [ ] Seven character webp files
- [ ] ${ENEMIES.length} enemy webp files
- [ ] ${BOSSES.length} boss webp files
- [ ] ${ROOM_TEMPLATES.length} room webp files
- [ ] Scene webp files
- [ ] Treasure webp files, if the table wants them
- [ ] No gameplay file edited in order to swap a picture
`;

writeFileSync(new URL("../ENEMY_MANUAL.md", import.meta.url), enemyManual);
writeFileSync(new URL("../ARTWORK_GUIDE.md", import.meta.url), artwork);
console.log(`Wrote manuals for ${ENEMIES.length} enemies, ${BOSSES.length} bosses, ${ACTIONS.length} actions.`);
