"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="page page-narrow">
      <Panel tone="plum" title="The Magic Faltered" icon="wither" headingLevel={1}>
        <p>Something went wrong while drawing this screen. The adventure itself is kept on the server.</p>
        <div className="button-row">
          <button type="button" className="btn-primary" onClick={() => retry()}><Icon name="undo" size={18} />Try again</button>
          <Link className="btn secondary" href="/"><Icon name="castle" size={18} />Main menu</Link>
        </div>
      </Panel>
    </div>
  );
}
