import "server-only";

import { createHmac } from "node:crypto";
import { AppointmentError, getHashSecret } from "./db";
import { CALL_CLOSES_MINUTES_AFTER, CALL_OPENS_MINUTES_BEFORE, type AppointmentKind } from "./schedule";

const DAILY_API = "https://api.daily.co/v1";

function apiKey() {
  const key = process.env.DAILY_API_KEY;
  if (!key) throw new AppointmentError("La téléconsultation n’est pas encore activée par le cabinet.", 503);
  return key;
}

export function isDailyConfigured() {
  return Boolean(process.env.DAILY_API_KEY);
}

async function daily<T>(path: string, init: RequestInit = {}): Promise<{ status: number; body: T }> {
  const response = await fetch(`${DAILY_API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => ({}))) as T;
  return { status: response.status, body };
}

// Nom de salle stable et non devinable, dérivé de l'identifiant du rendez-vous.
function roomName(appointmentId: string) {
  return `dp-${createHmac("sha256", getHashSecret()).update(`room:${appointmentId}`).digest("hex").slice(0, 24)}`;
}

function windowFor(scheduledAt: string) {
  const start = Math.floor(Date.parse(scheduledAt) / 1000);
  return {
    nbf: start - CALL_OPENS_MINUTES_BEFORE * 60,
    exp: start + CALL_CLOSES_MINUTES_AFTER * 60,
  };
}

// Salle privée : impossible d'y entrer sans jeton, et fermée en dehors du créneau.
export async function ensureRoom(appointmentId: string, scheduledAt: string, kind: AppointmentKind) {
  const name = roomName(appointmentId);
  const { nbf, exp } = windowFor(scheduledAt);
  const properties = {
    nbf,
    exp,
    eject_at_room_exp: true,
    enable_prejoin_ui: true,
    enable_knocking: false,
    enable_chat: true,
    enable_screenshare: kind === "video",
    start_video_off: kind === "audio",
    max_participants: 4,
    lang: "fr",
  };

  const created = await daily<{ url?: string; error?: string; info?: string }>("/rooms", {
    method: "POST",
    body: JSON.stringify({ name, privacy: "private", properties }),
  });
  if (created.status < 300 && created.body.url) return created.body.url;

  // Salle déjà créée (rendez-vous déplacé ou second participant) : on met à jour son créneau.
  const updated = await daily<{ url?: string }>(`/rooms/${name}`, { method: "POST", body: JSON.stringify({ properties }) });
  if (updated.status < 300 && updated.body.url) return updated.body.url;

  throw new AppointmentError("La salle de consultation n’a pas pu être préparée. Réessayez dans un instant.", 502);
}

export async function createMeetingToken(options: {
  appointmentId: string;
  scheduledAt: string;
  kind: AppointmentKind;
  userName: string;
  isOwner: boolean;
}) {
  const { exp } = windowFor(options.scheduledAt);
  const result = await daily<{ token?: string }>("/meeting-tokens", {
    method: "POST",
    body: JSON.stringify({
      properties: {
        room_name: roomName(options.appointmentId),
        user_name: options.userName.slice(0, 60),
        is_owner: options.isOwner,
        exp,
        eject_at_token_exp: true,
        start_video_off: options.kind === "audio",
        enable_screenshare: options.kind === "video",
        lang: "fr",
      },
    }),
  });
  if (result.status >= 300 || !result.body.token) {
    throw new AppointmentError("L’accès à la consultation n’a pas pu être préparé. Réessayez dans un instant.", 502);
  }
  return result.body.token;
}
