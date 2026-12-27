import assert from "node:assert/strict";
import { test } from "node:test";
import { generateOtpCode, hashOtpCode, isOtpCode, isUuid, OTP_LENGTH } from "./otp";
import { DEFAULT_ALERT_EMAIL, alertRecipient } from "./email-alerts";

test("generateOtpCode produit un code numérique à 12 caractères", () => {
  const a = generateOtpCode();
  const b = generateOtpCode();
  assert.equal(a.length, OTP_LENGTH);
  assert.equal(isOtpCode(a), true);
  assert.equal(isOtpCode(b), true);
  assert.notEqual(a, b);
  assert.equal(isOtpCode("12345678901"), false);
  assert.equal(isOtpCode("12345678901a"), false);
  assert.equal(isOtpCode(123456789012), false);
});

test("hashOtpCode est déterministe et dépend du code", () => {
  assert.match(hashOtpCode("123456789012"), /^[0-9a-f]{64}$/);
  assert.equal(hashOtpCode("123456789012"), hashOtpCode("123456789012"));
  assert.notEqual(hashOtpCode("123456789012"), hashOtpCode("123456789013"));
});

test("isUuid valide les identifiants de défi", () => {
  assert.equal(isUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid(42), false);
});

test("alertRecipient cible jambarrtech@gmail.com par défaut", () => {
  assert.equal(DEFAULT_ALERT_EMAIL, "jambarrtech@gmail.com");
  const prev = process.env.ALERT_EMAIL;
  delete process.env.ALERT_EMAIL;
  assert.equal(alertRecipient(), "jambarrtech@gmail.com");
  if (prev !== undefined) process.env.ALERT_EMAIL = prev;
});
