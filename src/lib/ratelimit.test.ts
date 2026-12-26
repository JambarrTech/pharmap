import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, rateLimit } from "./ratelimit";

test("rateLimit bloque après la limite et renvoie retryAfter", async () => {
  const key = `test:${crypto.randomUUID()}`;
  assert.equal((await rateLimit(key, 2, 60_000)).ok, true);
  assert.equal((await rateLimit(key, 2, 60_000)).ok, true);
  const blocked = await rateLimit(key, 2, 60_000);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfter >= 1 && blocked.retryAfter <= 60);
});

test("rateLimit isole les clés", async () => {
  const a = `test-a:${crypto.randomUUID()}`;
  const b = `test-b:${crypto.randomUUID()}`;
  assert.equal((await rateLimit(a, 1, 60_000)).ok, true);
  assert.equal((await rateLimit(b, 1, 60_000)).ok, true);
  assert.equal((await rateLimit(a, 1, 60_000)).ok, false);
});

test("rateLimit utilise Upstash quand configuré et échoue fermé sur erreur", async () => {
  const prevFetch = globalThis.fetch;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  let calls = 0;
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    calls += 1;
    const cmd = JSON.parse(String(init?.body));
    assert.equal(cmd[0], "EVAL");
    return new Response(JSON.stringify({ result: [1, 0] }), { status: 200 });
  }) as typeof fetch;
  process.env.UPSTASH_REDIS_REST_URL = "https://upstash.example";
  process.env.UPSTASH_REDIS_REST_TOKEN = "token";
  try {
    assert.equal((await rateLimit(`upstash:${crypto.randomUUID()}`, 5, 60_000)).ok, true);
    assert.equal(calls, 1);
    globalThis.fetch = (async () => new Response("boom", { status: 500 })) as typeof fetch;
    const blocked = await rateLimit(`failclosed:${crypto.randomUUID()}`, 5, 60_000);
    assert.equal(blocked.ok, false);
    assert.ok(blocked.retryAfter >= 1);
  } finally {
    globalThis.fetch = prevFetch;
    if (url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = url;
    if (token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = token;
  }
});

test("clientIp ignore les en-têtes spoofés sans TRUST_PROXY", () => {
  const prev = process.env.TRUST_PROXY;
  const req = new Request("https://pharmap.example/api/bootstrap", {
    headers: { "x-forwarded-for": "1.2.3.4", "x-real-ip": "5.6.7.8" },
  });
  try {
    delete process.env.TRUST_PROXY;
    assert.equal(clientIp(req), "local");
    process.env.TRUST_PROXY = "1";
    assert.equal(clientIp(req), "1.2.3.4");
    const bad = new Request("https://pharmap.example/api/bootstrap", {
      headers: { "x-forwarded-for": "evil-host-name" },
    });
    assert.equal(clientIp(bad), "unknown");
  } finally {
    if (prev === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = prev;
  }
});
