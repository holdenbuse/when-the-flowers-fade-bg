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
      <Panel tone="forest" title="Pictures" icon="sparkle">
        <p>There is no upload button. Replace the picture file in the project, then redeploy. The app uses the first file it finds.</p>
        <ul className="bullet-list">
          <li><span><strong>Characters.</strong> <code>public/art/characters/&lt;id&gt;.webp</code> — orin, rowan, mira, tilly, white-prince, old-stranger, and arthur. About 768 × 1024.</span></li>
          <li><span><strong>Enemies.</strong> <code>public/art/enemies/&lt;id&gt;.webp</code> — the enemy id, such as N01. About 768 × 768.</span></li>
          <li><span><strong>Bosses.</strong> <code>public/art/bosses/&lt;id&gt;.webp</code> — the boss id, such as hollow-king. About 1280 × 1280.</span></li>
        </ul>
        <p className="small muted">Keep the filename exactly and replace the webp. If that file is missing, the older svg or a silhouette is shown. The full list is in ARTWORK_GUIDE.md.</p>
      </Panel>
    </div>
  );
}
