"use client";

import { useEffect } from "react";
import { audio, type AmbienceKey, type ThemeKey } from "@/lib/presentation/audio";
import { useGameSettings } from "@/lib/presentation/settings";

/** Global presentation runtime: unlocks audio on the first gesture and keeps settings applied. */
export function GameRuntime() {
  const settings = useGameSettings();
  useEffect(() => {
    const unlock = () => audio().unlock();
    window.addEventListener("pointerdown", unlock, { capture: true });
    window.addEventListener("keydown", unlock, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, []);
  useEffect(() => {
    audio().applySettings(settings);
    const root = document.documentElement;
    root.classList.toggle("reduced-motion", settings.reducedMotion);
    root.classList.toggle("large-text", settings.largeText);
    root.style.setProperty("--anim-speed", String(settings.animationSpeed));
  }, [settings]);
  return null;
}

/** Declares the music and ambience a screen wants. The director crossfades between requests. */
export function useScore(theme: ThemeKey, ambience: AmbienceKey = "none", fading = 0) {
  useEffect(() => {
    const director = audio();
    director.setTheme(theme);
    director.setAmbience(ambience);
  }, [theme, ambience]);
  useEffect(() => {
    audio().setFading(fading);
  }, [fading]);
}

export function sfx(...args: Parameters<ReturnType<typeof audio>["sfx"]>) {
  audio().sfx(...args);
}
