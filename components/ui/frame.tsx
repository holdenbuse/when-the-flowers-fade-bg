import type { ReactNode } from "react";
import { Flourish, FrameCorners, VineCorner } from "@/components/ui/ornaments";
import { Icon, type IconName } from "@/components/ui/icons";

type Tone = "parchment" | "forest" | "plum" | "night";

export function Panel({
  tone = "forest",
  title,
  icon,
  kicker,
  vines,
  className,
  children,
  as: Tag = "section",
  headingLevel = 2,
  label,
}: {
  tone?: Tone;
  title?: ReactNode;
  icon?: IconName;
  kicker?: ReactNode;
  vines?: boolean;
  className?: string;
  children?: ReactNode;
  as?: "section" | "div" | "aside" | "article" | "nav" | "header" | "form";
  headingLevel?: 1 | 2 | 3;
  label?: string;
}) {
  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3";
  return (
    <Tag className={`frame frame-${tone}${className ? ` ${className}` : ""}`} aria-label={label}>
      <FrameCorners />
      {vines ? (
        <>
          <VineCorner corner="tl" size={86} />
          <VineCorner corner="br" size={86} />
        </>
      ) : null}
      {title ? (
        <header className="frame-head">
          {kicker ? <p className="kicker">{kicker}</p> : null}
          <Heading className="frame-title">
            {icon ? <Icon name={icon} size={20} /> : null}
            {title}
          </Heading>
          <Flourish width={150} />
        </header>
      ) : null}
      {children}
    </Tag>
  );
}

export function ScreenTitle({ title, subtitle, level = 1, id }: { title: ReactNode; subtitle?: ReactNode; level?: 1 | 2; id?: string }) {
  const Heading = `h${level}` as "h1" | "h2";
  return (
    <header className="screen-title">
      <Heading id={id}>{title}</Heading>
      {subtitle ? <p className="screen-subtitle">{subtitle}</p> : null}
      <Flourish width={240} />
    </header>
  );
}

export function Plaque({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="plaque">
      <div className="plaque-inner">
        <span className="plaque-gem" aria-hidden />
        <div>
          <div className="plaque-text">{children}</div>
          {sub ? <div className="plaque-sub">{sub}</div> : null}
        </div>
        <span className="plaque-gem" aria-hidden />
      </div>
    </div>
  );
}

export function PlaceholderTag({ children = "Placeholder art" }: { children?: ReactNode }) {
  return <span className="placeholder-tag">{children}</span>;
}

export function SceneArt({ name, alt, className }: { name: "castle-night" | "archive" | "garden-gate"; alt: string; className?: string }) {
  return (
    <figure className={`scene-art${className ? ` ${className}` : ""}`}>
      {/* Static placeholder illustration. A plain image keeps it replaceable without the hosting image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/art/scenes/${name}.svg`} alt={alt} />
      <PlaceholderTag>Placeholder scene</PlaceholderTag>
    </figure>
  );
}

export function StatPill({ icon, label, value, tone }: { icon: IconName; label: string; value: ReactNode; tone?: "hp" | "ward" | "ap" | "mana" | "essence" }) {
  return (
    <span className={`stat-pill${tone ? ` stat-${tone}` : ""}`}>
      <Icon name={icon} size={16} />
      <span className="stat-pill-label">{label}</span> <b>{value}</b>
    </span>
  );
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const ratio = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max));
  return (
    <span className="meter" role="img" aria-label={`${label} ${value} of ${max}`}>
      <span className="meter-fill" style={{ width: `${ratio * 100}%` }} />
    </span>
  );
}
