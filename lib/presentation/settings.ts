"use client";

import { useSyncExternalStore } from "react";

export interface GameSettings {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
  voice: number;
  muted: boolean;
  animationSpeed: 0.75 | 1 | 1.5 | 2;
  reducedMotion: boolean;
  cinematics: boolean;
  dialogue: "normal" | "rare" | "off";
  largeText: boolean;
  dragToPlay: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  master: 0.8,
  music: 0.55,
  sfx: 0.8,
  ambience: 0.45,
  voice: 0.8,
  muted: false,
  animationSpeed: 1,
  reducedMotion: false,
  cinematics: true,
  dialogue: "normal",
  largeText: false,
  dragToPlay: true,
};

const KEY = "wtff-game-settings";
const EVENT = "wtff-game-settings";
let cache: GameSettings | null = null;
let cacheRaw: string | null = null;

function systemReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function readSettings(): GameSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  const raw = localStorage.getItem(KEY);
  if (cache && raw === cacheRaw) return cache;
  let parsed: Partial<GameSettings> = {};
  try {
    parsed = raw ? (JSON.parse(raw) as Partial<GameSettings>) : { reducedMotion: systemReducedMotion() || localStorage.getItem("wtff-motion") === "1", largeText: localStorage.getItem("wtff-large") === "1" };
  } catch {
    parsed = {};
  }
  cacheRaw = raw;
  cache = { ...DEFAULT_SETTINGS, ...parsed };
  return cache;
}

export function writeSettings(patch: Partial<GameSettings>): void {
  const next = { ...readSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  if (patch.reducedMotion !== undefined) localStorage.setItem("wtff-motion", patch.reducedMotion ? "1" : "0");
  if (patch.largeText !== undefined) localStorage.setItem("wtff-large", patch.largeText ? "1" : "0");
  window.dispatchEvent(new Event(EVENT));
  window.dispatchEvent(new Event("wtff-prefs"));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useGameSettings(): GameSettings {
  return useSyncExternalStore(subscribe, readSettings, () => DEFAULT_SETTINGS);
}

/** Scales a presentation duration by the player's speed setting. Reduced motion shortens it further. */
export function timing(ms: number, settings: GameSettings): number {
  const scaled = ms / settings.animationSpeed;
  return settings.reducedMotion ? Math.min(scaled, 220) : scaled;
}
