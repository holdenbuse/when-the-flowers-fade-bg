"use client";

import { useEffect, useSyncExternalStore } from "react";

export function subscribePreferences(callback: () => void) {
  window.addEventListener("wtff-prefs", callback);
  return () => window.removeEventListener("wtff-prefs", callback);
}

export function readPreference(key: string) {
  return localStorage.getItem(key) === "1";
}

export function writePreference(key: string, value: boolean) {
  localStorage.setItem(key, value ? "1" : "0");
  window.dispatchEvent(new Event("wtff-prefs"));
}

export function Preferences() {
  const large = useSyncExternalStore(subscribePreferences, () => readPreference("wtff-large"), () => false);
  const reduced = useSyncExternalStore(subscribePreferences, () => readPreference("wtff-motion"), () => false);
  useEffect(() => {
    document.documentElement.classList.toggle("large-text", large);
    document.documentElement.classList.toggle("reduced-motion", reduced);
  }, [large, reduced]);
  return null;
}
