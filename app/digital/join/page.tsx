import { JoinDigital } from "@/components/digital/join-form";

export default async function JoinDigitalPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const params = await searchParams;
  return <JoinDigital initialCode={params.code ?? ""} />;
}
