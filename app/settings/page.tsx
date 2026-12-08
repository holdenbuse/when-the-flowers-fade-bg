"use client";

import { useSyncExternalStore } from "react";
import { readPreference, subscribePreferences, writePreference } from "@/components/shell/preferences";
import { Panel, ScreenTitle } from "@/components/ui/frame";

export default function SettingsPage() {
  const large = useSyncExternalStore(subscribePreferences, () => readPreference("wtff-large"), () => false);
  const reduced = useSyncExternalStore(subscribePreferences, () => readPreference("wtff-motion"), () => false);
  return (
    <div className="page page-narrow stack">
      <ScreenTitle title="Settings" subtitle="Preferences for this browser" />
      <Panel tone="parchment" title="Comfort & Accessibility" icon="gear" vines>
        <p>These preferences stay in this browser. They do not change the adventure.</p>
        <label className="check-row">
          <input type="checkbox" checked={large} onChange={(event) => writePreference("wtff-large", event.target.checked)} />
          <span>Larger text</span>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={reduced} onChange={(event) => writePreference("wtff-motion", event.target.checked)} />
          <span>Reduce motion (stops drifting petals and blooming animations)</span>
        </label>
        <p className="small muted">Controls aim for a 48 pixel touch size. Icons are paired with text. Family colors never stand in for the physical Fading tracker.</p>
      </Panel>
    </div>
  );
}
