import { characterById } from "@/lib/domain/characters";

type Size = "sm" | "md" | "lg" | "fill";

/** Every file under /art is a replaceable placeholder listed in public/art/manifest.json. */
export function portraitSrc(artKey: string | null | undefined): string | null {
  if (!artKey) return null;
  if (artKey.startsWith("enemy-") || artKey.startsWith("boss-")) return `/art/enemies/${artKey}.svg`;
  if (characterById(artKey)) return `/art/characters/${artKey}.svg`;
  return null;
}

export function Portrait({
  artKey,
  name,
  size = "md",
  round,
  className,
}: {
  artKey: string | null | undefined;
  name: string;
  family?: string;
  size?: Size;
  round?: boolean;
  className?: string;
}) {
  const src = portraitSrc(artKey);
  const classes = `portrait${size === "fill" ? "" : ` portrait-${size}`}${round ? " portrait-round" : ""}${className ? ` ${className}` : ""}`;
  if (!src) {
    return (
      <span className={classes} role="img" aria-label={`${name}, no portrait chosen`}>
        <svg viewBox="0 0 80 100" width="100%" height="100%" aria-hidden>
          <rect width="80" height="100" fill="#17281f" />
          <circle cx="40" cy="38" r="16" fill="#2b4633" />
          <path d="M12 100c2-24 14-36 28-36s26 12 28 36z" fill="#2b4633" />
          <text x="40" y="44" textAnchor="middle" fontSize="16" fill="#c9a35a" fontFamily="Georgia, serif">?</text>
        </svg>
      </span>
    );
  }
  return (
    <span className={classes}>
      {/* Static placeholder art. A plain image avoids the hosting image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={`${name} placeholder portrait`} loading="lazy" />
    </span>
  );
}
