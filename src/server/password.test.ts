import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, strongPassword, verifyPassword } from "./password";

test("hashPassword produit un hash scrypt salé vérifiable", async () => {
  const hash = await hashPassword("Tivaouane-2026!");
  assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(await verifyPassword("Tivaouane-2026!", hash), true);
  assert.equal(await verifyPassword("mauvais-mot-de-passe", hash), false);
});

test("hashPassword utilise un sel unique", async () => {
  const a = await hashPassword("MemeMotDePasse!");
  const b = await hashPassword("MemeMotDePasse!");
  assert.notEqual(a, b);
});

test("verifyPassword refuse les formats invalides", async () => {
  assert.equal(await verifyPassword("x", "plaintext"), false);
  assert.equal(await verifyPassword("x", "scrypt$zz$aa"), false);
  assert.equal(await verifyPassword("x", ""), false);
});

test("strongPassword impose 10 caractères minimum", () => {
  assert.equal(strongPassword("court"), false);
  assert.equal(strongPassword("Tivaouane2026"), true);
  assert.equal(strongPassword("x".repeat(257)), false);
});
