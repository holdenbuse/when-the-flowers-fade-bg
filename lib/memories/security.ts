import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function pepper(): { value: string; configured: boolean } {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 16) return { value: secret, configured: true };
  return { value: "wtff-dev-pepper-not-for-production", configured: false };
}

export function scryptCost(): number {
  const fromEnv = Number(process.env.MEMORIES_SCRYPT_N);
  if (Number.isInteger(fromEnv) && fromEnv >= 1024) return fromEnv;
  return process.env.NODE_ENV === "test" ? 1024 : 16384;
}

export function generateSecret(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function generateCode(length: number): string {
  let out = "";
  while (out.length < length) {
    for (const byte of randomBytes(length)) {
      out += ALPHABET[byte % ALPHABET.length]!;
      if (out.length === length) break;
    }
  }
  return out;
}

export function groupCode(code: string, size = 4): string {
  return code.replace(new RegExp(`.{1,${size}}`, "g"), (part) => part).match(new RegExp(`.{1,${size}}`, "g"))?.join("-") ?? code;
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z2-9]/g, "");
}

export function lookupHash(secret: string): string {
  return createHmac("sha256", pepper().value).update(`lookup:${secret}`).digest("hex");
}

export function deviceHash(token: string): string {
  return createHmac("sha256", pepper().value).update(`device:${token}`).digest("hex");
}

export function hashSecret(secret: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(secret, salt, 32, { N: scryptCost(), r: 8, p: 1 });
  return `s1$${scryptCost()}$${salt.toString("hex")}$${key.toString("hex")}`;
}

export function verifySecret(secret: string, stored: string): boolean {
  const [version, costText, saltHex, keyHex] = stored.split("$");
  if (version !== "s1" || !costText || !saltHex || !keyHex) return false;
  const cost = Number(costText);
  if (!Number.isInteger(cost) || cost < 1024) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(secret, salt, expected.length, { N: cost, r: 8, p: 1 });
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

/** Spends the same scrypt work when the code does not match a stored credential. */
export function dummyVerify(): void {
  verifySecret("missing", hashSecret("missing"));
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function deviceCookieOptions(nodeEnv = process.env.NODE_ENV) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: nodeEnv === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  };
}

export const DEVICE_COOKIE = "wtff_device";
export const ACTIVE_COOKIE = "wtff_profile";
