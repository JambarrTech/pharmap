import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { assertSameOrigin } from "./request-security";

export function invalidatePublicCache(): void {
  revalidateTag("bootstrap");
}

const NO_STORE = { "Cache-Control": "no-store" };

export async function guardMutation(
  req: Request,
  bucket: string,
  limit = 30,
  windowMs = 60_000,
): Promise<NextResponse | null> {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const check = await rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  if (!check.ok) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(check.retryAfter) } },
    );
  }
  return null;
}

export async function guardRead(
  req: Request,
  bucket: string,
  limit = 120,
  windowMs = 60_000,
): Promise<NextResponse | null> {
  const check = await rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  if (!check.ok) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(check.retryAfter) } },
    );
  }
  return null;
}
