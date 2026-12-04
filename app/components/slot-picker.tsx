'use client';

import { useEffect, useMemo, useState } from "react";
import { addDays, formatSlotTime, PRACTICE_TIME_ZONE, type DaySlots } from "@/lib/schedule";

type AvailabilityResponse = { from: string; lastDay: string; days: DaySlots[]; error?: string };

const WEEK = 7;

function dayParts(date: string) {
  const instant = new Date(`${date}T12:00:00Z`);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...options }).format(instant);
  return { weekday: format({ weekday: "short" }).replace(".", ""), day: format({ day: "numeric" }), month: format({ month: "short" }).replace(".", "") };
}

function longDay(date: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })
    .format(new Date(`${date}T12:00:00Z`));
}

function isMorning(iso: string) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: PRACTICE_TIME_ZONE, hour: "2-digit", hourCycle: "h23" }).format(new Date(iso))) < 13;
}

export default function SlotPicker({ value, onChange }: { value: string; onChange: (slot: string) => void }) {
  const [start, setStart] = useState("");
  const [firstDay, setFirstDay] = useState("");
  const [lastDay, setLastDay] = useState("");
  const [days, setDays] = useState<DaySlots[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/availability?from=${encodeURIComponent(start)}&days=${WEEK}`, { cache: "no-store" })
      .then(async (response) => ({ response, result: (await response.json()) as AvailabilityResponse }))
      .then(({ response, result }) => {
        if (!active) return;
        if (!response.ok) {
          setError(result.error || "Les disponibilités n’ont pas pu être chargées.");
          return;
        }
        setError("");
        setDays(result.days);
        setLastDay(result.lastDay);
        setFirstDay((current) => current || result.from);
        if (!start) setStart(result.from);
        setSelectedDate((current) => {
          if (result.days.some((day) => day.date === current && day.slots.length)) return current;
          return result.days.find((day) => day.slots.length)?.date ?? result.days[0]?.date ?? "";
        });
      })
      .catch(() => active && setError("Connexion impossible. Vérifiez votre réseau puis réessayez."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [start, reload]);

  const selectedDay = days.find((day) => day.date === selectedDate);
  const groups = useMemo(() => {
    const slots = selectedDay?.slots ?? [];
    return [
      { label: "Matin", slots: slots.filter(isMorning) },
      { label: "Après-midi", slots: slots.filter((slot) => !isMorning(slot)) },
    ].filter((group) => group.slots.length);
  }, [selectedDay]);
  const weekHasSlots = days.some((day) => day.slots.length);

  function move(offset: number) {
    setLoading(true);
    setStart((current) => addDays(current, offset));
  }

  if (error && !days.length) {
    return (
      <div className="slot-picker">
        <p className="form-error" role="alert">{error}</p>
        <button className="button button-secondary" type="button" onClick={() => { setLoading(true); setReload((n) => n + 1); }}>Réessayer</button>
      </div>
    );
  }

  return (
    <div className="slot-picker" aria-busy={loading}>
      <div className="slot-week-nav">
        <button type="button" onClick={() => move(-WEEK)} disabled={loading || !start || start <= firstDay} aria-label="Semaine précédente">‹</button>
        <span>{days[0] ? `${longDay(days[0].date)} – ${longDay(days[days.length - 1].date)}` : "Chargement des disponibilités…"}</span>
        <button type="button" onClick={() => move(WEEK)} disabled={loading || !start || addDays(start, WEEK) > lastDay} aria-label="Semaine suivante">›</button>
      </div>

      <div className="slot-days" role="radiogroup" aria-label="Jour du rendez-vous">
        {days.map((day) => {
          const parts = dayParts(day.date);
          const free = day.slots.length;
          return (
            <button
              key={day.date}
              type="button"
              role="radio"
              aria-checked={selectedDate === day.date}
              className={selectedDate === day.date ? "is-selected" : ""}
              disabled={!free}
              onClick={() => setSelectedDate(day.date)}
            >
              <span>{parts.weekday}</span>
              <strong>{parts.day}</strong>
              <span>{parts.month}</span>
              <small>{free ? `${free} libre${free > 1 ? "s" : ""}` : "complet"}</small>
            </button>
          );
        })}
      </div>

      {!loading && !weekHasSlots && (
        <p className="form-hint">Aucun créneau libre cette semaine. Passez à la semaine suivante.</p>
      )}

      {groups.map((group) => (
        <div className="slot-group" key={group.label}>
          <p>{group.label}</p>
          <div className="time-options" role="radiogroup" aria-label={`${group.label}, ${selectedDate ? longDay(selectedDate) : ""}`}>
            {group.slots.map((slot) => (
              <button
                key={slot}
                type="button"
                role="radio"
                aria-checked={value === slot}
                className={value === slot ? "is-selected" : ""}
                onClick={() => onChange(slot)}
              >
                {formatSlotTime(slot)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="slot-zone-note">Horaires affichés à l’heure d’Abidjan (GMT).</p>
    </div>
  );
}
