import type { HeroId } from "@/digital/engine/types";
import type { EnvironmentKey } from "@/lib/presentation/world";

/**
 * Narrative frames. The words here do not change rules by themselves.
 * Playable story choices live in the engine catalog and use these story ids.
 * This picker hashes a session id for screens that have not loaded the adventure yet.
 */
export interface Story {
  id: string;
  numeral: string;
  title: string;
  tone: string;
  art: EnvironmentKey;
  intro: string[];
  motivation: string;
  rooms: Partial<Record<EnvironmentKey, string>>;
  discovery: { library: string; research: string; restore: string; unlock: string };
  bossIntro: string;
  victory: string[];
  defeat: string[];
}

export const STORIES: Story[] = [
  {
    id: "last-blossom",
    numeral: "I",
    title: "The Last Blossom",
    tone: "Hopeful · Magical · Emotional",
    art: "nature",
    intro: [
      "At the heart of the castle grows a single flower that has never closed.",
      "For as long as anyone remembers, its light kept every hall in bloom.",
      "Tonight, for the first time, its petals have begun to fall.",
    ],
    motivation: "Restore the castle before the last blossom's light goes out.",
    rooms: {
      "grand-hall": "Petals drift down the staircase like slow snow. The blossom's light still reaches here — barely.",
      nature: "The garden leans toward the heart of the castle, as if listening for the blossom.",
      crystal: "Crystals hum with the blossom's last color, holding it the way glass holds a sunset.",
      spirit: "Quiet shapes linger here, tending flowers that are no longer there.",
      royal: "Banners stitched with the blossom's crest hang heavy and still.",
      fading: "Here the petals have already turned to ash. Nothing grows without help.",
      observatory: "Old charts track the blossom's light across a hundred springs.",
      library: "Pressed between pages are petals from every spring the blossom has seen.",
      final: "The blossom's chamber. Something has wrapped itself around the light.",
    },
    discovery: {
      library: "The Library still remembers how the blossom was first planted.",
      research: "The notes describe how the blossom was first coaxed open. The way is clearer now.",
      restore: "Color floods back into the room. Somewhere above, a petal stops falling.",
      unlock: "The blossom's chamber has opened. Its light is calling.",
    },
    bossIntro: "{boss} coils around the last blossom, drinking its light.",
    victory: ["The last blossom opens wide.", "Light pours through every hall, and the castle breathes again."],
    defeat: ["The final petal falls.", "But seeds remember. Someone will try again."],
  },
  {
    id: "forgotten-promise",
    numeral: "II",
    title: "The Forgotten Promise",
    tone: "Mysterious · Nostalgic · Heartfelt",
    art: "spirit",
    intro: [
      "Long ago, someone made the castle a promise: we will come back.",
      "None of you remember making it. And yet each of you dreams of these halls.",
      "Now the castle's memories are vanishing — and the promise with them.",
    ],
    motivation: "Recover what was forgotten before the promise is lost forever.",
    rooms: {
      "grand-hall": "The doors open as if they knew you were coming.",
      nature: "A garden path you have never walked, and somehow know by heart.",
      crystal: "Your reflections in the crystal are younger. They are smiling.",
      spirit: "Whispers say your names, then forget them halfway through.",
      royal: "Portraits line the hall. Some of the faces have been scraped away.",
      fading: "Here the memory has already gone grey. Only the outline of a room remains.",
      observatory: "Someone marked a date on the star chart and circled it twice.",
      library: "A ledger lists everyone who ever promised to return. Your names are written in it.",
      final: "The chamber where the promise was spoken. Something wants it unsaid.",
    },
    discovery: {
      library: "The Library kept the promise in writing, in a hand that looks like yours.",
      research: "A piece of the memory returns: laughter, a garden, a door left open.",
      restore: "A memory settles back into place, warm and clear.",
      unlock: "The chamber of the promise is open. Go and keep it.",
    },
    bossIntro: "{boss} stands where the promise was spoken, and it does not want you to remember.",
    victory: ["You remember now.", "The promise is kept, and the castle finally rests."],
    defeat: ["The memory slips away.", "But a promise once made is never entirely gone."],
  },
  {
    id: "light-in-the-library",
    numeral: "III",
    title: "A Light in the Library",
    tone: "Cozy · Scholarly · Adventurous",
    art: "library",
    intro: [
      "The castle's Library holds every story the castle has ever told.",
      "This morning, whole shelves stood empty. The books did not fall. They faded.",
      "The librarian's lantern is still lit. Someone has to carry it.",
    ],
    motivation: "Find what is erasing the Library's collections, and preserve them.",
    rooms: {
      "grand-hall": "A trail of loose pages leads deeper into the castle.",
      nature: "Botanical folios have taken root here, their pages turned to leaves.",
      crystal: "Every crystal holds a single sentence, glowing faintly.",
      spirit: "Old readers drift between the pews, still mouthing their favorite lines.",
      royal: "Royal records are stacked high, and their ink is running pale.",
      fading: "Blank pages everywhere. The words were here a moment ago.",
      observatory: "Star catalogs, half-erased. The constellations have lost their names.",
      library: "The Library itself. Lanterns flicker on, one by one, as you arrive.",
      final: "The deepest stack. Something is reading the castle away.",
    },
    discovery: {
      library: "The Library is still here. Its oldest books are waiting to be read.",
      research: "Your notes fill a page the fading cannot touch.",
      restore: "Ink darkens on the page again. The room's story is saved.",
      unlock: "The deepest stack is open. Bring the lantern.",
    },
    bossIntro: "{boss} turns the castle's last pages with a hungry hand.",
    victory: ["Every shelf is full again.", "The lantern stays lit, and the Library has a new chapter: yours."],
    defeat: ["The lantern gutters out.", "But stories are never truly lost while someone remembers them."],
  },
  {
    id: "castle-that-dreams",
    numeral: "IV",
    title: "The Castle That Dreams",
    tone: "Dreamlike · Whimsical · Atmospheric",
    art: "observatory",
    intro: [
      "The castle has fallen asleep, and it is dreaming.",
      "Its halls rearrange themselves when you look away. Its windows show other skies.",
      "Somewhere inside the dream is the way to wake it — gently.",
    ],
    motivation: "Wander the castle's dream, and wake it before the dream turns grey.",
    rooms: {
      "grand-hall": "The staircase goes up, then down, then somewhere else entirely.",
      nature: "Flowers bloom upward into the sky and drift away like lanterns.",
      crystal: "The crystals ring with a song you almost remember from sleep.",
      spirit: "Dream-figures dance a waltz with no music at all.",
      royal: "A coronation from a hundred years ago is happening, quietly, all at once.",
      fading: "The dream is thinning here, like a morning you cannot hold onto.",
      observatory: "Stars wheel overhead, close enough to touch.",
      library: "Books float open in the air, read by no one, dreaming their own stories.",
      final: "The deepest part of the dream. Something here does not want the castle to wake.",
    },
    discovery: {
      library: "In the Library, the dream writes itself down so it will not be forgotten.",
      research: "You learn the dream's rule: it bends toward kindness.",
      restore: "The room steadies, bright and whole, as if the castle smiled in its sleep.",
      unlock: "The dream's heart is open. Time to wake the castle.",
    },
    bossIntro: "{boss} rises from the dream's dark edge, a nightmare wearing a crown of sleep.",
    victory: ["The castle stirs and opens its eyes.", "Morning light, real and warm, spills across the floor."],
    defeat: ["The dream goes grey and quiet.", "The castle sleeps on, waiting for someone to wake it."],
  },
  {
    id: "before-the-colors",
    numeral: "V",
    title: "Before the Colors Disappear",
    tone: "Artistic · Emotional · Hopeful",
    art: "royal",
    intro: [
      "The castle was painted by hand, a long time ago, in every color there is.",
      "Now the colors are leaving. First the blues. Then the golds.",
      "You set out with what color remains, to paint the castle back to life.",
    ],
    motivation: "Travel through the castle's last beautiful rooms and restore its colors.",
    rooms: {
      "grand-hall": "The entrance still holds its gold. Hold onto it.",
      nature: "Greens so bright they almost hum. The garden is fighting back.",
      crystal: "Every color the castle lost is caught here, refracted and waiting.",
      spirit: "Soft silvers and blues, the colors of a quiet evening.",
      royal: "Crimson and gold, faded at the edges like an old painting.",
      fading: "A room left as a pencil sketch. The paint is gone.",
      observatory: "Deep indigo, the last color of the night sky.",
      library: "Pigments and brushes line the shelves. The castle's palette, preserved.",
      final: "The chamber where the colors are going. Something is drinking them.",
    },
    discovery: {
      library: "The Library keeps a sample of every color the castle ever wore.",
      research: "You find the castle's original recipe for its colors.",
      restore: "Color rushes back into the room like a held breath released.",
      unlock: "The colorless chamber is open. Bring every color you have.",
    },
    bossIntro: "{boss} waits at the heart of the grey, wearing the stolen colors.",
    victory: ["Color floods the castle, brighter than before.", "Every hall is a painting again."],
    defeat: ["The last color fades to grey.", "But somewhere, a brush is still wet."],
  },
];

export function hashString(value: string): number {
  let h = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    h ^= value.charCodeAt(index);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function storyFor(sessionId: string): Story {
  return STORIES[hashString(`story:${sessionId}`) % STORIES.length]!;
}

export function storyById(id: string): Story | undefined {
  return STORIES.find((story) => story.id === id);
}

export type Moment = "intro" | "combat" | "boss" | "restore" | "discovery" | "hurt" | "protected" | "combo" | "fading" | "victory" | "defeat" | "enemyDown";

const LINES: Record<HeroId, Partial<Record<Moment, string[]>>> = {
  orin: {
    intro: ["Every seed remembers the sun. Let's remind the castle.", "Stay close to the light. I'll keep it growing."],
    combat: ["Gently now — they're more afraid than we are.", "Let the vines do the work."],
    boss: ["It's so big… but roots break stone, given time.", "We grow together, or not at all."],
    restore: ["Look — it's blooming again.", "There. Can you smell the flowers?"],
    discovery: ["Oh, these pages smell like spring."],
    hurt: ["I'll mend, I'll mend… keep going."],
    protected: ["Thank you. I feel steadier."],
    combo: ["The Growth took! Harvest it!"],
    fading: ["The colors are thinning. We have to hurry."],
    victory: ["Every flower in the castle is turning toward us."],
    enemyDown: ["Rest now. Let something kinder grow here."],
  },
  rowan: {
    intro: ["The castle has a frequency. I can feel it humming.", "Let's find the note that sets this right."],
    combat: ["Hold the line. I'll find their weak point.", "Precise and clean. Ready."],
    boss: ["It resonates wrong. Every crystal in me says so.", "Steady. Strike on the beat."],
    restore: ["The resonance is back in tune.", "Hear that? The walls are singing."],
    discovery: ["These notes are… surprisingly precise."],
    hurt: ["Cracked, not broken."],
    protected: ["Appreciated. Back in formation."],
    combo: ["Converted. Now we're resonating."],
    fading: ["The castle's frequency is dropping."],
    victory: ["Perfect harmony. Every crystal is ringing."],
    enemyDown: ["Shattered."],
  },
  mira: {
    intro: ["Stay close. I'll keep the light around all of you.", "Whatever waits inside, we face it together."],
    combat: ["Behind me — I have you.", "Breathe. I've got your back."],
    boss: ["Don't be afraid. Not while my lantern's lit.", "Everyone, stay in my light."],
    restore: ["It feels safe here again.", "Rest a moment. You've earned it."],
    discovery: ["What a gentle place to remember."],
    hurt: ["I'm alright. Look after yourselves."],
    protected: ["You're kind. Thank you."],
    combo: ["Beautifully done, all of you."],
    fading: ["Stay close. The dark is getting closer."],
    victory: ["Everyone's safe. That's all I wanted."],
    enemyDown: ["It's over. Be at peace."],
  },
  tilly: {
    intro: ["Ooh, a castle adventure! Pip, are you ready? Pip's ready!", "Let's make the whole castle sparkle!"],
    combat: ["Pip, sparkle mode! Go go go!", "Hehe, they won't know what hit 'em!"],
    boss: ["Whoa, that's HUGE! Pip, hide behind me — no wait, behind HER!", "Big scary thing? Bigger sparkles!"],
    restore: ["Ta-daaa! Good as new!", "Pip did a little dance! Did you see?!"],
    discovery: ["Shiny! Can we keep it? We're keeping it."],
    hurt: ["Ow ow ow — I'm fine! Totally fine!"],
    protected: ["Pip says thank you! I also say thank you!"],
    combo: ["RAINBOW COMBO! Did you see that?!"],
    fading: ["Hey… why's everything going grey? I don't like it."],
    victory: ["We DID it! Pip, victory spin!"],
    enemyDown: ["Bye-bye! Hehe."],
  },
  "white-prince": {
    intro: ["This castle is my inheritance. I will not watch it fade.", "Follow me. The crown goes first."],
    combat: ["Face me, if you dare.", "En garde."],
    boss: ["So you are the one who sits upon my castle's heart.", "Kneel, or be cut down."],
    restore: ["As it should be. As it always was.", "The hall remembers its master."],
    discovery: ["A fitting treasure for the realm."],
    hurt: ["A scratch. Nothing more."],
    protected: ["My thanks. Your loyalty is noted."],
    combo: ["Splendid. Strike while they reel."],
    fading: ["My castle grows pale. This will not stand."],
    victory: ["The crown endures. Well fought, all of you."],
    enemyDown: ["Yield."],
  },
  arthur: {
    intro: ["I've read about this hall. I just didn't expect it to remember me.", "Every room here is a story. Let's not let any end badly."],
    combat: ["I've seen this pattern before. Watch.", "Remember what works. Then do it again."],
    boss: ["So this is the page the story was building toward.", "I know how this ends. Let's write it differently."],
    restore: ["Now the room will remember today, too.", "Another memory saved."],
    discovery: ["Fascinating. Someone wrote this down for us."],
    hurt: ["Noted. I won't let that happen twice."],
    protected: ["I'll remember that kindness."],
    combo: ["There it is — an echo worth repeating."],
    fading: ["The past is slipping. I can feel the pages tearing."],
    victory: ["This one I'll remember forever."],
    enemyDown: ["And so, that chapter closes."],
  },
  "old-stranger": {
    intro: ["I have walked these halls before. Many times. Never quite like this.", "Fate is a thread. Let us see where it pulls."],
    combat: ["I know what they'll do. Do you?", "Patience. The pattern reveals itself."],
    boss: ["Ah. We meet again, old shadow.", "I have seen a hundred endings to this moment. Let us choose a good one."],
    restore: ["Yes… this is how it looked, once.", "The thread holds."],
    discovery: ["Some things are found only by those who return."],
    hurt: ["Old bones. Still standing."],
    protected: ["Hm. That one I did not foresee. Thank you."],
    combo: ["Just as the stars said."],
    fading: ["The threads grow thin. Mind your steps."],
    victory: ["This ending… I have not seen before. I like it."],
    enemyDown: ["As foretold."],
  },
};

export function lineFor(heroId: string, moment: Moment, seed: number): string | null {
  const options = LINES[heroId as HeroId]?.[moment];
  if (!options?.length) return null;
  return options[seed % options.length]!;
}

/** Deterministically chooses a participating hero to speak. */
export function speakerFor(heroIds: string[], moment: Moment, seed: number): string | null {
  const able = heroIds.filter((id) => LINES[id as HeroId]?.[moment]?.length);
  if (!able.length) return null;
  return able[hashString(`${moment}:${seed}`) % able.length]!;
}

const SEEN_BOSSES = "wtff-seen-bosses";

/** Boss definitions this browser has met, so the Codex can reveal them. */
export function seenBosses(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(SEEN_BOSSES) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function rememberBoss(defId: string): void {
  const seen = seenBosses();
  if (seen.includes(defId)) return;
  localStorage.setItem(SEEN_BOSSES, JSON.stringify([...seen, defId]));
}
