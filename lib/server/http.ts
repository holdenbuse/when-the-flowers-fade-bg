import { NextResponse } from "next/server";
import type { DomainError } from "@/lib/domain/public";
import { authenticate } from "@/lib/server/auth";
import { getStore, type StoreResult } from "@/lib/server/store";

export async function requireUser(request?: Request): Promise<string | NextResponse> {
  const user = await authenticate(request);
  if (!user) {
    return NextResponse.json({ error: { code: "auth", message: "Sign in required." } }, { status: 401 });
  }
  return user;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

export function fromStore(result: StoreResult, success = 200): NextResponse {
  if (!result.ok) {
    const status = statusFor(result.error);
    return NextResponse.json({ error: result.error, snapshot: result.snapshot ?? null, viewer: result.viewer ?? null }, { status });
  }
  return NextResponse.json(
    {
      snapshot: result.snapshot ?? null,
      viewer: result.viewer ?? null,
      recoveryCode: result.recoveryCode ?? null,
      replayed: result.replayed ?? false,
      backupId: result.backupId ?? null,
    },
    { status: success },
  );
}

function statusFor(error: DomainError | undefined): number {
  switch (error?.code) {
    case "auth":
      return 401;
    case "not_member":
    case "display_readonly":
    case "not_host":
      return 403;
    case "invalid":
    case "expired":
    case "full":
      return 404;
    case "revision_conflict":
    case "command_id_reused":
      return 409;
    default:
      return 400;
  }
}

export function store() {
  return getStore();
}
