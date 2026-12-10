import { DigitalBoard } from "@/components/digital/board";

export default async function DigitalSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DigitalBoard sessionId={id} />;
}
