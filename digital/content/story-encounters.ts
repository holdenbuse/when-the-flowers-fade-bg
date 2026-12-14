import { hashString, STORIES } from "@/lib/presentation/stories";

/** A story reward touches one hero, or the shared castle, and never copies itself across the party. */
export type StoryEffect =
  | { kind: "essence"; n: number }
  | { kind: "heal"; n: number }
  | { kind: "ward"; n: number }
  | { kind: "draw"; n: number }
  | { kind: "fading"; n: number }
  | { kind: "harmony"; n: number }
  | { kind: "nothing" };

export interface StoryChoice {
  id: string;
  label: string;
  consequence: string;
  effect: StoryEffect;
}

export interface StoryEncounter {
  id: string;
  storyId: string;
  title: string;
  prompt: string;
  bossGate: boolean;
  choices: StoryChoice[];
}

/** Room stories stop after this many resolved moments. The choice before the boss is separate. */
export const STORY_ROOM_CAP = 4;

interface Beat {
  title: string;
  prompt: string;
  choices: [string, string, StoryEffect][];
}

function choice(encounterId: string, index: number, label: string, consequence: string, effect: StoryEffect): StoryChoice {
  return { id: `${encounterId}-${index}`, label, consequence, effect };
}

function encounter(storyId: string, index: number, beat: Beat, bossGate = false): StoryEncounter {
  const id = bossGate ? `${storyId}-before-the-boss` : `${storyId}-${index}`;
  return {
    id,
    storyId,
    title: beat.title,
    prompt: beat.prompt,
    bossGate,
    choices: beat.choices.map(([label, consequence, effect], choiceIndex) => choice(id, choiceIndex, label, consequence, effect)),
  };
}

const PERSONAL = {
  essence: { kind: "essence", n: 1 } as StoryEffect,
  heal: { kind: "heal", n: 2 } as StoryEffect,
  ward: { kind: "ward", n: 1 } as StoryEffect,
  draw: { kind: "draw", n: 1 } as StoryEffect,
  light: { kind: "fading", n: -1 } as StoryEffect,
  harmony: { kind: "harmony", n: 1 } as StoryEffect,
  press: { kind: "fading", n: 1 } as StoryEffect,
  leave: { kind: "nothing" } as StoryEffect,
  essenceForFade: { kind: "essence", n: 2 } as StoryEffect,
};

const STORY_BEATS: Record<string, Beat[]> = {
  "last-blossom": [
    { title: "A falling petal", prompt: "A single petal hangs in the air, still bright. The blossom's light is in it.", choices: [["Catch it", "You alone gain 1 Essence. The petal is spent.", PERSONAL.essence], ["Plant it", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Let it fall", "The moment passes. It will not return.", PERSONAL.leave]] },
    { title: "The listening garden", prompt: "The garden leans toward the heart of the castle, waiting to be answered.", choices: [["Hum back", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Rest among the leaves", "You alone heal 2.", PERSONAL.heal], ["Walk on", "The garden stays as it is. This hush will not come again.", PERSONAL.leave]] },
    { title: "Glass sunset", prompt: "A crystal holds the blossom's last color the way glass holds a sunset.", choices: [["Take the color", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave it in the glass", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Look away", "The color stays locked. This chance closes.", PERSONAL.leave]] },
    { title: "Tending the gone", prompt: "Quiet shapes tend flowers that are no longer there. They notice you.", choices: [["Help them", "You alone draw 1 card.", PERSONAL.draw], ["Share your light", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Pass in silence", "They forget you were here. The moment ends.", PERSONAL.leave]] },
    { title: "The heavy banner", prompt: "A banner stitched with the blossom's crest hangs still. Dust dulls the thread.", choices: [["Lift the crest", "You alone gain 1 Essence.", PERSONAL.essence], ["Shake the dust loose", "You alone heal 2.", PERSONAL.heal], ["Leave the banner", "It stays heavy. You will not be asked again.", PERSONAL.leave]] },
    { title: "Ash underfoot", prompt: "Here the petals have already turned to ash. Something underneath is still warm.", choices: [["Sift the ash", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade], ["Cover it gently", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Step around it", "The warmth fades. This patch will not offer again.", PERSONAL.leave]] },
    { title: "A hundred springs", prompt: "Old charts track the blossom's light across a hundred springs. One line is unfinished.", choices: [["Finish the line", "You alone draw 1 card.", PERSONAL.draw], ["Read it aloud", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Close the chart", "The line stays unfinished. The chart will not open again.", PERSONAL.leave]] },
    { title: "Pressed springs", prompt: "Pressed between pages are petals from every spring the blossom has seen.", choices: [["Keep one petal", "You alone gain 1 Essence.", PERSONAL.essence], ["Copy the page", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave the book shut", "The pages rest. This book will not be offered again.", PERSONAL.leave]] },
    { title: "Light in the stairwell", prompt: "The blossom's light still reaches the stair, barely. You can carry a little of it.", choices: [["Carry it", "You alone heal 2.", PERSONAL.heal], ["Set it on the step", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Climb past", "The light thins. This step will not glow again.", PERSONAL.leave]] },
    { title: "Before the blossom's chamber", prompt: "The chamber is open, but the blossom is wrapped in something hungry. How do you go in?", choices: [["Shield the light", "You alone gain 2 Ward before the fight.", { kind: "ward", n: 2 }], ["Breathe with it", "You alone heal 3 before the fight.", { kind: "heal", n: 3 }], ["Steady the castle", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Go in quietly", "No gift. The chamber still opens, and this choice will not return.", PERSONAL.leave]] },
  ],
  "forgotten-promise": [
    { title: "Doors that knew you", prompt: "The doors open as if they knew you were coming. A name is half-written in the dust.", choices: [["Write the rest", "You alone gain 1 Essence.", PERSONAL.essence], ["Say the promise", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Leave the dust", "The name fades. It will not be offered again.", PERSONAL.leave]] },
    { title: "A path you know", prompt: "A garden path you have never walked, and somehow know by heart.", choices: [["Walk it slowly", "You alone heal 2.", PERSONAL.heal], ["Name the turns", "You alone draw 1 card.", PERSONAL.draw], ["Take a shortcut", "The memory closes. This path will not guide you again.", PERSONAL.leave]] },
    { title: "Younger reflections", prompt: "Your reflections in the crystal are younger. They are smiling.", choices: [["Smile back", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Ask what you forgot", "You alone gain 1 Essence.", PERSONAL.essence], ["Turn from the glass", "The younger face fades. This glass will not show it again.", PERSONAL.leave]] },
    { title: "Half a name", prompt: "Whispers say your name, then forget it halfway through.", choices: [["Finish the name", "You alone gain 1 Ward.", PERSONAL.ward], ["Listen longer", "You alone draw 1 card.", PERSONAL.draw], ["Let them forget", "The whisper ends. It will not try again.", PERSONAL.leave]] },
    { title: "Scraped portraits", prompt: "Portraits line the hall. Some of the faces have been scraped away.", choices: [["Restore a face", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Take the frame", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade], ["Leave the wall", "The faces stay lost. This wall will not ask again.", PERSONAL.leave]] },
    { title: "A grey outline", prompt: "Here the memory has already gone grey. Only the outline of a room remains.", choices: [["Trace the outline", "You alone heal 2.", PERSONAL.heal], ["Call a color back", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Cross the grey", "The outline thins. It will not return.", PERSONAL.leave]] },
    { title: "A circled date", prompt: "Someone marked a date on the star chart and circled it twice.", choices: [["Remember the night", "You alone gain 1 Essence.", PERSONAL.essence], ["Share the date", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Close the chart", "The circle fades. This date will not be shown again.", PERSONAL.leave]] },
    { title: "The return ledger", prompt: "A ledger lists everyone who promised to return. A line is waiting for a hand like yours.", choices: [["Sign it", "You alone draw 1 card.", PERSONAL.draw], ["Read the other names", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave it unsigned", "The line stays blank. The ledger closes.", PERSONAL.leave]] },
    { title: "Laughter in a garden", prompt: "A piece of memory returns: laughter, a garden, a door left open.", choices: [["Step through", "You alone heal 2.", PERSONAL.heal], ["Hold the door", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Let it close", "The memory slips. It will not replay.", PERSONAL.leave]] },
    { title: "Before the promise", prompt: "The chamber where the promise was spoken is ahead. Something wants it unsaid.", choices: [["Speak it anyway", "You alone gain 2 Ward before the fight.", { kind: "ward", n: 2 }], ["Remember who waited", "You alone heal 3 before the fight.", { kind: "heal", n: 3 }], ["Keep the castle's word", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Enter without a word", "No gift. The chamber still opens, and this choice will not return.", PERSONAL.leave]] },
  ],
  "light-in-the-library": [
    { title: "Loose pages", prompt: "A trail of loose pages leads deeper. One sentence is still dark with ink.", choices: [["Read it", "You alone draw 1 card.", PERSONAL.draw], ["Weight the page", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Let the draft take it", "The sentence fades. It will not be found again.", PERSONAL.leave]] },
    { title: "Books that took root", prompt: "Botanical folios have taken root here, their pages turned to leaves.", choices: [["Press a leaf", "You alone gain 1 Essence.", PERSONAL.essence], ["Water the folio", "You alone heal 2.", PERSONAL.heal], ["Leave the thicket", "The leaves still. This folio will not open again.", PERSONAL.leave]] },
    { title: "A sentence in crystal", prompt: "Every crystal holds a single sentence, glowing faintly.", choices: [["Copy the sentence", "You alone draw 1 card.", PERSONAL.draw], ["Leave the glow", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Look past it", "The sentence dims. This crystal goes quiet.", PERSONAL.leave]] },
    { title: "Old readers", prompt: "Old readers drift between the shelves, still mouthing a favorite line.", choices: [["Finish the line with them", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Offer your lantern", "You alone gain 1 Ward.", PERSONAL.ward], ["Pass quietly", "They do not look up. This aisle will not ask again.", PERSONAL.leave]] },
    { title: "Ink running pale", prompt: "Royal records are stacked high, and their ink is running pale.", choices: [["Blot a page", "You alone gain 1 Essence.", PERSONAL.essence], ["Rewrite a name", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Close the stack", "The ink thins. These records will not be offered again.", PERSONAL.leave]] },
    { title: "Blank pages", prompt: "Blank pages everywhere. The words were here a moment ago.", choices: [["Write what you remember", "You alone draw 1 card.", PERSONAL.draw], ["Warm the paper", "You alone heal 2.", PERSONAL.heal], ["Leave them blank", "The words stay gone. This pile will not return.", PERSONAL.leave]] },
    { title: "Nameless stars", prompt: "Star catalogs, half-erased. The constellations have lost their names.", choices: [["Give one a name", "You alone gain 1 Essence.", PERSONAL.essence], ["Trace the old lines", "You alone gain 1 Ward.", PERSONAL.ward], ["Shut the catalog", "The stars stay nameless. This page closes.", PERSONAL.leave]] },
    { title: "Lanterns, one by one", prompt: "The Library's lanterns flicker on as you arrive. One is within reach.", choices: [["Take the lantern's spark", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade], ["Light the next sconce", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Let it flicker", "The spark dies. This lantern will not be offered again.", PERSONAL.leave]] },
    { title: "A page the fading cannot touch", prompt: "Your notes could fill a page the fading cannot touch.", choices: [["Write it", "You alone draw 1 card.", PERSONAL.draw], ["Read it to the room", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Pocket the blank page", "Nothing is written. This page will not be offered again.", PERSONAL.leave]] },
    { title: "Before the deepest stack", prompt: "The deepest stack is open. Something is reading the castle away.", choices: [["Raise the lantern", "You alone gain 2 Ward before the fight.", { kind: "ward", n: 2 }], ["Remember a whole book", "You alone heal 3 before the fight.", { kind: "heal", n: 3 }], ["Save one shelf", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Go in with the light low", "No gift. The stack still opens, and this choice will not return.", PERSONAL.leave]] },
  ],
  "castle-that-dreams": [
    { title: "A stair that changes", prompt: "The staircase goes up, then down, then somewhere else. It waits for you to choose a direction.", choices: [["Choose up", "You alone gain 1 Essence.", PERSONAL.essence], ["Choose gently", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Stand until it settles", "The stair forgets the question. It will not ask again.", PERSONAL.leave]] },
    { title: "Lantern flowers", prompt: "Flowers bloom upward and drift away like lanterns.", choices: [["Catch a lantern", "You alone gain 1 Ward.", PERSONAL.ward], ["Let them rise", "You alone heal 2.", PERSONAL.heal], ["Watch them go", "They drift out of reach. This bloom will not return.", PERSONAL.leave]] },
    { title: "A song from sleep", prompt: "The crystals ring with a song you almost remember from sleep.", choices: [["Hum the next note", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Hold the pitch", "You alone draw 1 card.", PERSONAL.draw], ["Let the song end", "The note fades. It will not resume.", PERSONAL.leave]] },
    { title: "A waltz with no music", prompt: "Dream-figures dance a waltz with no music at all.", choices: [["Join a step", "You alone heal 2.", PERSONAL.heal], ["Keep the time", "You alone gain 1 Ward.", PERSONAL.ward], ["Stay at the wall", "The dance turns away. You will not be invited again.", PERSONAL.leave]] },
    { title: "A quiet coronation", prompt: "A coronation from a hundred years ago is happening, quietly, all at once.", choices: [["Bow", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Take a ribbon", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade], ["Leave the throne room", "The crown stays in the dream. This moment closes.", PERSONAL.leave]] },
    { title: "A thinning morning", prompt: "The dream is thinning here, like a morning you cannot hold.", choices: [["Hold one image", "You alone gain 1 Essence.", PERSONAL.essence], ["Soften your step", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Let morning go", "The image dissolves. It will not reform.", PERSONAL.leave]] },
    { title: "Stars close enough", prompt: "Stars wheel overhead, close enough to touch.", choices: [["Touch one", "You alone draw 1 card.", PERSONAL.draw], ["Name the wheel", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Keep your hands down", "The stars lift away. This sky will not lower again.", PERSONAL.leave]] },
    { title: "Books that dream", prompt: "Books float open, dreaming their own stories.", choices: [["Read a floating line", "You alone draw 1 card.", PERSONAL.draw], ["Steady a book", "You alone heal 2.", PERSONAL.heal], ["Let them drift", "They close themselves. They will not open for you again.", PERSONAL.leave]] },
    { title: "The dream bends", prompt: "You can feel the dream's rule: it bends toward kindness.", choices: [["Bend with it", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Ask it for a path", "You alone gain 1 Essence.", PERSONAL.essence], ["Ignore the pull", "The kindness passes. It will not tug again.", PERSONAL.leave]] },
    { title: "Before the castle wakes", prompt: "The dream's heart is ahead. Something here does not want the castle to wake.", choices: [["Wake it gently", "You alone heal 3 before the fight.", { kind: "heal", n: 3 }], ["Keep a kind dream", "You alone gain 2 Ward before the fight.", { kind: "ward", n: 2 }], ["Steady the morning", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Step in without a wish", "No gift. The heart still opens, and this choice will not return.", PERSONAL.leave]] },
  ],
  "before-the-colors": [
    { title: "Hold the gold", prompt: "The entrance still holds its gold. A flake of it is loose.", choices: [["Take the flake", "You alone gain 1 Essence.", PERSONAL.essence], ["Press it back", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Leave the gold", "The flake dulls. It will not loosen again.", PERSONAL.leave]] },
    { title: "Greens that hum", prompt: "Greens so bright they almost hum. The garden is fighting to stay painted.", choices: [["Hum with them", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Rest in the green", "You alone heal 2.", PERSONAL.heal], ["Pass through", "The hum fades behind you. It will not follow.", PERSONAL.leave]] },
    { title: "Lost colors, waiting", prompt: "Every color the castle lost is caught in the crystal, refracted and waiting.", choices: [["Take one color", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave them together", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Turn from the prism", "The colors stay locked. This prism closes.", PERSONAL.leave]] },
    { title: "Evening silver", prompt: "Soft silvers and blues, the colors of a quiet evening.", choices: [["Wrap yourself in them", "You alone heal 2.", PERSONAL.heal], ["Paint a silver line", "You alone draw 1 card.", PERSONAL.draw], ["Let evening end", "The silver goes flat. This dusk will not return.", PERSONAL.leave]] },
    { title: "An old painting", prompt: "Crimson and gold, faded at the edges like an old painting.", choices: [["Touch up the edge", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Lift a flake of gold", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade], ["Leave the frame", "The edge stays pale. This painting will not be offered again.", PERSONAL.leave]] },
    { title: "A pencil room", prompt: "A room left as a pencil sketch. The paint is gone.", choices: [["Shade one corner", "You alone gain 1 Essence.", PERSONAL.essence], ["Find a hidden line", "You alone draw 1 card.", PERSONAL.draw], ["Cross the sketch", "The lines stay thin. This room will not offer them again.", PERSONAL.leave]] },
    { title: "The last indigo", prompt: "Deep indigo, the last color of the night sky.", choices: [["Keep a brush of it", "You alone gain 1 Ward.", PERSONAL.ward], ["Give it back to the sky", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Look down", "The indigo thins. It will not pool again.", PERSONAL.leave]] },
    { title: "The castle's palette", prompt: "Pigments and brushes line a shelf. The castle's palette, preserved.", choices: [["Take a brush", "You alone draw 1 card.", PERSONAL.draw], ["Mix a gentle color", "You alone heal 2.", PERSONAL.heal], ["Leave the shelf", "The brushes stay. This palette will not be offered again.", PERSONAL.leave]] },
    { title: "A recipe for color", prompt: "You find the castle's original recipe for its colors.", choices: [["Follow one step", "You alone gain 1 Essence.", PERSONAL.essence], ["Read it aloud", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Close the recipe", "The page shuts. It will not fall open again.", PERSONAL.leave]] },
    { title: "Before the grey", prompt: "The chamber where the colors are going is ahead. Something is drinking them.", choices: [["Bring every color you have", "You alone gain 2 Ward before the fight.", { kind: "ward", n: 2 }], ["Paint a ward of light", "You alone heal 3 before the fight.", { kind: "heal", n: 3 }], ["Give a color back first", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Enter with empty hands", "No gift. The chamber still opens, and this choice will not return.", PERSONAL.leave]] },
  ],
};

const UNIVERSAL_BEATS: Beat[] = [
  { title: "A warm stone", prompt: "One stone in the wall is warm, as if someone leaned there a long time.", choices: [["Lean too", "You alone heal 2.", PERSONAL.heal], ["Leave it warm", "The stone keeps its heat. This spot will not greet you again.", PERSONAL.leave]] },
  { title: "Dust in a sunbeam", prompt: "Dust turns in a thin sunbeam. For a moment the hall looks newly swept.", choices: [["Stand in the light", "You alone gain 1 Ward.", PERSONAL.ward], ["Step out of it", "The beam thins. It will not brighten again.", PERSONAL.leave]] },
  { title: "A cup left out", prompt: "A cup of water sits on a ledge, still clear.", choices: [["Drink", "You alone heal 2.", PERSONAL.heal], ["Leave it", "The cup clouds. It will not be drinkable again.", PERSONAL.leave]] },
  { title: "Footsteps that stop", prompt: "Footsteps ahead stop when yours do. The hall is listening.", choices: [["Speak kindly", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Walk on", "The footsteps leave. They will not match yours again.", PERSONAL.leave]] },
  { title: "A cracked window", prompt: "A cracked window still holds a little garden air.", choices: [["Breathe it", "You alone heal 2.", PERSONAL.heal], ["Close the crack", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Pass the window", "The air goes still. This breeze will not return.", PERSONAL.leave]] },
  { title: "A dropped key", prompt: "A small key lies where two halls meet. It fits no door you can see.", choices: [["Pocket it", "You alone gain 1 Essence.", PERSONAL.essence], ["Hang it on a hook", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Leave it", "The key dulls. It will not be here again.", PERSONAL.leave]] },
  { title: "Choir of pipes", prompt: "Old pipes in the wall hum when you pass, almost a chord.", choices: [["Answer the chord", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Steady the pipe", "You alone gain 1 Ward.", PERSONAL.ward], ["Let it fade", "The hum stops. It will not start for you again.", PERSONAL.leave]] },
  { title: "A chair by the fire", prompt: "An unlit hearth has one chair pulled close, as if saving a seat.", choices: [["Sit", "You alone heal 2.", PERSONAL.heal], ["Leave the seat", "The chair cools. It will not be saved again.", PERSONAL.leave]] },
  { title: "Ribbon on a nail", prompt: "A ribbon on a nail still holds its color.", choices: [["Take a thread", "You alone gain 1 Essence.", PERSONAL.essence], ["Tie it tighter", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Leave the ribbon", "The color lifts. This ribbon will not be offered again.", PERSONAL.leave]] },
  { title: "A map in the margin", prompt: "Someone drew a tiny map in the margin of a notice. One path is circled.", choices: [["Study the circle", "You alone draw 1 card.", PERSONAL.draw], ["Leave the notice", "The ink fades. This map will not be read again.", PERSONAL.leave]] },
  { title: "Rain in a courtyard", prompt: "A courtyard is open to a soft rain. The stones smell like wet flowers.", choices: [["Stand in it", "You alone heal 2.", PERSONAL.heal], ["Shelter the doorway", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Hurrying through", "The rain slackens. This shower will not return.", PERSONAL.leave]] },
  { title: "A bell with no tongue", prompt: "A small bell hangs with no tongue, but your hand could still make it speak.", choices: [["Tap it once", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Leave it quiet", "The bell stays still. It will not be offered again.", PERSONAL.leave]] },
  { title: "Candles in a row", prompt: "Three candles stand in a row. Only the middle one is lit.", choices: [["Light another", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Take the lit one", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade], ["Leave the row", "The flame gutters. These candles will not be offered again.", PERSONAL.leave]] },
  { title: "A cloak on a peg", prompt: "A dry cloak hangs on a peg, sized for a traveler.", choices: [["Borrow its warmth", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave it hanging", "The cloak stays. It will not be offered again.", PERSONAL.leave]] },
  { title: "Moss in the mortar", prompt: "Moss has filled a crack and is quietly green.", choices: [["Leave it growing", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Take a pinch", "You alone gain 1 Essence.", PERSONAL.essence], ["Scrape it away", "The crack goes bare. The moss will not return.", PERSONAL.leave]] },
  { title: "A letter unsent", prompt: "A letter sits unsent, the last line unfinished.", choices: [["Finish the line", "You alone draw 1 card.", PERSONAL.draw], ["Seal it as it is", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave it open", "The ink dries. This letter will not be offered again.", PERSONAL.leave]] },
  { title: "Stairs that sigh", prompt: "The stair sighs under your weight, tired and old.", choices: [["Go gently", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Take them two at a time", "You alone gain 1 Essence.", PERSONAL.essence], ["Stop and listen", "The sigh ends. The stair will not speak again.", PERSONAL.leave]] },
  { title: "A bowl of petals", prompt: "A bowl of loose petals sits where a table used to be.", choices: [["Keep one", "You alone gain 1 Essence.", PERSONAL.essence], ["Scatter them back", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Leave the bowl", "The petals dull. The bowl will not be offered again.", PERSONAL.leave]] },
  { title: "Echo in a well", prompt: "A dry well answers in your own voice, a heartbeat late.", choices: [["Speak a kindness", "Harmony rises by 1. Gathering it credits no Essence.", PERSONAL.harmony], ["Listen only", "You alone draw 1 card.", PERSONAL.draw], ["Step back", "The echo stops. The well will not answer again.", PERSONAL.leave]] },
  { title: "A mended rail", prompt: "Someone mended this rail with care. The binding is new.", choices: [["Test it", "You alone gain 1 Ward.", PERSONAL.ward], ["Thank the mender", "You alone heal 2.", PERSONAL.heal], ["Pass without touching", "The rail stays. This thanks will not be asked again.", PERSONAL.leave]] },
  { title: "Clock with one hand", prompt: "A clock has only an hour hand, and it points at you.", choices: [["Wind it once", "You alone draw 1 card.", PERSONAL.draw], ["Let it rest", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Look away", "The hand drops. It will not point again.", PERSONAL.leave]] },
  { title: "Honey on the sill", prompt: "A smear of honey on the sill still smells like summer.", choices: [["Taste it", "You alone heal 2.", PERSONAL.heal], ["Leave it for the castle", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Wipe it away", "The scent goes. It will not be here again.", PERSONAL.leave]] },
  { title: "A child's drawing", prompt: "A drawing of the castle, all flowers and too many windows, is tucked in a crack.", choices: [["Keep it", "You alone gain 1 Essence.", PERSONAL.essence], ["Tuck it deeper", "You alone gain 1 Ward.", PERSONAL.ward], ["Leave it where it was", "The paper yellows. It will not be found again.", PERSONAL.leave]] },
  { title: "Two paths, one lamp", prompt: "A lamp lights two arches. Only one arch is warm.", choices: [["Take the warm arch", "You alone heal 2.", PERSONAL.heal], ["Share the lamp", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Snuff nothing and go", "The lamp steadies. This choice will not return.", PERSONAL.leave], ["Borrow the flame", "You alone gain 2 Essence, and Fading rises by 1.", PERSONAL.essenceForFade]] },
  { title: "The castle's thanks", prompt: "For a moment the whole hall feels grateful, the way a house does when someone comes home.", choices: [["Accept it", "You alone heal 2.", PERSONAL.heal], ["Give it back", "Fading falls by 1. Nobody gains Essence.", PERSONAL.light], ["Pretend not to notice", "The feeling passes. It will not gather again.", PERSONAL.leave]] },
];

function beatsOf(storyId: string): Beat[] {
  const beats = STORY_BEATS[storyId];
  if (!beats || beats.length !== 10) throw new Error(`Story ${storyId} needs 10 encounters.`);
  return beats;
}

export const STORY_ENCOUNTERS: StoryEncounter[] = STORIES.flatMap((story) => {
  const beats = beatsOf(story.id);
  return beats.map((beat, index) => encounter(story.id, index + 1, beat, index === beats.length - 1));
}).concat(UNIVERSAL_BEATS.map((beat, index) => encounter("universal", index + 1, beat)));

const BY_ID = new Map(STORY_ENCOUNTERS.map((encounter) => [encounter.id, encounter]));

export function storyEncounterById(id: string): StoryEncounter | undefined {
  return BY_ID.get(id);
}

export function storyIdForSeed(seed: string): string {
  return STORIES[hashString(`story:${seed}`) % STORIES.length]!.id;
}

export function isPersonalEffect(effect: StoryEffect): boolean {
  return effect.kind === "essence" || effect.kind === "heal" || effect.kind === "ward" || effect.kind === "draw";
}
