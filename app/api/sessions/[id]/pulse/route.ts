import { NextResponse } from "next/server";
import { requireUser, store } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  const { id } = await context.params;
  const ok = await store().pulse(id, user);
  if (!ok) return NextResponse.json({ error: { code: "not_member", message: "You are not part of this adventure." } }, { status: 403 });
  return NextResponse.json({ ok: true });
}
