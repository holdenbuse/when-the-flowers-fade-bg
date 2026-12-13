import { LobbyScreen } from "@/components/game/lobby-screen";

export default async function LobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <LobbyScreen code={decodeURIComponent(code)} />;
}
