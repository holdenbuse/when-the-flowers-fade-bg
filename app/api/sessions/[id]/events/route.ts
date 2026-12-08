import { requireUser, store } from "@/lib/server/http";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const { id } = await context.params;
  const sessions = store();
  await sessions.absorb(id);
  const current = sessions.snapshot(id, user);
  if (!current.ok || !current.snapshot) {
    return NextResponse.json({ error: current.error }, { status: 403 });
  }
  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (revision: number) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ revision })}\n\n`));
      };
      send(current.snapshot!.revision);
      unsubscribe = sessions.subscribe(id, send);
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);
      const close = () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      request.signal.addEventListener("abort", close);
    },
    cancel() {
      unsubscribe();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
