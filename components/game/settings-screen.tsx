"use client";

import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { SettingsPanel } from "@/components/game/settings-panel";

export function SettingsScreen() {
  return (
    <ScreenShell backdrop="/art/environments/grand-hall.webp" title="Settings" kicker="Saved in this browser">
      <Plate className="settings-plate">
        <SettingsPanel />
      </Plate>
      <Plate className="settings-plate art-note">
        <h2>Pictures</h2>
        <p className="small">Art lives in the project, not in this browser. Replace a file and redeploy to change it.</p>
        <ul className="small">
          <li><code>public/art/sprites/&lt;hero&gt;.webp</code>: full-body hero cut-outs for the stage.</li>
          <li><code>public/art/enemy-sprites/&lt;id&gt;.webp</code>: enemy cut-outs such as <code>N01</code>.</li>
          <li><code>public/art/boss-sprites/&lt;boss-id&gt;.webp</code>: optional boss cut-outs. Without one, the framed illustration from <code>public/art/bosses</code> is shown.</li>
          <li><code>public/art/environments/*.webp</code>: room backdrops.</li>
        </ul>
        <p className="small muted">The full list is in ARTWORK_GUIDE.md.</p>
      </Plate>
    </ScreenShell>
  );
}
