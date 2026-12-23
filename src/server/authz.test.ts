import assert from "node:assert/strict";
import { test } from "node:test";
import { can, scopePlaceId, type AuthUser } from "./authz";

const superAdmin: AuthUser = { id: "u1", role: "super_admin", placeId: null, active: true };
const moderator: AuthUser = { id: "u2", role: "moderateur", placeId: null, active: true };
const pharmacistA: AuthUser = { id: "u3", role: "pharmacien", placeId: 10, active: true };
const pharmacistB: AuthUser = { id: "u4", role: "pharmacien", placeId: 20, active: true };
const inactive: AuthUser = { id: "u5", role: "super_admin", placeId: null, active: false };

const place = (placeId: number) => ({ type: "place" as const, placeId });

test("super_admin peut tout faire", () => {
  assert.equal(can(superAdmin, "user:manage", { type: "user" }), true);
  assert.equal(can(superAdmin, "place:write", place(99)), true);
  assert.equal(can(superAdmin, "settings:write", { type: "settings" }), true);
});

test("un compte inactif ne peut rien faire", () => {
  assert.equal(can(inactive, "place:read", place(10)), false);
  assert.equal(can(inactive, "user:manage", { type: "user" }), false);
});

test("moderateur gère les lieux et valide les demandes, mais pas les utilisateurs", () => {
  assert.equal(can(moderator, "place:write", place(10)), true);
  assert.equal(can(moderator, "change_request:review", { type: "change_request", placeId: 10 }), true);
  assert.equal(can(moderator, "announcement:write", { type: "announcement" }), true);
  assert.equal(can(moderator, "user:manage", { type: "user" }), false);
  assert.equal(can(moderator, "settings:write", { type: "settings" }), false);
});

test("pharmacien limité à sa propre pharmacie", () => {
  assert.equal(can(pharmacistA, "place:read", place(10)), true);
  assert.equal(can(pharmacistA, "place:read", place(20)), false);
  assert.equal(can(pharmacistA, "place:update_own", place(10)), true);
  assert.equal(can(pharmacistA, "place:update_own", place(20)), false);
  assert.equal(can(pharmacistA, "duty:read", { type: "duty", placeId: 10 }), true);
  assert.equal(can(pharmacistA, "duty:read", { type: "duty", placeId: 20 }), false);
  assert.equal(can(pharmacistA, "change_request:create", { type: "change_request", placeId: 10 }), true);
  assert.equal(can(pharmacistA, "change_request:create", { type: "change_request", placeId: 20 }), false);
});

test("pharmacien ne peut ni publier ni modérer ni gérer les annonces", () => {
  assert.equal(can(pharmacistA, "duty:write", { type: "duty", placeId: 10 }), false);
  assert.equal(can(pharmacistA, "change_request:review", { type: "change_request", placeId: 10 }), false);
  assert.equal(can(pharmacistA, "announcement:write", { type: "announcement" }), false);
  assert.equal(can(pharmacistA, "user:manage", { type: "user" }), false);
});

test("pharmacien sans place_id ou ressource non portée par un lieu est refusé", () => {
  assert.equal(can({ ...pharmacistA, placeId: null }, "place:read", place(10)), false);
  assert.equal(can(pharmacistA, "place:read", { type: "place" }), false);
});

test("scopePlaceId filtre uniquement les pharmaciens", () => {
  assert.equal(scopePlaceId(pharmacistB), 20);
  assert.equal(scopePlaceId(moderator), null);
  assert.equal(scopePlaceId(superAdmin), null);
});
