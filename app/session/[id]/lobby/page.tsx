import { Table } from "@/components/session/table";

export default async function LobbyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Table sessionId={id} view="lobby" />;
}
