import type { CollectionIdentity } from "@/lib/presentation/cards";

const EMBLEMS: Record<CollectionIdentity["emblem"], React.ReactNode> = {
  seed: (
    <>
      <path d="M12 21c0-6 0-9 0-12" strokeWidth="1.6" />
      <path d="M12 12c-4 0-6.5-2.6-6.5-6.5C9.5 5.5 12 8 12 12z" fill="currentColor" fillOpacity=".35" />
      <path d="M12 9.5c3.6 0 6-2.3 6-5.8-3.6 0-6 2.3-6 5.8z" fill="currentColor" fillOpacity=".35" />
    </>
  ),
  "star-book": (
    <>
      <path d="M3 18.5c3-1.4 6-1.4 9 .5 3-1.9 6-1.9 9-.5V7c-3-1.4-6-1.4-9 .5C9 5.6 6 5.6 3 7z" />
      <path d="M12 7.5V19" />
      <path d="M12 1.6l.9 2 2.1.2-1.6 1.4.5 2.1-1.9-1.1-1.9 1.1.5-2.1L9 3.8l2.1-.2z" fill="currentColor" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity=".4" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="6.3" />
    </>
  ),
  "fractured-seal": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5l-1.5 5 3 2.5-2 4 1.5 5.5" strokeWidth="1.8" />
      <path d="M8 9.5c1.5 1 1.5 3 0 4M16 9.5c-1.5 1-1.5 3 0 4" />
    </>
  ),
  crown: (
    <>
      <path d="M3.5 17.5l-1-10 5 4.5L12 4l4.5 8 5-4.5-1 10z" fill="currentColor" fillOpacity=".35" />
      <path d="M4 20.5h16" strokeWidth="2" />
      <circle cx="12" cy="4" r="1.2" fill="currentColor" />
    </>
  ),
  hero: (
    <>
      <path d="M12 2.8l7.5 3v6.4c0 4.4-3.2 7.8-7.5 9-4.3-1.2-7.5-4.6-7.5-9V5.8z" />
      <path d="M12 7.5l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="currentColor" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21v-8" strokeWidth="1.8" />
      <path d="M12 13c-4.5 0-7-2.5-7-6.5 4.5 0 7 2.5 7 6.5zM12 13c4.5 0 7-2.5 7-6.5-4.5 0-7 2.5-7 6.5z" fill="currentColor" fillOpacity=".3" />
    </>
  ),
  crack: (
    <>
      <path d="M12 2l-2 6 3 3-3 4 2 7" strokeWidth="2" />
      <path d="M7 6l3 2M15 13l3-1M9 17l-3 1" />
    </>
  ),
};

export function CollectionEmblem({ emblem, size = 22, className }: { emblem: CollectionIdentity["emblem"]; size?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {EMBLEMS[emblem]}
    </svg>
  );
}

const GLYPHS: Record<string, React.ReactNode> = {
  growth: <path d="M12 21V11M12 11c-4 0-6-2-6-6 4 0 6 2 6 6zM12 14c3.5 0 5.5-2 5.5-5.5-3.5 0-5.5 2-5.5 5.5z" />,
  radiance: <><circle cx="12" cy="12" r="3.6" fill="currentColor" fillOpacity=".5" /><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.4 2.4M16.3 16.3l2.4 2.4M5.3 18.7l2.4-2.4M16.3 7.7l2.4-2.4" /></>,
  resonance: <><path d="M12 2.5l6 6-6 13-6-13z" fill="currentColor" fillOpacity=".35" /><path d="M6 8.5h12M12 2.5v19" /></>,
  ward: <path d="M12 2.8l7.5 3v6.4c0 4.4-3.2 7.8-7.5 9-4.3-1.2-7.5-4.6-7.5-9V5.8z" fill="currentColor" fillOpacity=".3" />,
  heal: <><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor" fillOpacity=".3" /><path d="M12 10v5M9.5 12.5h5" /></>,
  momentum: <><path d="M4 18L18 4M18 4h-5M18 4v5" strokeWidth="2" /><path d="M4 13l5 5" /></>,
  petal: <path d="M12 21c-5-3-6.5-7.5-4.5-12C9 6 11 4 12 3c1 1 3 3 4.5 6 2 4.5.5 9-4.5 12z" fill="currentColor" fillOpacity=".35" />,
  fate: <><circle cx="12" cy="12" r="6.5" fill="currentColor" fillOpacity=".25" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="2" fill="currentColor" /></>,
  echo: <><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="6" strokeOpacity=".7" /><circle cx="12" cy="12" r="9" strokeOpacity=".4" /></>,
  harmony: <><circle cx="8.5" cy="12" r="5" /><circle cx="15.5" cy="12" r="5" /></>,
  fading: <><path d="M12 21v-7M12 14c-3 0-5-2.5-5-6 1.5-2.5 3.5-4 5-5 1.5 1 3.5 2.5 5 5 0 3.5-2 6-5 6z" strokeDasharray="2 2" /><path d="M5 20l14-14" strokeOpacity=".6" /></>,
  exhaust: <><circle cx="12" cy="12" r="8.5" /><path d="M7 12h10" strokeWidth="2" /></>,
  reaction: <path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" fill="currentColor" fillOpacity=".4" />,
  pierce: <><path d="M3 21L19 5M19 5h-5M19 5v5" strokeWidth="2" /><path d="M12 3v4M17 12h4" strokeOpacity=".6" /></>,
  ap: <><circle cx="12" cy="12" r="8" fill="currentColor" fillOpacity=".25" /><path d="M12 6v6l4 2" /></>,
  mana: <path d="M12 2.5c4 5 6.5 8.5 6.5 12a6.5 6.5 0 01-13 0c0-3.5 2.5-7 6.5-12z" fill="currentColor" fillOpacity=".35" />,
  essence: <><path d="M12 2.5l7 9.5-7 9.5L5 12z" fill="currentColor" fillOpacity=".35" /><path d="M5 12h14" /></>,
  hp: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor" fillOpacity=".45" />,
  sword: <><path d="M14.5 3.5H20.5V9.5L9 21 3 15z" fill="currentColor" fillOpacity=".25" /><path d="M6 12l6 6M3 21l3-3" /></>,
  eye: <><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity=".5" /></>,
  summon: <><circle cx="12" cy="12" r="8" strokeDasharray="3 2" /><path d="M12 8v8M8 12h8" /></>,
  sweep: <><path d="M3 17c4-8 14-8 18 0" strokeWidth="2" /><path d="M6 13l-2 4.5 4.5-.5M18 13l2 4.5-4.5-.5" /><path d="M12 6v4" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" strokeWidth="2" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" strokeWidth="1.8" />,
  map: <><path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z" /><path d="M9 3.5v14.5M15 6v14.5" /></>,
  book: <><path d="M3 5.5c3-1.4 6-1.4 9 .5 3-1.9 6-1.9 9-.5V19c-3-1.4-6-1.4-9 .5-3-1.9-6-1.9-9-.5z" /><path d="M12 6v13.5" /></>,
  scroll: <><path d="M6 4h11a2 2 0 012 2v12a2 2 0 01-2 2H8" /><path d="M6 4a2 2 0 00-2 2v1h4V6a2 2 0 00-2-2zM8 20a2 2 0 01-2-2v-1h4" /><path d="M10 9h6M10 12.5h6" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  speaker: <><path d="M4 9.5h4l5-4v13l-5-4H4z" fill="currentColor" fillOpacity=".3" /><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></>,
  mute: <><path d="M4 9.5h4l5-4v13l-5-4H4z" fill="currentColor" fillOpacity=".3" /><path d="M17 9.5l5 5M22 9.5l-5 5" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" fill="currentColor" fillOpacity=".3" /></>,
  lily: <><path d="M12 21v-6" /><path d="M12 15c-1.5-3-1.5-7 0-11 1.5 4 1.5 8 0 11zM12 15c-3-1-6-3.5-7-7.5 4 .5 6.5 3.5 7 7.5zM12 15c3-1 6-3.5 7-7.5-4 .5-6.5 3.5-7 7.5z" fill="currentColor" fillOpacity=".3" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor" fillOpacity=".25" /><path d="M8 10.5V8a4 4 0 018 0v2.5" /></>,
  crown: <><path d="M3.5 17.5l-1-10 5 4.5L12 4l4.5 8 5-4.5-1 10z" fill="currentColor" fillOpacity=".35" /><path d="M4 20.5h16" /></>,
  door: <><path d="M5 21V5a7 7 0 0114 0v16" /><path d="M3 21h18" /><circle cx="14.5" cy="13" r=".9" fill="currentColor" /></>,
  history: <><path d="M3.5 12a8.5 8.5 0 102.5-6" /><path d="M3 3.5v4h4M12 7.5V12l3 2" /></>,
  play: <path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor" fillOpacity=".4" />,
  pause: <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" fillOpacity=".4" />,
  hourglass: <><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14c3 0 5 1.8 5.5 5" /></>,
  check: <path d="M4.5 12.5l5 5 10-11" strokeWidth="2.2" />,
  arrow: <path d="M4 12h15M13 6l6 6-6 6" strokeWidth="2" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5l5 5" strokeWidth="2" /></>,
  wifi: <><path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.5 16a5 5 0 017 0" /><circle cx="12" cy="19.5" r="1.2" fill="currentColor" /></>,
  sparkle: <path d="M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5-7.5-2 7.5-2z" fill="currentColor" fillOpacity=".4" />,
  skull: <><path d="M12 3c-4.5 0-7.5 3-7.5 7 0 2.5 1.2 4.2 3 5.2V19h9v-3.8c1.8-1 3-2.7 3-5.2 0-4-3-7-7.5-7z" fill="currentColor" fillOpacity=".25" /><circle cx="9" cy="11" r="1.6" fill="currentColor" /><circle cx="15" cy="11" r="1.6" fill="currentColor" /></>,
};

export function Glyph({ name, size = 16, className, title }: { name: string; size?: number; className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      {GLYPHS[name] ?? GLYPHS.eye}
    </svg>
  );
}

/** Gold filigree corners that frame a panel without covering its content. */
export function Filigree({ className }: { className?: string }) {
  const corner = (
    <svg viewBox="0 0 60 60" width="60" height="60" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M2 58V20C2 10 10 2 20 2h38" />
      <path d="M8 50V22c0-8 6-14 14-14h28" strokeOpacity=".6" />
      <path d="M14 14c4 0 6 2 6 6-4 0-6-2-6-6z" fill="currentColor" fillOpacity=".5" />
      <circle cx="44" cy="8" r="1.8" fill="currentColor" />
      <circle cx="8" cy="44" r="1.8" fill="currentColor" />
      <path d="M22 4c2 3 5 4 8 4M4 22c3 2 4 5 4 8" strokeOpacity=".7" />
    </svg>
  );
  return (
    <span className={`filigree${className ? ` ${className}` : ""}`} aria-hidden>
      <span className="fil fil-tl">{corner}</span>
      <span className="fil fil-tr">{corner}</span>
      <span className="fil fil-bl">{corner}</span>
      <span className="fil fil-br">{corner}</span>
    </span>
  );
}
