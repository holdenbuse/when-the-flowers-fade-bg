import { FAMILY_COLORS } from "@/lib/domain/characters";

export function Portrait({ artKey, name, family }: { artKey: string; name: string; family: string }) {
  const file = artKey.startsWith("enemy-") || artKey.startsWith("boss-") ? `/art/enemies/${artKey}.svg` : null;
  if (file) {
    return (
      // Static placeholder art. A plain image avoids the hosting image optimizer.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={file} alt={`${name} placeholder portrait`} width={72} height={90} />
    );
  }
  const color = FAMILY_COLORS[family] ?? "#65536F";
  const seed = [...artKey].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const petal = 8 + (seed % 5);
  return (
    <svg viewBox="0 0 80 80" role="img" aria-label={`${name} placeholder portrait`} width="72" height="72">
      <rect width="80" height="80" rx="12" fill="#f7f1e2" />
      <rect x="4" y="4" width="72" height="72" rx="10" fill="none" stroke="#b49b63" strokeWidth="2" />
      <circle cx="40" cy="36" r={petal + 6} fill={color} opacity="0.9" />
      <circle cx="40" cy="36" r={petal} fill="#e1d1ad" />
      <path d={`M40 20 C${48 + (seed % 6)} 28 48 40 40 48 C32 40 ${32 - (seed % 6)} 28 40 20Z`} fill={color} />
      <text x="40" y="70" textAnchor="middle" fontSize="8" fill="#263A30">{name.slice(0, 14)}</text>
    </svg>
  );
}
