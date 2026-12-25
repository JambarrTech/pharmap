import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSameOrigin } from "./request-security";

const url = "https://pharmap.example/api/admin/login";

test("même origine acceptée via Origin", () => {
  const req = new Request(url, { method: "POST", headers: { origin: "https://pharmap.example" } });
  assert.equal(assertSameOrigin(req), null);
});

test("origine étrangère refusée avec 403", () => {
  const req = new Request(url, { method: "POST", headers: { origin: "https://evil.example" } });
  const res = assertSameOrigin(req);
  assert.equal(res?.status, 403);
});

test("referer étranger refusé", () => {
  const req = new Request(url, { method: "POST", headers: { referer: "https://evil.example/page" } });
  assert.equal(assertSameOrigin(req)?.status, 403);
});

test("sec-fetch-site cross-site refusé sans origin/referer", () => {
  const req = new Request(url, { method: "POST", headers: { "sec-fetch-site": "cross-site" } });
  assert.equal(assertSameOrigin(req)?.status, 403);
});

test("appel sans en-tête de navigateur autorisé", () => {
  const req = new Request(url, { method: "POST" });
  assert.equal(assertSameOrigin(req), null);
});

test("comparaison contre Host/x-forwarded-proto", () => {
  const req = new Request("http://localhost:3100/api/admin/login", {
    method: "POST",
    headers: { host: "127.0.0.1:3100", origin: "http://127.0.0.1:3100" },
  });
  assert.equal(assertSameOrigin(req), null);
  const cross = new Request("http://localhost:3100/api/admin/login", {
    method: "POST",
    headers: { host: "127.0.0.1:3100", origin: "http://localhost:3100" },
  });
  assert.equal(assertSameOrigin(cross)?.status, 403);
});
