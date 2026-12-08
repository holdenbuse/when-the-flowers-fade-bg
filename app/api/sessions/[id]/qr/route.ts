import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const { id } = await context.params;
  const sessions = store();
  await sessions.absorb(id);
  const result = sessions.snapshot(id, user);
  if (!result.ok || !result.snapshot) return NextResponse.json({ error: result.error }, { status: 403 });
  const origin = new URL(request.url).origin;
  const dataUrl = await QRCode.toDataURL(`${origin}/join/${result.snapshot.joinCode}`, { margin: 1, width: 280 });
  return NextResponse.json({ dataUrl, joinCode: result.snapshot.joinCode });
}
