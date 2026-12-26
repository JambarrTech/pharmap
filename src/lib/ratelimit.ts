type Bucket = { times: number[]; last: number };
export type RateLimitResult = { ok: boolean; retryAfter: number };

const buckets = new Map<string, Bucket>();
const WINDOW_CLEANUP_MS = 10 * 60 * 1000;
const MAX_BUCKETS = 20_000;

const EVAL_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local oldestAt = tonumber(oldest[2]) or now
  return {0, math.max(1, math.ceil((oldestAt + window - now) / 1000))}
end
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
return {1, 0}
`;

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6 = /^[0-9a-fA-F:]{2,45}$/;
function isIp(v: string): boolean {
  return IPV4.test(v) || (IPV6.test(v) && v.includes(":"));
}

export function clientIp(req: Request): string {
  if (process.env.TRUST_PROXY !== "1") return "local";
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0].trim();
    if (isIp(first)) return first.slice(0, 64);
  }
  const real = req.headers.get("x-real-ip")?.trim() ?? "";
  if (isIp(real)) return real.slice(0, 64);
  return "unknown";
}

function memoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  for (const [k, b] of buckets) {
    if (now - b.last > WINDOW_CLEANUP_MS) buckets.delete(k);
  }
  if (buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (oldest !== undefined) buckets.delete(oldest);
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

async function upstashRateLimit(
  url: string,
  token: string,
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  const member = `${now}-${crypto.randomUUID()}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", EVAL_SCRIPT, "1", `rl:${key}`, String(now), String(windowMs), String(limit), member]),
    signal: AbortSignal.timeout(1500),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`upstash ${res.status}`);
  const data = (await res.json()) as { result?: [number, number] };
  if (!Array.isArray(data.result)) throw new Error("upstash invalid result");
  return { ok: data.result[0] === 1, retryAfter: Math.max(0, Number(data.result[1]) || 0) };
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      return await upstashRateLimit(url, token, key, limit, windowMs);
    } catch {
      return { ok: false, retryAfter: 30 };
    }
  }
  return memoryRateLimit(key, limit, windowMs);
}
