import { NextResponse } from "next/server";
import { joinDigital } from "@/digital/server/sessions";
import { ensureDigitalController } from "@/digital/server/http";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const controllerId = await ensureDigitalController();
    const { id } = await context.params;
    const result = await joinDigital(id, controllerId);
    if (!result.ok) return NextResponse.json({ error: { message: result.message }, view: result.view }, { status: 409 });
    return NextResponse.json({ view: result.view });
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "The castle did not answer.";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
