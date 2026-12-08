import { JoinForm } from "@/components/adventure/join-form";

export default async function JoinCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinForm initialCode={code.toUpperCase()} />;
}
