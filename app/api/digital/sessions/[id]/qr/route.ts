import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { readDigital } from "@/digital/server/sessions";
import { digitalController } from "@/digital/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllerId = await digitalController();
    if (!controllerId) return NextResponse.json({ error: { message: "This browser has no digital seat." } }, { status: 401 });
    const { id } = await context.params;
    const view = await readDigital(id, controllerId);
    if (!view) return NextResponse.json({ error: { message: "This digital adventure is not on this server." } }, { status: 404 });
    const origin = new URL(request.url).origin;
    const dataUrl = await QRCode.toDataURL(`${origin}/digital/join?code=${id}`, { margin: 1, width: 280 });
    return NextResponse.json({ dataUrl });
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "The join code could not be drawn.";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
