import { DigitalBoard } from "@/components/digital/board";
import { GameScreen } from "@/components/game/game-screen";

export default async function DigitalSessionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { id } = await params;
  const { classic } = await searchParams;
  if (classic === "1") return <div className="classic-board"><DigitalBoard sessionId={id} /></div>;
  return <GameScreen sessionId={id} />;
}
