import type { CSSProperties } from "react";

/** Decorative only. Every ornament is hidden from assistive technology. */

export function Lily({ size = 64, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={`ornament ${className ?? ""}`} style={style} aria-hidden focusable="false">
      <path d="M60 118c-2-22 2-40 10-56" stroke="#4f6b3a" strokeWidth="3" fill="none" />
      <path d="M62 96c-16-4-30-14-38-30 18 2 32 12 38 30z" fill="#486b38" />
      <path d="M66 86c14-8 28-10 42-6-10 12-26 14-42 6z" fill="#5b7d45" />
      <g transform="translate(70 50)">
        <path d="M0 0C-6-18-4-36 6-50 12-34 10-16 0 0z" fill="#f6efe2" stroke="#d6c3a2" strokeWidth="1.2" />
        <path d="M0 0C-18-8-34-6-46 6-30 14-14 12 0 0z" fill="#f3eadb" stroke="#d6c3a2" strokeWidth="1.2" />
        <path d="M0 0C18-6 34-2 44 12 28 18 12 14 0 0z" fill="#efe4d1" stroke="#d6c3a2" strokeWidth="1.2" />
        <path d="M0 0C-12 10-16 26-10 40 2 30 4 14 0 0z" fill="#e9dcc6" stroke="#d6c3a2" strokeWidth="1.2" />
        <path d="M0 0C14 10 20 24 18 38 6 30 0 16 0 0z" fill="#f1e7d6" stroke="#d6c3a2" strokeWidth="1.2" />
        <path d="M0 0c-4-6-2-14 2-20M0 0c4-6 10-10 16-10M0 0c-6-2-12-2-18 2" stroke="#d9a25c" strokeWidth="1.4" fill="none" />
        <circle cx="2" cy="-20" r="2.2" fill="#b0642e" />
        <circle cx="16" cy="-10" r="2.2" fill="#b0642e" />
        <circle cx="-18" cy="2" r="2.2" fill="#b0642e" />
        <path d="M0 0C-3-6-3-10 0-14" stroke="#e7b9c8" strokeWidth="3" fill="none" opacity=".7" />
      </g>
    </svg>
  );
}

export function Wisteria({ height = 120, className, style }: { height?: number; className?: string; style?: CSSProperties }) {
  const blossoms = [
    [30, 14, 7], [20, 22, 6.5], [38, 24, 6.5], [27, 32, 6.4], [16, 36, 5.6], [36, 38, 6],
    [24, 46, 5.6], [32, 52, 5.4], [20, 58, 5], [28, 64, 4.8], [24, 74, 4.2], [30, 82, 3.6], [26, 90, 3],
  ];
  return (
    <svg viewBox="0 0 56 100" height={height} width={(height * 56) / 100} className={`ornament ${className ?? ""}`} style={style} aria-hidden focusable="false">
      <path d="M28 0c2 30-2 60-2 92" stroke="#5d4a37" strokeWidth="1.6" fill="none" />
      <path d="M30 6c8-4 16-2 22 4-8 4-16 2-22-4zM26 8c-8-4-16-2-22 6 8 2 16 0 22-6z" fill="#55753f" />
      {blossoms.map(([x, y, r], index) => (
        <g key={index}>
          <circle cx={x} cy={y} r={r} fill={index % 3 === 0 ? "#9a7bc0" : index % 3 === 1 ? "#b597d6" : "#7e62a8"} />
          <circle cx={(x ?? 0) - 1.2} cy={(y ?? 0) - 1.2} r={(r ?? 0) * 0.45} fill="#d9c7ee" opacity=".7" />
        </g>
      ))}
    </svg>
  );
}

export function VineCorner({ corner, size = 120, className }: { corner: "tl" | "tr" | "bl" | "br"; size?: number; className?: string }) {
  const flip = {
    tl: "",
    tr: "scale(-1 1) translate(-160 0)",
    bl: "scale(1 -1) translate(0 -160)",
    br: "scale(-1 -1) translate(-160 -160)",
  }[corner];
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className={`ornament vine-corner vine-${corner} ${className ?? ""}`} aria-hidden focusable="false">
      <g transform={flip}>
        <path d="M4 150C10 90 40 40 150 6" stroke="#4b5f33" strokeWidth="3" fill="none" />
        <path d="M18 104c20-30 50-58 92-80" stroke="#c9a35a" strokeWidth="1.4" fill="none" opacity=".75" />
        {[
          [30, 98, -30], [46, 70, -50], [70, 46, -20], [98, 28, -60], [124, 16, -10], [18, 124, 20], [58, 60, 30],
        ].map(([x, y, r], index) => (
          <path key={index} d="M0 0c6-10 18-12 26-8-6 10-18 12-26 8z" fill={index % 2 ? "#5d7f44" : "#476936"} transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
        <g transform="translate(26 34) scale(.55)">
          <path d="M0 0C-6-18-4-36 6-50 12-34 10-16 0 0z" fill="#f6efe2" />
          <path d="M0 0C-18-8-34-6-46 6-30 14-14 12 0 0z" fill="#efe5d4" />
          <path d="M0 0C18-6 34-2 44 12 28 18 12 14 0 0z" fill="#ece0cc" />
          <path d="M0 0C-3-6-3-10 0-14" stroke="#e7b9c8" strokeWidth="4" fill="none" />
          <circle cx="2" cy="-20" r="3" fill="#b0642e" />
        </g>
        {[[88, 12], [104, 40], [140, 34]].map(([x, y], index) => (
          <g key={index} transform={`translate(${x} ${y})`}>
            <circle r="4" fill="#d79ab6" />
            <circle r="1.6" fill="#f6e1ea" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function Flourish({ className, width = 220 }: { className?: string; width?: number }) {
  return (
    <svg viewBox="0 0 220 20" width={width} height={(width * 20) / 220} className={`ornament flourish ${className ?? ""}`} aria-hidden focusable="false">
      <path d="M4 10h80M136 10h80" stroke="currentColor" strokeWidth="1.2" />
      <path d="M84 10c8-8 18-8 26 0-8 8-18 8-26 0zM110 10c8-8 18-8 26 0-8 8-18 8-26 0z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M110 2l4 8-4 8-4-8z" fill="currentColor" />
      <circle cx="4" cy="10" r="2" fill="currentColor" />
      <circle cx="216" cy="10" r="2" fill="currentColor" />
    </svg>
  );
}

export function PetalDrift({ count = 7 }: { count?: number }) {
  return (
    <div className="petal-drift" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="petal" style={{ "--i": index } as CSSProperties} />
      ))}
    </div>
  );
}

export function FrameCorners() {
  return (
    <span className="frame-corners" aria-hidden>
      <span /><span /><span /><span />
    </span>
  );
}
