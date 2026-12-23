import assert from "node:assert/strict";
import { test } from "node:test";
import { generateOtp, hashOtp, normalizePhone, otpMatches } from "./otp";

test("normalizePhone accepte les formats sénégalais usuels", () => {
  assert.equal(normalizePhone("77 123 45 67"), "221771234567");
  assert.equal(normalizePhone("+221 77 123 45 67"), "221771234567");
  assert.equal(normalizePhone("221771234567"), "221771234567");
});

test("normalizePhone refuse un numéro invalide", () => {
  assert.throws(() => normalizePhone("12345"));
});

test("generateOtp produit toujours 6 chiffres", () => {
  for (let i = 0; i < 100; i++) assert.match(generateOtp(), /^\d{6}$/);
});

test("hashOtp est déterministe et dépend du numéro et du code", () => {
  const a = hashOtp("221771234567", "123456");
  assert.equal(a, hashOtp("221771234567", "123456"));
  assert.notEqual(a, hashOtp("221771234567", "654321"));
  assert.notEqual(a, hashOtp("221781234567", "123456"));
});

test("otpMatches vérifie le code sans exposition en clair", () => {
  const phone = "221771234567";
  const hash = hashOtp(phone, "123456");
  assert.equal(otpMatches(phone, "123456", hash), true);
  assert.equal(otpMatches(phone, "000000", hash), false);
});
