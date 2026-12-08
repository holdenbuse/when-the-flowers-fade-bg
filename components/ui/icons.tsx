import type { SVGProps } from "react";

export type IconName =
  | "castle"
  | "book"
  | "party"
  | "gear"
  | "heart"
  | "ward"
  | "ap"
  | "mana"
  | "essence"
  | "lily"
  | "swords"
  | "scroll"
  | "key"
  | "crown"
  | "moon"
  | "hourglass"
  | "chest"
  | "lock"
  | "check"
  | "arrow"
  | "copy"
  | "link"
  | "door"
  | "flag"
  | "undo"
  | "pause"
  | "play"
  | "leaf"
  | "sparkle"
  | "eye"
  | "home"
  | "bookmark"
  | "plus"
  | "quill"
  | "lantern"
  | "wither"
  | "dice"
  | "map"
  | "close"
  | "question";

const PATHS: Record<IconName, React.ReactNode> = {
  castle: (
    <>
      <path d="M3 21V10l2-1.5L7 10v3h2V7l3-3 3 3v6h2v-3l2-1.5 2 1.5v11z" />
      <path d="M10 21v-4a2 2 0 0 1 4 0v4M12 4V1.8M12 1.8l2 .8-2 .8" />
    </>
  ),
  book: (
    <>
      <path d="M3 5.5C5.5 4.3 8.5 4.3 12 6c3.5-1.7 6.5-1.7 9-.5V19c-2.5-1.2-5.5-1.2-9 .5-3.5-1.7-6.5-1.7-9-.5z" />
      <path d="M12 6v13.5" />
    </>
  ),
  party: (
    <>
      <circle cx="12" cy="8" r="3" />
      <circle cx="5.5" cy="9.5" r="2.2" />
      <circle cx="18.5" cy="9.5" r="2.2" />
      <path d="M6.5 20c.4-3.3 2.6-5.2 5.5-5.2s5.1 1.9 5.5 5.2M1.8 18.5c.3-2.2 1.6-3.4 3.6-3.4M22.2 18.5c-.3-2.2-1.6-3.4-3.6-3.4" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5l1.6 2.6 3-.6.6 3 2.6 1.6-1.4 2.9 1.4 2.9-2.6 1.6-.6 3-3-.6L12 21.5l-1.6-2.6-3 .6-.6-3-2.6-1.6 1.4-2.9-1.4-2.9 2.6-1.6.6-3 3 .6z" />
    </>
  ),
  heart: <path d="M12 20.5S3.5 15 3.5 9A4.5 4.5 0 0 1 12 6.8 4.5 4.5 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5z" />,
  ward: (
    <>
      <path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" />
      <path d="M12 7.5c1.8 1.6 1.8 4.4 0 6-1.8-1.6-1.8-4.4 0-6zM8.5 11h7" />
    </>
  ),
  ap: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
    </>
  ),
  mana: (
    <>
      <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
      <circle cx="12" cy="12" r="1.4" />
    </>
  ),
  essence: (
    <>
      <path d="M12 2.5l6.5 7-6.5 12-6.5-12z" />
      <path d="M5.5 9.5h13M12 2.5l-2.5 7 2.5 12 2.5-12z" />
    </>
  ),
  lily: (
    <>
      <path d="M12 21v-7" />
      <path d="M12 14c-1.8-2.4-1.8-6.6 0-10 1.8 3.4 1.8 7.6 0 10z" />
      <path d="M12 14c-3-.3-6.2-2.6-7.5-6.5 3.4.2 6 2.4 7.5 6.5zM12 14c3-.3 6.2-2.6 7.5-6.5-3.4.2-6 2.4-7.5 6.5z" />
      <path d="M12 18c-1.5-1.5-3.5-2-5-1.6M12 18c1.5-1.5 3.5-2 5-1.6" />
    </>
  ),
  swords: (
    <>
      <path d="M4 3l9.5 9.5M3 4l9.5 9.5M3 3h2.5L3 5.5zM20 3l-9.5 9.5M21 4l-9.5 9.5M21 3h-2.5L21 5.5z" />
      <path d="M6.5 15.5l2 2M15.5 17.5l2-2M7.5 16.5L4 20M16.5 16.5L20 20" />
    </>
  ),
  scroll: (
    <>
      <path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V4z" />
      <path d="M6 4a2 2 0 0 0-2 2v1.5h2M9.5 8.5h6M9.5 12h6M9.5 15.5h4" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="12" r="4" />
      <path d="M11.5 12H21M17.5 12v3M20.5 12v2" />
    </>
  ),
  crown: (
    <>
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" />
      <path d="M5 21h14" />
    </>
  ),
  moon: <path d="M15.5 3.5A8.5 8.5 0 1 0 20.5 15 7 7 0 0 1 15.5 3.5z" />,
  hourglass: (
    <>
      <path d="M6 2.5h12M6 21.5h12M7.5 2.5c0 5 9 5 9 9.5s-9 4.5-9 9.5M16.5 2.5c0 5-9 5-9 9.5s9 4.5 9 9.5" />
    </>
  ),
  chest: (
    <>
      <path d="M3 10a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9H3z" />
      <path d="M3 11.5h18M10.5 10h3v3.5h-3z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5" />
    </>
  ),
  check: <path d="M4.5 12.5l5 5 10-11" />,
  arrow: <path d="M4 12h15M13.5 6l6 6-6 6" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="12" rx="1.5" />
      <path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5v10A1.5 1.5 0 0 0 6 16.5h2.5" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7L12 6.3" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3.5 3.5a4 4 0 0 0 5.7 5.7l1.5-1.5" />
    </>
  ),
  door: (
    <>
      <path d="M5 21V9a7 7 0 0 1 14 0v12z" />
      <path d="M12 2v19M9.5 13.5v1M14.5 13.5v1M3 21h18" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V3M5 4h12l-2.5 4L17 12H5" />
    </>
  ),
  undo: <path d="M9 7L4.5 11.5 9 16M4.5 11.5H15a5 5 0 0 1 0 10h-3" />,
  pause: <path d="M8.5 5v14M15.5 5v14" />,
  play: <path d="M7 4.5l12 7.5-12 7.5z" />,
  leaf: (
    <>
      <path d="M4 20c0-9 6-15 16-16-1 10-7 16-16 16z" />
      <path d="M4 20L14 10" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z" />
      <path d="M19 3v3M17.5 4.5h3" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  home: (
    <>
      <path d="M3 11l9-7.5 9 7.5" />
      <path d="M5.5 9.5V20.5h13V9.5M10 20.5v-5.5h4v5.5" />
    </>
  ),
  bookmark: <path d="M6 3h12v18l-6-4.5L6 21z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  quill: (
    <>
      <path d="M20.5 3.5C12 4 6.5 9.5 5 18.5c6-1 11.5-5 15.5-15z" />
      <path d="M3.5 20.5L13 11" />
    </>
  ),
  lantern: (
    <>
      <path d="M9 3.5h6M12 1.5v2M8 6.5h8l-1 1.5v8l1 1.5H8l1-1.5V8z" />
      <path d="M12 10c1.2 1 1.2 3 0 4-1.2-1-1.2-3 0-4zM7.5 21h9M12 17.5V21" />
    </>
  ),
  wither: (
    <>
      <path d="M12 21v-6.5c0-2 1-3 2.5-4" />
      <path d="M14.5 10.5c2.3-1.5 3.3-3.9 2.8-6.5-2.6.5-4.3 2.4-4.6 4.9M12 14.5c-1.9-.5-3.7-2.4-3.9-5 2.4.1 4 1.6 4.4 3.6" />
      <path d="M6 21h12M9.5 6.5l1.2 1.2M18 13l1.2.8" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <circle cx="8.5" cy="8.5" r="1" />
      <circle cx="15.5" cy="15.5" r="1" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  map: (
    <>
      <path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5z" />
      <path d="M9 3.5V18M15 6v14.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5M12 17v.5" />
    </>
  ),
};

export function Icon({ name, size = 22, title, ...rest }: { name: IconName; size?: number; title?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      className="icon"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}

export const STAT_ICONS: Record<string, IconName> = {
  hp: "heart",
  maxHp: "heart",
  ward: "ward",
  ap: "ap",
  mana: "mana",
  essence: "essence",
  marks: "sparkle",
  growth: "leaf",
  resonance: "mana",
  radiance: "ap",
};
