"use client";

import { useEffect, useState } from "react";
import { Glyph } from "@/components/game/emblems";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { readJson } from "@/lib/client/read-json";
import { DIFFICULTY_NAMES } from "@/lib/memories/config";
import { portraitFor, spriteFor } from "@/lib/presentation/heroes";
import { FAMILIARS } from "@/lib/presentation/wardrobe";
import { environmentSrc } from "@/lib/presentation/world";

type Section = "overview" | "mastery" | "history" | "achievements" | "collection" | "custom" | "settings";

const SECTIONS: { id: Section; label: string; hint: string; text: string }[] = [
  { id: "overview", label: "Overview", hint: "Who you are", text: "Your name, level, and the record of every adventure on this profile." },
  { id: "mastery", label: "Character Mastery", hint: "One record per hero", text: "Each hero keeps a separate mastery level. It does not change the cards or strength you start an adventure with." },
  { id: "history", label: "Adventure History", hint: "Finished, lost, or left", text: "A short record of each adventure this profile took part in." },
  { id: "achievements", label: "Achievements", hint: "One-time goals", text: "Earned goals stay earned. Planned goals are listed, and the game does not award them yet." },
  { id: "collection", label: "Collection Book", hint: "Seen in play", text: "A picture and a name appear only after you meet that entry during an adventure. Browsing this book does not discover anything." },
  { id: "custom", label: "Customization", hint: "Looks you can wear", text: "Portraits, titles, and other looks you have earned. A reward with unfinished artwork stays listed, and it cannot be worn yet." },
  { id: "settings", label: "Profile Settings", hint: "Name, privacy, recovery", text: "This profile stays on this device. A recovery credential or a device link is how you open it somewhere else." },
];

const HEROES = new Set(["orin", "rowan", "mira", "tilly", "white-prince", "arthur", "old-stranger"]);

const CATEGORY_LABEL: Record<string, string> = {
  portrait: "Portraits",
  title: "Titles",
  badge: "Badges",
  background: "Backgrounds",
  border: "Borders",
  theme: "Themes",
  "card-back": "Card backs",
  cursor: "Cursors",
  effect: "Effects",
  emblem: "Emblems",
  outfit: "Outfits",
  lore: "Lore",
  emote: "Emotes",
  music: "Music",
  environment: "Environments",
};

const OUTCOME_LABEL: Record<string, string> = {
  victory: "Victory",
  defeat: "Defeat",
  abandoned: "Left unfinished",
};

interface Preview {
  kind: string;
  value: string;
}

interface Cosmetic {
  id: string;
  name: string;
  category: string;
  state: string;
  note: string | null;
  preview?: Preview;
  characterId: string | null;
}

interface BookResponse {
  activeId: string;
  profiles: { id: string; displayName: string; portraitId: string; publicCode: string }[];
  book: {
    status: { durable: boolean; warnings: string[] };
    profile: {
      displayName: string;
      createdAt: string;
      portraitId: string;
      title: string | null;
      badges: string[];
      level: number;
      xp: string;
      need: string;
      xpRaw?: string;
      needRaw?: string;
      lifetimeXp: string;
      mostPlayed: string | null;
      winRate: number | null;
      endlessBest: number | null;
      lifetime: {
        adventures: number;
        victories: number;
        defeats: number;
        abandoned: number;
        playtimeMs: number;
        enemiesDefeated: number;
        bossesDefeated: number;
        roomsRestored: number;
        highestCompletedDifficulty: number;
      };
    };
    mastery: {
      id: string;
      name: string;
      level: number;
      xp: string;
      need: string;
      xpRaw?: string;
      needRaw?: string;
      lifetimeXp: string;
      adventures: number;
      victories: number;
      defeats: number;
      winRate: number | null;
      playtimeMs: number;
      highestCompletedDifficulty: number;
      cardsPlayed: number;
      damageDealt: number;
      healingPerformed: number;
      damagePrevented: number;
      passiveActivations: number;
      specific: { label: string; value: number }[];
      upcoming: string | null;
    }[];
    achievements: { id: string; name: string; category: string; requirement: string; status: string; progress: number; goal: number; completedAt: string | null; reward: string }[];
    collection: { id: string; label: string; rule: string; discovered: number; total: number; entries: { id: string; name: string; detail?: string; discovered: boolean; art: string | null; discoveredAt?: string | null }[] }[];
    cosmetics: Cosmetic[];
    adventures: { sessionKey: string; outcome: string; startedAt: string; completedAt: string | null; difficulty: number; characters: string[]; playerCount: number; characterCount: number; playtimeMs: number; accountXp: string; levelBefore: number; levelAfter: number }[];
    devices: { id: string; label: string; lastSeenAt: string; revokedAt: string | null; current: boolean }[];
    preferences: { shareDisplayName: boolean; sharePortrait: boolean; shareAccountLevel: boolean };
    equipped: { titleId: string | null; badgeIds: string[]; portraitId: string; backgroundId: string | null; borderId: string | null; cardBackId: string | null; themeId: string | null; cursorId?: string | null; familiarId?: string | null; outfits?: Record<string, string | null> };
  };
}

function clock(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "0m";
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function rate(value: number | null): string {
  if (value === null) return "—";
  return `${Math.round(value * 100)}%`;
}

function xpShare(into: string | undefined, need: string | undefined): number {
  if (!into || !need) return 0;
  try {
    const have = BigInt(into);
    const span = BigInt(need);
    if (span <= BigInt(0)) return 0;
    const pct = (have * BigInt(100)) / span;
    return Number(pct > BigInt(100) ? BigInt(100) : pct);
  } catch {
    return 0;
  }
}

function knownHero(id: string | null | undefined): string | null {
  if (!id) return null;
  if (HEROES.has(id)) return id;
  return id.split(".").find((part) => HEROES.has(part)) ?? null;
}

function previewImage(preview: Preview | undefined, characterId: string | null): string | null {
  if (!preview) return null;
  if (preview.kind === "portrait") {
    const hero = knownHero(preview.value) ?? knownHero(characterId);
    return hero ? portraitFor(hero) : null;
  }
  if (preview.kind === "environment") return environmentSrc(preview.value);
  if (preview.kind === "image" && preview.value.startsWith("/art/")) return preview.value;
  return null;
}

function artPath(src: string | null | undefined): string | null {
  if (!src || !src.startsWith("/art/")) return null;
  return src;
}

function Picture({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span className={`book-mystery ${className ?? ""}`.trim()} aria-hidden>?</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt={alt} onError={() => setFailed(true)} />
  );
}

function HeroFigure({ id, name }: { id: string; name: string }) {
  const [src, setSrc] = useState(() => spriteFor(id));
  const portrait = portraitFor(id);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="book-sprite"
      src={src}
      alt={name}
      onError={() => {
        if (src !== portrait) setSrc(portrait);
      }}
    />
  );
}

function SectionIntro({ title, text }: { title: string; text: string }) {
  return (
    <header className="book-section-head">
      <h2>{title}</h2>
      <p>{text}</p>
    </header>
  );
}

function StatBlock({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="book-stat-block">
      <h3>{title}</h3>
      <dl className="results-stats book-stats">
        {rows.map(([label, value], index) => (
          <div key={`${label}-${index}`}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function XpBar({ into, need, label }: { into: string | undefined; need: string | undefined; label: string }) {
  const pct = xpShare(into, need);
  return (
    <div className="book-xp" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function BookScreen() {
  const [data, setData] = useState<BookResponse | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [heroId, setHeroId] = useState("orin");
  const [shelf, setShelf] = useState("characters");
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/memories", { cache: "no-store" });
    const body = await readJson<BookResponse & { error?: { message?: string } }>(response);
    if (!response.ok) throw new Error(body.error?.message ?? "The Book of Memories could not be opened.");
    setData(body);
    setName(body.book.profile.displayName);
  }

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const response = await fetch("/api/memories", { cache: "no-store" });
        const body = await readJson<BookResponse & { error?: { message?: string } }>(response);
        if (!live) return;
        if (!response.ok) throw new Error(body.error?.message ?? "The Book of Memories could not be opened.");
        setData(body);
        setName(body.book.profile.displayName);
      } catch (caught) {
        if (live) setError(caught instanceof Error ? caught.message : "The Book of Memories could not be opened.");
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  async function send(path: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const payload = await readJson<{ error?: { message?: string }; code?: string; warning?: string }>(response);
      if (!response.ok) throw new Error(payload.error?.message ?? "That could not be saved.");
      if (payload.code) setSecret(`${payload.code}${payload.warning ? ` — ${payload.warning}` : ""}`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  const book = data?.book;
  const profile = book?.profile;
  const current = SECTIONS.find((entry) => entry.id === section) ?? SECTIONS[0];
  const abilities = book?.collection.find((entry) => entry.id === "abilities");
  const hero = Math.max(0, book?.mastery.findIndex((entry) => entry.id === heroId) ?? 0);
  const focus = book?.mastery[hero];
  const worn = book?.cosmetics.find((entry) => entry.id === profile?.portraitId);
  const face = previewImage(worn?.preview, worn?.characterId ?? null) ?? (knownHero(profile?.portraitId) ? portraitFor(knownHero(profile?.portraitId)!) : null);
  const collection = book?.collection.find((entry) => entry.id === shelf) ?? book?.collection[0];
  const earned = book?.achievements.filter((entry) => entry.completedAt) ?? [];
  const planned = book?.achievements.filter((entry) => entry.status === "planned" && !entry.completedAt) ?? [];
  const openGoals = book?.achievements.filter((entry) => entry.status !== "planned" && !entry.completedAt) ?? [];
  const wearable = book?.cosmetics.filter((entry) => entry.state === "available" || entry.state === "equipped") ?? [];
  const waiting = book?.cosmetics.filter((entry) => entry.state === "awaiting-art") ?? [];
  const locked = book?.cosmetics.filter((entry) => entry.state === "locked").length ?? 0;

  function equip(entry: Cosmetic) {
    if (entry.category === "outfit" && entry.characterId) {
      void send("/api/memories", "PATCH", { outfits: { [entry.characterId]: entry.id } });
      return;
    }
    if (entry.category === "cursor") {
      void send("/api/memories", "PATCH", { cursorId: entry.id });
      return;
    }
    const field = entry.category === "title" ? "titleId" : entry.category === "badge" ? "badgeIds" : entry.category === "portrait" ? "portraitId" : entry.category === "background" ? "backgroundId" : entry.category === "border" ? "borderId" : entry.category === "card-back" ? "cardBackId" : entry.category === "theme" ? "themeId" : null;
    if (!field) return;
    const payload = field === "badgeIds" ? { badgeIds: [entry.id] } : { [field]: entry.id };
    void send("/api/memories", "PATCH", payload);
  }

  function heroName(id: string): string {
    return book?.mastery.find((entry) => entry.id === id)?.name ?? id;
  }

  return (
    <ScreenShell backdrop="/art/environments/observatory.webp" title="Book of Memories" kicker={profile ? profile.displayName : "Your private history"} theme="library">
      <div className="book-layout">
        {error ? <p className="error" role="alert">{error}</p> : null}
        {book && !book.status.durable ? <p className="small muted" role="status">{book.status.warnings[0]}</p> : null}
        {!book || !profile ? <p>Opening your profile…</p> : (
          <div className="book-shell">
            <nav className="book-nav" aria-label="Book sections">
              {SECTIONS.map((entry) => (
                <button key={entry.id} type="button" className={section === entry.id ? "is-on" : ""} aria-current={section === entry.id ? "page" : undefined} onClick={() => { sfx("page"); setSection(entry.id); }}>
                  <span>{entry.label}</span>
                  <small>{entry.hint}</small>
                </button>
              ))}
            </nav>
            <div className="book-main">
              {section === "overview" ? (
                <>
                  <Plate>
                    <SectionIntro title={current.label} text={current.text} />
                    <div className="book-identity">
                      <Picture src={face} alt="" className="book-portrait" />
                      <div>
                        <h3>{profile.displayName}</h3>
                        <p>{profile.title ?? "No title equipped"} · Account level {profile.level}</p>
                        <p>Lifetime account experience {profile.lifetimeXp}. This total stays when a new level begins.</p>
                        <XpBar into={profile.xpRaw} need={profile.needRaw} label="Account experience toward the next level" />
                        <p className="small">{profile.xp} / {profile.need} toward the next account level. The portrait is the one this profile has equipped. It is not a character mastery level.</p>
                        <p className="small">Featured badges: {profile.badges.length ? profile.badges.join(", ") : "None yet"}</p>
                        <p className="small">Profile opened {new Date(profile.createdAt).toLocaleDateString()} · Most played {profile.mostPlayed ?? "No adventures yet"}</p>
                      </div>
                    </div>
                  </Plate>
                  <Plate>
                    <h3>Character mastery</h3>
                    <p className="small">Each hero keeps a separate record. A win with Tilly does not replace the level, lifetime experience, or victories already stored for Orin.</p>
                    <ul className="book-list" aria-label="Character mastery">
                      {book.mastery.map((entry) => (
                        <li key={entry.id}><b>{entry.name}</b><span>Mastery {entry.level} · Lifetime {entry.lifetimeXp} · {entry.victories} {entry.victories === 1 ? "victory" : "victories"}</span></li>
                      ))}
                    </ul>
                  </Plate>
                  <div className="book-groups two">
                    <Plate>
                      <StatBlock title="Adventure record" rows={[
                        ["Adventures", String(profile.lifetime.adventures)],
                        ["Completed", String(profile.lifetime.victories + profile.lifetime.defeats)],
                        ["Victories", String(profile.lifetime.victories)],
                        ["Defeats", String(profile.lifetime.defeats)],
                        ["Abandoned", String(profile.lifetime.abandoned)],
                        ["Win rate", rate(profile.winRate)],
                        ["Active playtime", clock(profile.lifetime.playtimeMs)],
                      ]} />
                    </Plate>
                    <Plate>
                      <StatBlock title="Castle record" rows={[
                        ["Enemies defeated", String(profile.lifetime.enemiesDefeated)],
                        ["Bosses defeated", String(profile.lifetime.bossesDefeated)],
                        ["Rooms restored", String(profile.lifetime.roomsRestored)],
                        ["Abilities discovered", abilities ? `${abilities.discovered} of ${abilities.total}` : "0"],
                        ["Achievements", String(earned.length)],
                        ["Highest difficulty won", profile.lifetime.highestCompletedDifficulty ? (DIFFICULTY_NAMES[profile.lifetime.highestCompletedDifficulty] ?? String(profile.lifetime.highestCompletedDifficulty)) : "None"],
                        ["Endless best", profile.endlessBest ? `Floor ${profile.endlessBest}` : "None"],
                      ]} />
                    </Plate>
                  </div>
                </>
              ) : null}
              {focus && section === "mastery" ? (
                <Plate>
                  <SectionIntro title={current.label} text={current.text} />
                  <div className="book-hero-row" role="tablist" aria-label="Heroes">
                    {book.mastery.map((entry) => (
                      <button key={entry.id} type="button" role="tab" aria-selected={entry.id === heroId} className={entry.id === heroId ? "is-on" : ""} onClick={() => setHeroId(entry.id)}>
                        <Picture src={portraitFor(entry.id)} alt="" />
                        <span>{entry.name}</span>
                        <small>Level {entry.level}</small>
                      </button>
                    ))}
                  </div>
                  <div className="book-identity">
                    <HeroFigure key={focus.id} id={focus.id} name={focus.name} />
                    <div>
                      <h3>{focus.name}</h3>
                      <p>Lifetime {focus.lifetimeXp} · Mastery {focus.level}</p>
                      <XpBar into={focus.xpRaw} need={focus.needRaw} label={`${focus.name} mastery toward the next level`} />
                      <p className="small">{focus.xp} / {focus.need} toward the next level. That bar starts again at each level. Lifetime experience stays. A win with another hero does not change this record.</p>
                      <p className="small">Next milestone: {focus.upcoming ?? "Prestige continues past the named ranks."}</p>
                    </div>
                  </div>
                  <div className="book-groups two">
                    <StatBlock title="Adventure record" rows={[
                      ["Adventures", String(focus.adventures)],
                      ["Victories", String(focus.victories)],
                      ["Defeats", String(focus.defeats)],
                      ["Win rate", rate(focus.winRate)],
                      ["Active playtime", clock(focus.playtimeMs)],
                      ["Highest difficulty won", focus.highestCompletedDifficulty ? (DIFFICULTY_NAMES[focus.highestCompletedDifficulty] ?? String(focus.highestCompletedDifficulty)) : "None"],
                    ]} />
                    <StatBlock title="Play" rows={[
                      ["Cards played", String(focus.cardsPlayed)],
                      ["Damage dealt", String(focus.damageDealt)],
                      ["Healing performed", String(focus.healingPerformed)],
                      ["Damage prevented", String(focus.damagePrevented)],
                      ["Passive activations", String(focus.passiveActivations)],
                      ...focus.specific.map((field) => [field.label === "Damage prevented" ? `${focus.name}: damage prevented` : field.label, String(field.value)] as [string, string]),
                    ]} />
                  </div>
                </Plate>
              ) : null}
              {section === "history" ? (
                <Plate>
                  <SectionIntro title={current.label} text={current.text} />
                  {book.adventures.length === 0 ? <p>No adventures are recorded yet. Finish, lose, or leave an adventure and it will appear here.</p> : (
                    <ul className="book-list">
                      {book.adventures.map((entry) => (
                        <li key={entry.sessionKey} className="book-adventure">
                          <div className="book-faces" aria-hidden>
                            {entry.characters.map((id) => <Picture key={id} src={knownHero(id) ? portraitFor(id) : null} alt="" />)}
                          </div>
                          <div>
                            <b>{OUTCOME_LABEL[entry.outcome] ?? entry.outcome}</b>
                            <span>{entry.characters.map(heroName).join(", ") || "No character"} · {DIFFICULTY_NAMES[entry.difficulty] ?? `Difficulty ${entry.difficulty}`}</span>
                            <span>{entry.playerCount} {entry.playerCount === 1 ? "player" : "players"} · {entry.characterCount} {entry.characterCount === 1 ? "character" : "characters"}</span>
                            <span>{clock(entry.playtimeMs)} · {entry.accountXp} account XP · account level {entry.levelBefore} to {entry.levelAfter}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Plate>
              ) : null}
              {section === "achievements" ? (
                <div className="book-stack">
                  <Plate>
                    <SectionIntro title={current.label} text={current.text} />
                    <h3>Earned · {earned.length}</h3>
                    {earned.length === 0 ? <p>None earned yet.</p> : (
                      <ul className="book-list">
                        {earned.map((entry) => (
                          <li key={entry.id}><b>{entry.name}</b><span>{entry.requirement}</span><span>Reward: {entry.reward}</span></li>
                        ))}
                      </ul>
                    )}
                  </Plate>
                  <Plate>
                    <h3>Still ahead · {openGoals.length}</h3>
                    <ul className="book-list">
                      {openGoals.map((entry) => (
                        <li key={entry.id}>
                          <b>{entry.name}</b>
                          <span>{entry.category === "general" ? "Account" : heroName(entry.category)} · {entry.requirement}</span>
                          <span>{entry.progress} / {entry.goal}</span>
                        </li>
                      ))}
                    </ul>
                  </Plate>
                  <Plate>
                    <h3>Planned · {planned.length}</h3>
                    <p className="small">These stay listed so the goal is visible. The game does not mark them complete.</p>
                    <ul className="book-list">
                      {planned.map((entry) => (
                        <li key={entry.id}><b>{entry.name}</b><span>{entry.requirement}</span><span>Not awarded yet</span></li>
                      ))}
                    </ul>
                  </Plate>
                </div>
              ) : null}
              {section === "collection" && collection ? (
                <Plate>
                  <SectionIntro title={current.label} text={current.text} />
                  <div className="book-shelves" role="tablist" aria-label="Collection shelves">
                    {book.collection.map((entry) => (
                      <button key={entry.id} type="button" role="tab" aria-selected={entry.id === collection.id} className={entry.id === collection.id ? "is-on" : ""} onClick={() => setShelf(entry.id)}>
                        <span>{entry.label}</span>
                        <small>{entry.discovered} of {entry.total}</small>
                      </button>
                    ))}
                  </div>
                  <h3>{collection.label}</h3>
                  <p className="small">{collection.discovered} of {collection.total} discovered. {collection.rule}</p>
                  {collection.id === "treasures" ? <p className="small">Undiscovered treasures stay as silhouettes. A claim is recorded once, and the effect lasts for that adventure only.</p> : null}
                  <ul className={`book-discoveries${collection.id === "treasures" ? " is-treasures" : ""}`}>
                    {collection.entries.map((entry) => (
                      <li key={entry.id} className={entry.discovered ? "is-found" : "is-hidden"}>
                        <Picture src={entry.discovered ? artPath(entry.art) : null} alt="" className="book-thumb" />
                        <span>{entry.discovered ? entry.name : "Unknown"}{entry.discovered && entry.discoveredAt ? <small> · found {entry.discoveredAt.slice(0, 10)}</small> : null}</span>
                      </li>
                    ))}
                  </ul>
                </Plate>
              ) : null}
              {section === "custom" ? (
                <div className="book-stack">
                  <Plate>
                    <SectionIntro title={current.label} text={current.text} />
                    {wearable.length === 0 ? <p>Nothing can be worn yet.</p> : groupCosmetics(wearable).map(([category, entries]) => (
                      <section key={category}>
                        <h3>{CATEGORY_LABEL[category] ?? category}</h3>
                        <div className="book-wardrobe">
                          {entries.map((entry) => {
                            const image = previewImage(entry.preview, entry.characterId);
                            return (
                              <article key={entry.id}>
                                {image ? <Picture src={image} alt="" className="book-swatch" /> : entry.preview?.kind === "glyph" ? (
                                  <span className="book-glyph-frame" aria-hidden><Glyph name={entry.preview.value} size={36} /></span>
                                ) : entry.preview?.kind === "text" ? (
                                  <span className="book-text-preview">{entry.preview.value || entry.name}</span>
                                ) : <span className="book-mystery book-swatch" aria-hidden>?</span>}
                                <b>{entry.name}</b>
                                <span>{entry.state === "equipped" ? "Equipped" : "Ready to wear"}</span>
                                <button type="button" className="btn-ghost small" disabled={busy || entry.state === "equipped"} onClick={() => equip(entry)}>{entry.state === "equipped" ? "Equipped" : "Equip"}</button>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </Plate>
                  {book.cosmetics.some((entry) => entry.id === "achievement.emblem.starlight-familiar" && entry.state !== "locked") ? (
                    <Plate>
                      <h3>Familiars</h3>
                      <p className="small">Earned with Best Friends Forever. The chosen familiar follows Tilly in combat and does not change her cards.</p>
                      <div className="book-wardrobe">
                        {FAMILIARS.map((familiar) => (
                          <article key={familiar.id}>
                            <Picture src={familiar.src} alt="" className="book-swatch" />
                            <b>{familiar.name}</b>
                            <span>{book.equipped.familiarId === familiar.id ? "With Tilly" : "Ready"}</span>
                            <button type="button" className="btn-ghost small" disabled={busy || book.equipped.familiarId === familiar.id} onClick={() => void send("/api/memories", "PATCH", { familiarId: familiar.id })}>{book.equipped.familiarId === familiar.id ? "Summoned" : "Summon"}</button>
                          </article>
                        ))}
                      </div>
                    </Plate>
                  ) : null}
                  {waiting.length ? (
                    <Plate>
                      <h3>Earned, waiting for artwork</h3>
                      <p className="small">The preview uses art that already exists. The finished version is not in the game yet, so these cannot be equipped.</p>
                      <div className="book-wardrobe">
                        {waiting.slice(0, 24).map((entry) => {
                          const image = previewImage(entry.preview, entry.characterId);
                          return (
                            <article key={entry.id}>
                              {image ? <Picture src={image} alt="" className="book-swatch" /> : entry.preview?.kind === "glyph" ? (
                                <span className="book-glyph-frame" aria-hidden><Glyph name={entry.preview.value} size={36} /></span>
                              ) : <span className="book-mystery book-swatch" aria-hidden>?</span>}
                              <b>{entry.name}</b>
                              <span>Awaiting final artwork</span>
                              {entry.note ? <span>{entry.note}</span> : null}
                            </article>
                          );
                        })}
                      </div>
                      {waiting.length > 24 ? <p className="small">{waiting.length - 24} more rewards are waiting for artwork.</p> : null}
                    </Plate>
                  ) : null}
                  <Plate>
                    <h3>Still locked</h3>
                    <p>{locked} rewards are still locked. They show up here after you earn them.</p>
                  </Plate>
                </div>
              ) : null}
              {data && section === "settings" ? (
                <div className="book-stack">
                  <Plate>
                    <SectionIntro title={current.label} text={current.text} />
                    <form onSubmit={(event) => { event.preventDefault(); void send("/api/memories", "PATCH", { displayName: name }); }}>
                      <label className="join-field">Display name <input value={name} onChange={(event) => setName(event.target.value)} maxLength={24} /></label>
                      <button className="btn-gold" type="submit" disabled={busy}>Save name</button>
                    </form>
                    <p className="small">A display name is optional. It is not a password and cannot be used to open this profile.</p>
                  </Plate>
                  <Plate>
                    <h3>What other players in a lobby may see</h3>
                    <fieldset>
                      <label><input type="checkbox" checked={book.preferences.shareDisplayName} onChange={(event) => void send("/api/memories", "PATCH", { preferences: { ...book.preferences, shareDisplayName: event.target.checked } })} /> Display name</label>
                      <label><input type="checkbox" checked={book.preferences.sharePortrait} onChange={(event) => void send("/api/memories", "PATCH", { preferences: { ...book.preferences, sharePortrait: event.target.checked } })} /> Portrait</label>
                      <label><input type="checkbox" checked={book.preferences.shareAccountLevel} onChange={(event) => void send("/api/memories", "PATCH", { preferences: { ...book.preferences, shareAccountLevel: event.target.checked } })} /> Account level</label>
                    </fieldset>
                  </Plate>
                  <Plate>
                    <h3>Profiles on this device</h3>
                    <ul className="book-list">
                      {data.profiles.map((entry) => (
                        <li key={entry.id} className="book-profile-row">
                          <Picture src={knownHero(entry.portraitId) ? portraitFor(knownHero(entry.portraitId)!) : null} alt="" />
                          <div>
                            <b>{entry.displayName}</b>
                            <span>Public code {entry.publicCode}</span>
                          </div>
                          {entry.id !== data.activeId ? <button type="button" className="btn-ghost small" disabled={busy} onClick={() => void send("/api/memories", "PATCH", { switchTo: entry.id })}>Switch</button> : <span>Active</span>}
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="btn-ghost" disabled={busy} onClick={() => void send("/api/memories", "POST")}>Create another profile</button>
                  </Plate>
                  <Plate>
                    <h3>Recovery and devices</h3>
                    <p className="small">Clearing data in this browser can remove access to this profile unless you keep a recovery credential or another linked device.</p>
                    <div className="overview-actions">
                      <button type="button" className="btn-ghost" disabled={busy} onClick={() => void send("/api/memories/recovery", "POST", {})}>Create recovery credential</button>
                      <button type="button" className="btn-ghost" disabled={busy} onClick={() => void send("/api/memories/transfer", "POST", {})}>Create device link</button>
                    </div>
                    <form onSubmit={(event) => { event.preventDefault(); const field = new FormData(event.currentTarget); void send("/api/memories/recovery", "POST", { code: String(field.get("code") ?? "") }); }}>
                      <label className="join-field">Recover or link <input name="code" aria-label="Recovery or transfer code" autoComplete="off" /></label>
                      <button className="btn-ghost" type="submit" disabled={busy}>Use recovery credential</button>
                      <button className="btn-ghost" type="button" disabled={busy} onClick={(event) => { const form = event.currentTarget.form; const field = form ? new FormData(form) : null; void send("/api/memories/transfer", "POST", { code: String(field?.get("code") ?? "") }); }}>Use transfer code</button>
                    </form>
                    {secret ? <p className="book-secret" role="status">{secret}</p> : null}
                    <ul className="book-list">
                      {book.devices.filter((device) => !device.revokedAt).map((device) => (
                        <li key={device.id}>
                          <b>{device.label}</b>
                          <span>{device.current ? "This browser" : "Linked"}</span>
                          <button type="button" className="btn-ghost small" disabled={busy} onClick={() => void send("/api/memories/devices", "DELETE", { deviceId: device.id })}>Revoke</button>
                        </li>
                      ))}
                    </ul>
                  </Plate>
                  <Plate>
                    <h3>Delete this profile</h3>
                    <form onSubmit={(event) => { event.preventDefault(); const field = new FormData(event.currentTarget); void send("/api/memories", "DELETE", { confirmation: String(field.get("confirmation") ?? "") }); }}>
                      <label className="join-field">Confirmation <input name="confirmation" aria-label="Type DELETE to confirm" placeholder="Type DELETE" /></label>
                      <button className="btn-ghost" type="submit" disabled={busy}>Delete profile</button>
                    </form>
                  </Plate>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </ScreenShell>
  );
}

function groupCosmetics(entries: Cosmetic[]): [string, Cosmetic[]][] {
  const order = ["portrait", "title", "badge", "background", "border", "theme", "card-back"];
  const groups = new Map<string, Cosmetic[]>();
  for (const entry of entries) {
    const list = groups.get(entry.category) ?? [];
    list.push(entry);
    groups.set(entry.category, list);
  }
  return [...groups.entries()].sort((a, b) => {
    const left = order.indexOf(a[0]);
    const right = order.indexOf(b[0]);
    return (left === -1 ? 99 : left) - (right === -1 ? 99 : right);
  });
}
