// Logique de planning partagée entre le serveur et le navigateur (aucun accès base de données ici).

export const PRACTICE_TIME_ZONE = "Africa/Abidjan";
export const MIN_NOTICE_MINUTES = 120;
export const BOOKING_HORIZON_DAYS = 56;
export const CALL_OPENS_MINUTES_BEFORE = 15;
export const CALL_CLOSES_MINUTES_AFTER = 60;

export const appointmentKinds = ["in_person", "video", "audio"] as const;
export type AppointmentKind = (typeof appointmentKinds)[number];

export const kindLabels: Record<AppointmentKind, string> = {
  in_person: "Au cabinet",
  video: "En vidéo",
  audio: "Par téléphone",
};

// Motifs proposés au patient : une liste fermée, jamais de texte libre sur ses symptômes.
export const reasons = [
  { value: "premiere", label: "Première consultation", kinds: appointmentKinds },
  { value: "suivi", label: "Consultation de suivi", kinds: appointmentKinds },
  { value: "acne", label: "Acné", kinds: appointmentKinds },
  { value: "eczema", label: "Eczéma, peau sèche ou irritée", kinds: appointmentKinds },
  { value: "taches", label: "Taches, rougeurs ou pigmentation", kinds: appointmentKinds },
  { value: "grains", label: "Contrôle de grains de beauté", kinds: ["in_person"] },
  { value: "cheveux", label: "Cheveux, cuir chevelu ou ongles", kinds: appointmentKinds },
  { value: "cosmetique", label: "Conseil cosmétique", kinds: appointmentKinds },
  { value: "resultats", label: "Résultats d’analyses ou renouvellement", kinds: ["video", "audio", "in_person"] },
  { value: "autre", label: "Autre motif", kinds: appointmentKinds },
] as const satisfies readonly { value: string; label: string; kinds: readonly AppointmentKind[] }[];

export type ReasonValue = (typeof reasons)[number]["value"];

export const MAX_REASONS = 4;

// Un rendez-vous peut avoir plusieurs motifs, stockés sous la forme « acne,taches ».
export function reasonLabel(value: string) {
  return value
    .split(",")
    .map((code) => reasons.find((reason) => reason.value === code)?.label ?? "Autre motif")
    .join(" / ");
}

export function isReasonAllowed(reason: unknown, kind: AppointmentKind): reason is ReasonValue {
  const match = reasons.find((item) => item.value === reason);
  return Boolean(match && (match.kinds as readonly AppointmentKind[]).includes(kind));
}

export function areReasonsAllowed(value: unknown, kind: AppointmentKind): value is ReasonValue[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= MAX_REASONS &&
    new Set(value).size === value.length &&
    value.every((reason) => isReasonAllowed(reason, kind))
  );
}

export type AvailabilityRule = {
  weekday: number; // 0 = dimanche
  startTime: string; // "HH:MM"
  endTime: string;
  slotMinutes: number;
};

export type AvailabilityException = {
  startsOn: string; // "YYYY-MM-DD"
  endsOn: string;
  label?: string;
};

export type DaySlots = { date: string; slots: string[] }; // slots = instants ISO UTC

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isDateString(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function isTimeString(value: unknown): value is string {
  return typeof value === "string" && TIME_RE.test(value);
}

export function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function weekdayOf(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// Décalage (en minutes) d'un fuseau à un instant donné, sans dépendance.
function zoneOffsetMinutes(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - instant) / 60_000);
}

// "2026-12-07" + "08:30" à l'heure du cabinet -> instant UTC (ms).
export function zonedToUtc(date: string, time: string, timeZone = PRACTICE_TIME_ZONE) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const naive = Date.UTC(y, m - 1, d, hh, mm);
  const first = naive - zoneOffsetMinutes(naive, timeZone) * 60_000;
  return naive - zoneOffsetMinutes(first, timeZone) * 60_000;
}

// Date du jour ("YYYY-MM-DD") dans le fuseau du cabinet.
export function todayInZone(now = Date.now(), timeZone = PRACTICE_TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
}

export function formatSlotTime(iso: string, timeZone = PRACTICE_TIME_ZONE) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function formatAppointmentDate(iso: string, timeZone = PRACTICE_TIME_ZONE) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function isClosed(date: string, exceptions: AvailabilityException[]) {
  return exceptions.some((exception) => date >= exception.startsOn && date <= exception.endsOn);
}

// Créneaux libres jour par jour, à partir des horaires, fermetures et rendez-vous déjà pris.
export function buildSlots(options: {
  from: string;
  days: number;
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  taken: Iterable<string | number>;
  now?: number;
  minNoticeMinutes?: number;
  timeZone?: string;
}): DaySlots[] {
  const { from, days, rules, exceptions } = options;
  const now = options.now ?? Date.now();
  const timeZone = options.timeZone ?? PRACTICE_TIME_ZONE;
  const earliest = now + (options.minNoticeMinutes ?? MIN_NOTICE_MINUTES) * 60_000;
  const taken = new Set(Array.from(options.taken, (value) => new Date(value).getTime()));
  const result: DaySlots[] = [];

  for (let offset = 0; offset < days; offset++) {
    const date = addDays(from, offset);
    if (isClosed(date, exceptions)) {
      result.push({ date, slots: [] });
      continue;
    }
    const weekday = weekdayOf(date);
    const starts = new Set<number>();
    for (const rule of rules) {
      if (rule.weekday !== weekday) continue;
      const step = Math.max(10, rule.slotMinutes);
      for (let minute = minutesOf(rule.startTime); minute + step <= minutesOf(rule.endTime); minute += step) {
        const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
        const instant = zonedToUtc(date, time, timeZone);
        if (instant >= earliest && !taken.has(instant)) starts.add(instant);
      }
    }
    result.push({
      date,
      slots: Array.from(starts).sort((a, b) => a - b).map((instant) => new Date(instant).toISOString()),
    });
  }
  return result;
}

export function isCallOpen(scheduledAt: string, now = Date.now()) {
  const start = Date.parse(scheduledAt);
  return now >= start - CALL_OPENS_MINUTES_BEFORE * 60_000 && now <= start + CALL_CLOSES_MINUTES_AFTER * 60_000;
}
