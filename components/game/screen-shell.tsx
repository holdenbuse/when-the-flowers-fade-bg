"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Filigree, Glyph } from "@/components/game/emblems";
import { useScore } from "@/components/game/runtime";
import type { AmbienceKey, ThemeKey } from "@/lib/presentation/audio";

/** Full-screen frame for menus and collections: painted backdrop, a way back, a title plate. */
export function ScreenShell({
  backdrop,
  title,
  kicker,
  back = "/",
  backLabel = "Main menu",
  theme = "menu",
  ambience = "hall",
  actions,
  children,
  className = "",
}: {
  backdrop: string;
  title: string;
  kicker?: string;
  back?: string | null;
  backLabel?: string;
  theme?: ThemeKey;
  ambience?: AmbienceKey;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  useScore(theme, ambience);
  return (
    <div className={`screen-shell ${className}`} style={{ "--backdrop": `url(${backdrop})` } as CSSProperties}>
      <span className="screen-backdrop" aria-hidden />
      <header className="screen-head">
        {back ? (
          <Link className="icon-btn screen-back" href={back} aria-label={backLabel} title={backLabel}>
            <Glyph name="arrow" size={18} />
          </Link>
        ) : <span />}
        <div className="screen-title">
          {kicker ? <span className="screen-kicker">{kicker}</span> : null}
          <h1>{title}</h1>
        </div>
        <div className="screen-actions">{actions}</div>
      </header>
      <main className="screen-body">{children}</main>
    </div>
  );
}

export function Plate({ children, className = "", as: Tag = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "aside" | "article" } & Record<string, unknown>) {
  return (
    <Tag className={`plate ${className}`} {...rest}>
      <Filigree />
      {children}
    </Tag>
  );
}
