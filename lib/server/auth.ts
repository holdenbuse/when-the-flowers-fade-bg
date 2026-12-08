import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";

export const USER_COOKIE = "wtff_uid";

function secret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const directory = path.join(process.cwd(), ".data");
  const file = path.join(directory, "auth-secret");
  try {
    return readFileSync(file, "utf8");
  } catch {
    mkdirSync(directory, { recursive: true });
    const created = randomBytes(32).toString("hex");
    writeFileSync(file, created, { mode: 0o600 });
    return created;
  }
}

export function signUser(id: string): string {
  const mac = createHmac("sha256", secret()).update(id).digest("hex");
  return `${id}.${mac}`;
}

export function readUser(token: string | undefined): string | null {
  if (!token) return null;
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return null;
  const id = token.slice(0, separator);
  const mac = token.slice(separator + 1);
  const expected = createHmac("sha256", secret()).update(id).digest("hex");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return id;
}

export async function authenticate(request?: Request): Promise<string | null> {
  const header = request?.headers.get("authorization");
  if (header?.startsWith("Bearer ") && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
    const { data } = await supabase.auth.getUser(header.slice(7));
    if (data.user?.id) return data.user.id;
  }
  const jar = await cookies();
  return readUser(jar.get(USER_COOKIE)?.value);
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  };
}
