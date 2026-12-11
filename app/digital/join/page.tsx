import { JoinScreen } from "@/components/game/join-screen";

export default async function JoinDigitalPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const params = await searchParams;
  return <JoinScreen initialCode={params.code ?? ""} />;
}
