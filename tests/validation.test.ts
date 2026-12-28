import test from "node:test";
import assert from "node:assert/strict";
import { accountRequestSchema, passwordChangeSchema, personPatchSchema, profileUpdateSchema, registerSchema, slugSchema, tripPatchSchema, tripSchema } from "../src/lib/validation";

test("tripPatchSchema only returns supplied keys and applies no defaults", () => {
  const parsed = tripPatchSchema.parse({ title: "Nieuwe titel" });
  assert.deepEqual(parsed, { title: "Nieuwe titel" });
  assert.equal("countries" in parsed, false);
  assert.equal("requireApproval" in parsed, false);
  assert.equal("timezone" in parsed, false);
});

test("tripPatchSchema can explicitly clear nullable fields", () => {
  const parsed = tripPatchSchema.parse({ summary: null, authorId: null });
  assert.deepEqual(parsed, { summary: null, authorId: null });
});

test("tripSchema still applies create defaults", () => {
  const parsed = tripSchema.parse({ title: "Reis", slug: "reis" });
  assert.deepEqual(parsed.countries, []);
  assert.deepEqual(parsed.cities, []);
  assert.equal(parsed.timezone, "Europe/Brussels");
  assert.equal(parsed.requireApproval, true);
});

test("personPatchSchema does not apply defaults", () => {
  const parsed = personPatchSchema.parse({ displayName: "Jan" });
  assert.deepEqual(parsed, { displayName: "Jan" });
  assert.equal("isPublic" in parsed, false);
});

test("slugSchema rejects uppercase, spaces and leading hyphens", () => {
  assert.equal(slugSchema.safeParse("vives-china-2027").success, true);
  assert.equal(slugSchema.safeParse("Vives-China").success, false);
  assert.equal(slugSchema.safeParse("met spatie").success, false);
  assert.equal(slugSchema.safeParse("-start").success, false);
  assert.equal(slugSchema.safeParse("a").success, false);
});

test("registerSchema requires a password of at least 10 characters", () => {
  assert.equal(registerSchema.safeParse({ token: "0123456789", name: "Jan", password: "short" }).success, false);
  assert.equal(
    registerSchema.safeParse({ token: "0123456789", name: "Jan", password: "long-enough-pw" }).success,
    true,
  );
});

test("profileUpdateSchema normalises email and requires a name", () => {
  const parsed = profileUpdateSchema.parse({ name: "  Jan Peeters  ", email: "  Jan@Example.COM " });
  assert.equal(parsed.name, "Jan Peeters");
  assert.equal(parsed.email, "jan@example.com");
  assert.equal(profileUpdateSchema.safeParse({ name: "J", email: "jan@example.com" }).success, false);
  assert.equal(profileUpdateSchema.safeParse({ name: "Jan", email: "not-an-email" }).success, false);
});

test("passwordChangeSchema requires current password and a 10-character new password", () => {
  assert.equal(passwordChangeSchema.safeParse({ currentPassword: "old", newPassword: "123456789" }).success, false);
  assert.equal(passwordChangeSchema.safeParse({ currentPassword: "", newPassword: "1234567890" }).success, false);
  assert.equal(passwordChangeSchema.safeParse({ currentPassword: "old", newPassword: "1234567890" }).success, true);
});

test("accountRequestSchema validates name, email and reason", () => {
  const ok = accountRequestSchema.parse({ name: "Jan", email: " Jan@Example.com ", reason: "Ik wil mijn reis documenteren." });
  assert.equal(ok.email, "jan@example.com");
  assert.equal(accountRequestSchema.safeParse({ name: "J", email: "jan@example.com", reason: "lang genoeg tekst" }).success, false);
  assert.equal(accountRequestSchema.safeParse({ name: "Jan", email: "fout", reason: "lang genoeg tekst" }).success, false);
  assert.equal(accountRequestSchema.safeParse({ name: "Jan", email: "jan@example.com", reason: "kort" }).success, false);
});
