import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

export const DIGITAL_COOKIE = "wtff_digital";

const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function digitalController(): Promise<string | null> {
  const jar = await cookies();
  const value = jar.get(DIGITAL_COOKIE)?.value;
  return value && TOKEN.test(value) ? value.toLowerCase() : null;
}

export async function ensureDigitalController(): Promise<string> {
  const existing = await digitalController();
  if (existing) return existing;
  const id = randomUUID();
  const jar = await cookies();
  jar.set(DIGITAL_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
  return id;
}
