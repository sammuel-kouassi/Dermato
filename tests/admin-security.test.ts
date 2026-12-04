import assert from "node:assert/strict";
import test from "node:test";
import {
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "../lib/admin-security.ts";
import { validateAppointmentUpdate } from "../lib/admin-validation.ts";

const sessionSecret = "a-long-random-admin-session-secret-for-tests";
const sessionStart = Date.parse("2026-01-01T10:00:00.000Z");

test("vérifie le mot de passe sans accepter une configuration trop faible", () => {
  assert.equal(verifyAdminPassword("a-secure-password-123", "a-secure-password-123"), true);
  assert.equal(verifyAdminPassword("wrong-password", "a-secure-password-123"), false);
  assert.equal(verifyAdminPassword("short", "short"), false);
});

test("signe une session et rejette les jetons altérés ou expirés", () => {
  const token = createAdminSessionToken(sessionSecret, sessionStart);

  assert.equal(verifyAdminSessionToken(token, sessionSecret, sessionStart), true);
  assert.equal(verifyAdminSessionToken(token, "another-secret-that-is-long-enough"), false);
  assert.equal(verifyAdminSessionToken(`${token}x`, sessionSecret, sessionStart), false);
  assert.equal(verifyAdminSessionToken(token, sessionSecret, sessionStart + 8 * 60 * 60 * 1000), false);
});

test("valide uniquement un identifiant UUID et un statut autorisé", () => {
  const id = "672b2c31-6522-4c93-b350-670b8ec9e381";

  assert.deepEqual(validateAppointmentUpdate({ id, status: "confirmed" }), { id, status: "confirmed" });
  assert.equal(validateAppointmentUpdate({ id: "not-an-id", status: "confirmed" }), null);
  assert.equal(validateAppointmentUpdate({ id, status: "deleted" }), null);
  assert.equal(validateAppointmentUpdate([id, "confirmed"]), null);
});