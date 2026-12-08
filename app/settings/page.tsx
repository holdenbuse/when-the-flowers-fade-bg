"use client";

import { useSyncExternalStore } from "react";
import { readPreference, subscribePreferences, writePreference } from "@/components/shell/preferences";

export default function SettingsPage() {
  const large = useSyncExternalStore(subscribePreferences, () => readPreference("wtff-large"), () => false);
  const reduced = useSyncExternalStore(subscribePreferences, () => readPreference("wtff-motion"), () => false);
  return (
    <div className="page stack">
      <section className="panel stack">
        <h1>Settings</h1>
        <p>These preferences stay in this browser. They do not change the adventure.</p>
        <label><input type="checkbox" checked={large} onChange={(event) => writePreference("wtff-large", event.target.checked)} /> Larger text</label>
        <label><input type="checkbox" checked={reduced} onChange={(event) => writePreference("wtff-motion", event.target.checked)} /> Reduce motion</label>
        <p>Controls aim for a 44 pixel touch size. Icons are paired with text. Family colors never stand in for the physical Fading tracker.</p>
      </section>
    </div>
  );
}
