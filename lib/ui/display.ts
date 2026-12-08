import type { Phase, PublicPlayer, PublicSnapshot } from "@/lib/domain/public";

export const ROUND_PHASES: { id: Phase; label: string; short: string }[] = [
  { id: "preparation", label: "Preparation", short: "Prepare" },
  { id: "action", label: "Your Turn", short: "Your turn" },
  { id: "enemy", label: "Enemies", short: "Enemies" },
];

const PHASE_LABELS: Record<Phase, string> = {
  lobby: "Lobby",
  setup: "Table Setup",
  preparation: "Preparation",
  intention: "Your Turn",
  action: "Your Turn",
  library: "Your Turn",
  enemy: "Enemies",
  cleanup: "Preparation",
  results: "Results",
};

export function phaseLabel(phase: Phase): string {
  return PHASE_LABELS[phase] ?? phase;
}

export function phaseTrackIndex(phase: Phase): number {
  if (phase === "action" || phase === "intention" || phase === "library") return 1;
  if (phase === "enemy") return 2;
  if (phase === "preparation" || phase === "cleanup") return 0;
  return -1;
}

export function roman(value: number): string {
  return ["", "I", "II", "III", "IV", "V", "VI"][value] ?? String(value);
}

export function roomLabel(name: string | null | undefined): string {
  if (!name) return "No room";
  return name.replace("Placeholder — ", "");
}

export function playerLabel(player: PublicPlayer): string {
  return player.characterName ?? `Seat ${player.seat}`;
}

export function readiness(snapshot: PublicSnapshot): { ready: number; total: number } {
  const lobby = snapshot.status === "lobby";
  const seated = snapshot.players.filter((player) => player.characterId);
  return {
    ready: seated.filter((player) => (lobby ? player.ready : player.phaseReady)).length,
    total: lobby ? snapshot.settings?.playerCount ?? seated.length : seated.length,
  };
}

export function mentionsFading(text: string | null | undefined): boolean {
  return Boolean(text && text.toLowerCase().includes("fading"));
}

export const FAMILY_LABELS: Record<string, string> = {
  nature: "Nature",
  crystal: "Crystal",
  spirit: "Spirit",
  royal: "Royal",
  fading: "Fading",
};
