type Bucket = { times: number[]; last: number };

const buckets = new Map<string, Bucket>();
const WINDOW_CLEANUP_MS = 10 * 60 * 1000;

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return req.headers.get("x-real-ip")?.trim().slice(0, 64) || "local";
}

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  for (const [k, b] of buckets) {
    if (now - b.last > WINDOW_CLEANUP_MS) buckets.delete(k);
  }
  let b = buckets.get(key);
  if (!b) {
    b = { times: [], last: now };
    buckets.set(key, b);
  }
  b.last = now;
  b.times = b.times.filter((t) => now - t < windowMs);
  if (b.times.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((b.times[0] + windowMs - now) / 1000));
    return { ok: false, retryAfter };
  }
  b.times.push(now);
  return { ok: true, retryAfter: 0 };
}
