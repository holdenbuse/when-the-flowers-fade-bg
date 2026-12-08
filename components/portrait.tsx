"use client";

import { useState } from "react";
import { artworkSources } from "@/lib/ui/art";

type Size = "sm" | "md" | "lg" | "fill";

function Fallback({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 80 100" width="100%" height="100%" aria-hidden>
      <rect width="80" height="100" fill="#17281f" />
      <circle cx="40" cy="38" r="16" fill="#2b4633" />
      <path d="M12 100c2-24 14-36 28-36s26 12 28 36z" fill="#2b4633" />
      <text x="40" y="44" textAnchor="middle" fontSize="16" fill="#c9a35a" fontFamily="Georgia, serif">{name.slice(0, 1)}</text>
    </svg>
  );
}

export function Portrait({
  artKey,
  name,
  boss = false,
  size = "md",
  round,
  className,
}: {
  artKey: string | null | undefined;
  name: string;
  family?: string;
  boss?: boolean;
  size?: Size;
  round?: boolean;
  className?: string;
}) {
  const sources = artworkSources(artKey, boss);
  const [index, setIndex] = useState(0);
  const classes = `portrait${size === "fill" ? "" : ` portrait-${size}`}${round ? " portrait-round" : ""}${className ? ` ${className}` : ""}`;
  const src = sources[index];
  if (!src) {
    return (
      <span className={classes} role="img" aria-label={`${name}, portrait unavailable`}>
        <Fallback name={name} />
      </span>
    );
  }
  return (
    <span className={classes}>
      {/* Replaceable artwork. A plain image avoids the hosting image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" onError={() => setIndex((current) => current + 1)} />
      <span className="visually-hidden">{name}</span>
    </span>
  );
}
