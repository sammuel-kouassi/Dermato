import assert from "node:assert/strict";
import test from "node:test";
import { buildSlots, isCallOpen, zonedToUtc, type AvailabilityRule } from "../lib/schedule.ts";
import { hashManageToken, isManageTokenShape, manageTokenFor } from "../lib/tokens.ts";

// Lundi 7 décembre 2026, 08:00 à Abidjan (GMT).
const monday = "2026-12-07";
const now = Date.parse("2026-12-07T08:00:00.000Z");
const rules: AvailabilityRule[] = [
  { weekday: 1, startTime: "08:30", endTime: "12:30", slotMinutes: 30 },
  { weekday: 1, startTime: "14:30", endTime: "15:30", slotMinutes: 30 },
];

test("convertit une heure locale en instant UTC, quel que soit le fuseau", () => {
  assert.equal(new Date(zonedToUtc(monday, "08:30", "Africa/Abidjan")).toISOString(), "2026-12-07T08:30:00.000Z");
  assert.equal(new Date(zonedToUtc("2026-07-06", "08:30", "Europe/Paris")).toISOString(), "2026-07-06T06:30:00.000Z");
});

test("découpe les plages horaires en créneaux et respecte le délai de prévenance", () => {
  const [day] = buildSlots({ from: monday, days: 1, rules, exceptions: [], taken: [], now, minNoticeMinutes: 120 });
  // 08:30 à 09:30 sont à moins de 2 h : exclus. 10:00 → 12:00 puis 14:30, 15:00.
  assert.deepEqual(day.slots.map((slot) => slot.slice(11, 16)), ["10:00", "10:30", "11:00", "11:30", "12:00", "14:30", "15:00"]);
});

test("retire les créneaux déjà réservés et les jours de fermeture", () => {
  const taken = ["2026-12-07T10:30:00.000Z"];
  const days = buildSlots({
    from: monday, days: 8, rules, taken, now, minNoticeMinutes: 0,
    exceptions: [{ startsOn: "2026-12-14", endsOn: "2026-12-14" }],
  });
  assert.equal(days[0].slots.includes("2026-12-07T10:30:00.000Z"), false);
  assert.equal(days[0].slots.length, 9);
  assert.deepEqual(days[1].slots, []); // mardi : aucune plage
  assert.deepEqual(days[7].slots, []); // lundi suivant : fermé
});

test("la salle d'appel n'ouvre que 15 minutes avant et ferme une heure après", () => {
  const start = "2026-12-07T10:00:00.000Z";
  assert.equal(isCallOpen(start, Date.parse("2026-12-07T09:40:00.000Z")), false);
  assert.equal(isCallOpen(start, Date.parse("2026-12-07T09:46:00.000Z")), true);
  assert.equal(isCallOpen(start, Date.parse("2026-12-07T11:01:00.000Z")), false);
});

test("le lien patient est stable, non devinable et seule son empreinte est stockée", () => {
  const secret = "x".repeat(32);
  const token = manageTokenFor("1b4e28ba-2fa1-41d2-883f-0016d3cca427", secret);
  assert.equal(isManageTokenShape(token), true);
  assert.equal(token, manageTokenFor("1b4e28ba-2fa1-41d2-883f-0016d3cca427", secret));
  assert.notEqual(token, manageTokenFor("1b4e28ba-2fa1-41d2-883f-0016d3cca427", "y".repeat(32)));
  assert.notEqual(hashManageToken(token), token);
  assert.equal(isManageTokenShape("../../etc"), false);
});
