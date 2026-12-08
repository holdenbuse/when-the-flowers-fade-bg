import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

export const USER_COOKIE = "wtff_seat";

const SEAT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  };
}

export function readSeat(token: string | undefined): string | null {
  if (!token || !SEAT.test(token)) return null;
  return token.toLowerCase();
}

/** This browser is the seat. There is no account and no sign-in. */
export async function authenticate(request?: Request): Promise<string | null> {
  const header = request?.headers.get("x-wtff-seat");
  const fromHeader = readSeat(header ?? undefined);
  if (fromHeader) return fromHeader;
  const jar = await cookies();
  return readSeat(jar.get(USER_COOKIE)?.value);
}

export async function ensureSeat(request?: Request): Promise<string> {
  const existing = await authenticate(request);
  if (existing) return existing;
  const id = randomUUID();
  const jar = await cookies();
  jar.set(USER_COOKIE, id, cookieOptions());
  return id;
}
