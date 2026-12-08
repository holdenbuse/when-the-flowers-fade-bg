import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { USER_COOKIE, cookieOptions, readUser, signUser } from "@/lib/server/auth";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export async function POST() {
  const jar = await cookies();
  const existing = readUser(jar.get(USER_COOKIE)?.value);
  if (!existing) {
    jar.set(USER_COOKIE, signUser(randomUUID()), cookieOptions());
  }
  return NextResponse.json({ ok: true });
}
