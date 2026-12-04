import assert from "node:assert/strict";
import test from "node:test";
import { validateBooking } from "../lib/booking-validation.ts";

const now = Date.parse("2026-01-01T10:00:00.000Z");
const validBooking = {
  fullName: "  Amélie Martin  ",
  email: "AMELIE@example.fr",
  phone: "+33 6 12 34 56 78",
  kind: "video",
  reason: "acne",
  scheduledAt: "2026-01-02T10:30:00.000Z",
  timeZone: "Europe/Paris",
  consent: true,
};

test("normalise les coordonnées valides et conserve le type de rendez-vous", () => {
  const result = validateBooking(validBooking, now);

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.fullName, "Amélie Martin");
    assert.equal(result.data.email, "amelie@example.fr");
    assert.equal(result.data.kind, "video");
  }
});

test("rejette un motif inconnu ou incompatible avec le type de rendez-vous", () => {
  const unknown = validateBooking({ ...validBooking, reason: "douleur thoracique" }, now);
  const inPersonOnly = validateBooking({ ...validBooking, reason: "grains", kind: "video" }, now);
  const allowed = validateBooking({ ...validBooking, reason: "grains", kind: "in_person" }, now);

  assert.equal(unknown.success, false);
  assert.equal(inPersonOnly.success, false);
  assert.equal(allowed.success, true);
});

test("accepte plusieurs motifs, dans l’ordre de la liste, sans doublon ni excès", () => {
  const several = validateBooking({ ...validBooking, reason: undefined, reasons: ["taches", "acne"] }, now);
  const duplicate = validateBooking({ ...validBooking, reasons: ["acne", "acne"] }, now);
  const tooMany = validateBooking({ ...validBooking, reasons: ["acne", "eczema", "taches", "cheveux", "autre"] }, now);
  const empty = validateBooking({ ...validBooking, reason: undefined, reasons: [] }, now);

  assert.equal(several.success, true);
  if (several.success) assert.equal(several.data.reason, "acne,taches");
  assert.equal(duplicate.success, false);
  assert.equal(tooMany.success, false);
  assert.equal(empty.success, false);
});

test("rejette une demande sans consentement", () => {
  const result = validateBooking({ ...validBooking, consent: false }, now);

  assert.equal(result.success, false);
});

test("rejette un créneau passé ou un fuseau horaire invalide", () => {
  const past = validateBooking({ ...validBooking, scheduledAt: "2025-12-31T10:30:00.000Z" }, now);
  const invalidZone = validateBooking({ ...validBooking, timeZone: "Mars/Base" }, now);

  assert.equal(past.success, false);
  assert.equal(invalidZone.success, false);
});

test("rejette les types inconnus et les champs anti-robot remplis", () => {
  const invalidType = validateBooking({ ...validBooking, kind: "instant_message" }, now);
  const bot = validateBooking({ ...validBooking, website: "spam" }, now);
  const impossibleDate = validateBooking({ ...validBooking, scheduledAt: "2026-02-31T10:30:00.000Z" }, now);
  const invalidPhone = validateBooking({ ...validBooking, phone: "----------" }, now);

  assert.equal(invalidType.success, false);
  assert.equal(bot.success, false);
  assert.equal(impossibleDate.success, false);
  assert.equal(invalidPhone.success, false);
});