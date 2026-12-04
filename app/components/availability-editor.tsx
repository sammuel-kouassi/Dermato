'use client';

import { useEffect, useState } from "react";
import type { AvailabilityException, AvailabilityRule } from "@/lib/schedule";

const weekdays = [
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
  { value: 0, label: "Dimanche" },
];

const durations = [15, 20, 30, 45, 60];

type Settings = { rules: AvailabilityRule[]; exceptions: AvailabilityException[]; error?: string };

export default function AvailabilityEditor({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [rules, setRules] = useState<AvailabilityRule[]>([]);
  const [exceptions, setExceptions] = useState<AvailabilityException[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/availability", { cache: "no-store" })
      .then(async (response) => ({ response, result: (await response.json()) as Settings }))
      .then(({ response, result }) => {
        if (!active) return;
        if (response.status === 401) return onUnauthorized();
        if (!response.ok) return setError(result.error || "Les horaires n’ont pas pu être chargés.");
        setRules(result.rules);
        setExceptions(result.exceptions);
      })
      .catch(() => active && setError("Le serveur ne répond pas."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [onUnauthorized]);

  function updateRule(index: number, patch: Partial<AvailabilityRule>) {
    setMessage("");
    setRules((current) => current.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));
  }

  function addRule(weekday: number) {
    setMessage("");
    const sameDay = rules.filter((rule) => rule.weekday === weekday);
    const last = sameDay[sameDay.length - 1];
    setRules((current) => [
      ...current,
      last
        ? { weekday, startTime: "14:30", endTime: "17:30", slotMinutes: last.slotMinutes }
        : { weekday, startTime: "08:30", endTime: "12:30", slotMinutes: 30 },
    ]);
  }

  function updateException(index: number, patch: Partial<AvailabilityException>) {
    setMessage("");
    setExceptions((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules, exceptions }),
      });
      const result = (await response.json()) as Settings;
      if (response.status === 401) return onUnauthorized();
      if (!response.ok) return setError(result.error || "Les horaires n’ont pas pu être enregistrés.");
      setRules(result.rules);
      setExceptions(result.exceptions);
      setMessage("Horaires enregistrés. Les patients voient déjà les nouveaux créneaux.");
    } catch {
      setError("Le serveur ne répond pas. Rien n’a été enregistré.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="page-card admin-availability" role="status">Chargement des horaires…</div>;

  return (
    <section className="page-card admin-availability" aria-labelledby="availability-heading">
      <div className="admin-list-heading">
        <div>
          <h2 id="availability-heading">Horaires de consultation</h2>
          <p>Heure d’Abidjan. Un jour sans plage est fermé. Les rendez-vous déjà pris ne sont pas modifiés.</p>
        </div>
      </div>

      <div className="availability-days">
        {weekdays.map((day) => {
          const entries = rules.map((rule, index) => ({ rule, index })).filter(({ rule }) => rule.weekday === day.value);
          return (
            <div className="availability-day" key={day.value}>
              <p className="availability-day-name">{day.label}</p>
              <div className="availability-ranges">
                {entries.length === 0 && <span className="availability-closed">Fermé</span>}
                {entries.map(({ rule, index }) => (
                  <div className="availability-range" key={index}>
                    <label className="visually-hidden" htmlFor={`start-${index}`}>Début, {day.label}</label>
                    <input id={`start-${index}`} type="time" value={rule.startTime} onChange={(e) => updateRule(index, { startTime: e.target.value })} />
                    <span aria-hidden="true">à</span>
                    <label className="visually-hidden" htmlFor={`end-${index}`}>Fin, {day.label}</label>
                    <input id={`end-${index}`} type="time" value={rule.endTime} onChange={(e) => updateRule(index, { endTime: e.target.value })} />
                    <label className="visually-hidden" htmlFor={`slot-${index}`}>Durée d’un créneau</label>
                    <select id={`slot-${index}`} value={rule.slotMinutes} onChange={(e) => updateRule(index, { slotMinutes: Number(e.target.value) })}>
                      {durations.map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}
                    </select>
                    <button type="button" className="availability-remove" onClick={() => setRules((current) => current.filter((_, i) => i !== index))} aria-label={`Retirer cette plage du ${day.label.toLocaleLowerCase("fr-FR")}`}>Retirer</button>
                  </div>
                ))}
              </div>
              <button type="button" className="text-link" onClick={() => addRule(day.value)}>Ajouter une plage</button>
            </div>
          );
        })}
      </div>

      <div className="availability-closures">
        <h3>Fermetures exceptionnelles</h3>
        <p>Congés, formation, jours fériés : aucun créneau n’est proposé entre ces dates, incluses.</p>
        {exceptions.map((item, index) => (
          <div className="availability-range" key={index}>
            <label className="visually-hidden" htmlFor={`from-${index}`}>Du</label>
            <input id={`from-${index}`} type="date" value={item.startsOn} onChange={(e) => updateException(index, { startsOn: e.target.value })} />
            <span aria-hidden="true">au</span>
            <label className="visually-hidden" htmlFor={`to-${index}`}>Au</label>
            <input id={`to-${index}`} type="date" value={item.endsOn} min={item.startsOn} onChange={(e) => updateException(index, { endsOn: e.target.value })} />
            <label className="visually-hidden" htmlFor={`label-${index}`}>Motif de fermeture</label>
            <input id={`label-${index}`} type="text" maxLength={120} placeholder="Motif (facultatif)" value={item.label ?? ""} onChange={(e) => updateException(index, { label: e.target.value })} />
            <button type="button" className="availability-remove" onClick={() => setExceptions((current) => current.filter((_, i) => i !== index))}>Retirer</button>
          </div>
        ))}
        <button
          type="button"
          className="text-link"
          onClick={() => {
            const today = new Date().toISOString().slice(0, 10);
            setExceptions((current) => [...current, { startsOn: today, endsOn: today, label: "" }]);
          }}
        >
          Ajouter une fermeture
        </button>
      </div>

      {error && <p className="admin-alert" role="alert">{error}</p>}
      {message && <p className="manage-notice" role="status">{message}</p>}
      <button className="button" type="button" disabled={saving} onClick={() => void save()}>
        {saving ? "Enregistrement…" : "Enregistrer les horaires"}
      </button>
    </section>
  );
}
