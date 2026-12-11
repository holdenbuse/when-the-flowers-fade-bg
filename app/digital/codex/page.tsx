import { CodexScreen } from "@/components/game/codex-screen";
import { codexCatalog } from "@/digital/server/codex";

export const metadata = { title: "Codex · When the Flowers Fade" };

export default function CodexPage() {
  return <CodexScreen catalog={codexCatalog()} />;
}
