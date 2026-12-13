import { journalResponse } from "@/app/api/memories/route";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await context.params;
  return journalResponse(request, sessionId);
}
