import { NextResponse } from "next/server";
import { ensureSeat } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  await ensureSeat();
  return NextResponse.json({ ok: true });
}
