'use client';

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import SlotPicker from "@/app/components/slot-picker";
import { practice } from "@/lib/practice";
import {
  appointmentKinds,
  formatAppointmentDate,
  kindLabels,
  MAX_REASONS,
  reasonLabel,
  reasons,
  type AppointmentKind,
} from "@/lib/schedule";

const kindDetails: Record<AppointmentKind, string> = {
  in_person: `${practice.clinicShort}, Cocody`,
  video: "Depuis votre téléphone ou ordinateur",
  audio: "Appel vocal, sans caméra",
};

const steps = ["Consultation", "Créneau", "Vos coordonnées"] as const;

// Fichier .ics : le patient ajoute le rendez-vous à son agenda (téléphone ou ordinateur).
function calendarFile(start: string, kind: AppointmentKind, manageUrl: string) {
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const begin = new Date(start);
  const end = new Date(begin.getTime() + 30 * 60_000);
  const where = kind === "in_person" ? `${practice.clinicShort}\\, ${practice.addressLines.slice(0, 2).join("\\, ")}` : "Téléconsultation";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SOS Dermato//Rendez-vous//FR", "BEGIN:VEVENT",
    `UID:${manageUrl.split("/").pop()}@sos-dermato`,
    `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(begin)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${kindLabels[kind]} — ${practice.doctor}`,
    `LOCATION:${where}`,
    `DESCRIPTION:Gérer ou rejoindre le rendez-vous : ${manageUrl}`,
    "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Rendez-vous SOS Dermato", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

function requestedKind(value: string | null): AppointmentKind {
  return appointmentKinds.includes(value as AppointmentKind) ? (value as AppointmentKind) : "in_person";
}

export default function BookingForm() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<AppointmentKind>(() => requestedKind(searchParams.get("type")));
  // Un lien depuis « Nos services » peut présélectionner un motif (?motif=cosmetique).
  const [selectedReasons, setSelectedReasons] = useState<string[]>(() => {
    const motif = searchParams.get("motif");
    const initialKind = requestedKind(searchParams.get("type"));
    const match = reasons.find((item) => item.value === motif);
    return match && (match.kinds as readonly AppointmentKind[]).includes(initialKind) ? [match.value] : [];
  });
  // Codes dans l’ordre de la liste, comme le serveur les enregistre.
  const reason = reasons.map((item) => item.value).filter((value) => selectedReasons.includes(value)).join(",");
  const [slot, setSlot] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [booked, setBooked] = useState<{ manageToken: string } | null>(null);
  // Coordonnées gardées si le patient revient en arrière.
  const [contact, setContact] = useState({ fullName: "", phone: "", email: "" });
  const updateContact = (field: keyof typeof contact) => (event: ChangeEvent<HTMLInputElement>) =>
    setContact((current) => ({ ...current, [field]: event.target.value }));

  const flowRef = useRef<HTMLDivElement>(null);
  const availableReasons = reasons.filter((item) => (item.kinds as readonly AppointmentKind[]).includes(kind));

  function chooseKind(next: AppointmentKind) {
    setKind(next);
    setSelectedReasons((current) => current.filter((value) => reasons.find((item) => item.value === value)?.kinds.some((k) => k === next)));
  }

  function toggleReason(value: string) {
    setSelectedReasons((current) => {
      if (current.includes(value)) return current.filter((item) => item !== value);
      if (current.length >= MAX_REASONS) return current;
      return [...current, value];
    });
  }

  function goTo(next: number) {
    setError("");
    setStep(next);
    // Ramène le haut de l’étape suivante à l’écran (sous l’en-tête collant).
    const top = flowRef.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 80) window.scrollBy({ top: top - 96, behavior: "smooth" });
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact,
          kind,
          reasons: selectedReasons,
          scheduledAt: slot,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          consent: formData.get("consent") === "on",
          website: formData.get("hp_field"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(typeof result.error === "string" ? result.error : "La demande n’a pas pu être envoyée.");
        // Créneau pris entre-temps : on renvoie le patient au choix de l'horaire.
        if (response.status === 409) {
          setSlot("");
          setStep(1);
        }
        return;
      }
      setBooked({ manageToken: result.manageToken });
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau puis réessayez.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (booked) {
    return (
      <section className="booking-success page-card" aria-live="polite">
        <span className="success-icon" aria-hidden="true">✓</span>
        <h2>Demande enregistrée.</h2>
        <p className="booking-success-summary">
          <strong>{formatAppointmentDate(slot)}</strong><br />
          {kindLabels[kind]}, {reasonLabel(reason).toLocaleLowerCase("fr-FR")}
        </p>
        <p>Le cabinet confirme chaque rendez-vous. Vous recevez un e-mail à chaque étape, avec votre lien personnel pour {kind === "in_person" ? "annuler ou déplacer le rendez-vous" : "rejoindre la consultation, l’annuler ou la déplacer"}.</p>
        <div className="page-actions booking-success-actions">
          <Link className="button" href={`/rendez-vous/gerer/${booked.manageToken}`}>Voir mon rendez-vous</Link>
          <a className="button button-secondary" href="#" onClick={(event) => { event.currentTarget.href = calendarFile(slot, kind, `${window.location.origin}/rendez-vous/gerer/${booked.manageToken}`); }} download="rendez-vous-sos-dermato.ics">
            Ajouter à mon agenda
          </a>
          <Link className="text-link" href="/">Retour à l’accueil</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="booking-flow" ref={flowRef}>
      <ol className="booking-steps" aria-label="Étapes de la prise de rendez-vous">
        {steps.map((label, index) => (
          <li key={label} className={index === step ? "is-current" : index < step ? "is-done" : ""} aria-current={index === step ? "step" : undefined}>
            {index < step ? (
              <button type="button" onClick={() => goTo(index)} aria-label={`Revenir à l’étape ${index + 1} : ${label}`}>
                <span>{index + 1}</span>{label}
              </button>
            ) : (
              <><span>{index + 1}</span>{label}</>
            )}
          </li>
        ))}
      </ol>

      <div className="booking-layout">
        <div className="booking-page-form page-card">
          {step === 0 && (
            <>
              <fieldset className="booking-type-fieldset">
                <legend className="form-label">Comment souhaitez-vous consulter ?</legend>
                <div className="appointment-options" role="radiogroup">
                  {appointmentKinds.map((value) => (
                    <button
                      className={kind === value ? "is-selected" : ""}
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={kind === value}
                      onClick={() => chooseKind(value)}
                    >
                      <span>{kindLabels[value]}<small>{kindDetails[value]}</small></span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="booking-type-fieldset">
                <legend className="form-label">Motifs de la consultation</legend>
                <p className="form-hint reason-hint">Choisissez tout ce qui vous concerne, jusqu’à {MAX_REASONS} motifs.</p>
                <div className="reason-options" role="group" aria-label="Motifs de la consultation">
                  {availableReasons.map((item) => {
                    const checked = selectedReasons.includes(item.value);
                    const full = !checked && selectedReasons.length >= MAX_REASONS;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        className={checked ? "is-selected" : ""}
                        disabled={full}
                        onClick={() => toggleReason(item.value)}
                      >
                        {checked && <span className="reason-check" aria-hidden="true">✓</span>}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                {kind !== "in_person" && (
                  <p className="form-hint">Le contrôle des grains de beauté se fait uniquement au cabinet.</p>
                )}
              </fieldset>
              <button className="button booking-submit" type="button" disabled={!reason} onClick={() => goTo(1)}>
                Choisir un créneau
              </button>
            </>
          )}

          {step === 1 && (
            <>
              <p className="form-label">Choisissez un créneau libre</p>
              {error && <p className="form-error" role="alert">{error}</p>}
              <SlotPicker value={slot} onChange={setSlot} />
              <div className="booking-nav">
                <button className="text-link" type="button" onClick={() => goTo(0)}>Retour</button>
                <button className="button" type="button" disabled={!slot} onClick={() => goTo(2)}>Continuer</button>
              </div>
            </>
          )}

          {step === 2 && (
            <form className="booking-details" onSubmit={submitBooking}>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label" htmlFor="booking-name">Nom et prénom</label>
                  <input className="form-input" id="booking-name" name="fullName" value={contact.fullName} onChange={updateContact("fullName")} autoComplete="name" maxLength={100} required />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="booking-phone">Téléphone</label>
                  <input className="form-input" id="booking-phone" name="phone" type="tel" inputMode="tel" value={contact.phone} onChange={updateContact("phone")} autoComplete="tel" maxLength={30} placeholder="+225 07 00 00 00 00" required />
                  <p className="form-hint">Le cabinet vous appelle en cas d’imprévu.</p>
                </div>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="booking-email">Adresse e-mail</label>
                <input className="form-input" id="booking-email" name="email" type="email" value={contact.email} onChange={updateContact("email")} autoComplete="email" maxLength={254} required />
                <p className="form-hint">Votre confirmation et votre lien personnel arrivent à cette adresse.</p>
              </div>

              <div className="form-trap" aria-hidden="true">
                <label htmlFor="booking-hp">Laisser vide</label>
                <input
                  id="booking-hp"
                  name="hp_field"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                />
              </div>
              <label className="consent-row">
                <input name="consent" type="checkbox" required />
                <span>J’accepte que mes coordonnées soient utilisées pour gérer ce rendez-vous. <Link href="/confidentialite">En savoir plus</Link>.</span>
              </label>
              <p className="booking-medical-note">Ne décrivez pas vos symptômes ici : vous en parlerez pendant la consultation.</p>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="booking-nav">
                <button className="text-link" type="button" onClick={() => goTo(1)}>Retour</button>
                <button className="button" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Envoi en cours…" : "Demander ce rendez-vous"}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="booking-recap page-card" aria-label="Récapitulatif">
          <p className="booking-recap-doctor">
            <strong>{practice.doctor}</strong>
            <span>{practice.specialty}</span>
          </p>
          <dl>
            <div><dt>Consultation{step > 0 && <RecapEdit onClick={() => goTo(0)} label="la consultation" />}</dt><dd>{kindLabels[kind]}</dd></div>
            <div><dt>{selectedReasons.length > 1 ? "Motifs" : "Motif"}{step > 0 && <RecapEdit onClick={() => goTo(0)} label="les motifs" />}</dt><dd>{reason ? reasonLabel(reason) : "À choisir"}</dd></div>
            <div><dt>Créneau{step > 1 && <RecapEdit onClick={() => goTo(1)} label="le créneau" />}</dt><dd>{slot ? formatAppointmentDate(slot) : "À choisir"}</dd></div>
            <div><dt>Lieu</dt><dd>{kind === "in_person" ? practice.addressLines.slice(0, 2).join(", ") : "À distance, lien envoyé par e-mail"}</dd></div>
          </dl>
          <p className="booking-recap-note">La demande est confirmée par le cabinet. Annulation libre jusqu’à l’heure du rendez-vous.</p>
        </aside>
      </div>
    </div>
  );
}

function RecapEdit({ onClick, label }: { onClick: () => void; label: string }) {
  return <button type="button" className="recap-edit" onClick={onClick} aria-label={`Modifier ${label}`}>Modifier</button>;
}
