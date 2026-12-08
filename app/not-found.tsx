import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";

export default function NotFound() {
  return (
    <div className="page page-narrow">
      <Panel tone="parchment" title="A Corridor That Isn’t There" icon="map" headingLevel={1} vines>
        <p>This page is not part of the castle. The adventure may have ended, or the link may be mistyped.</p>
        <div className="button-row">
          <Link className="btn btn-primary" href="/"><Icon name="castle" size={18} />Main menu</Link>
          <Link className="btn secondary" href="/join"><Icon name="key" size={18} />Join Adventure</Link>
        </div>
      </Panel>
    </div>
  );
}
