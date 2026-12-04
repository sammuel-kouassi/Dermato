'use client';

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import SlotPicker from "@/app/components/slot-picker";
import type { PatientAppointment } from "@/lib/appointments";
import { practice } from "@/lib/practice";
import { CALL_OPENS_MINUTES_BEFORE, formatAppointmentDate, kindLabels, reasonLabel } from "@/lib/schedule";

const DailyCall = dynamic(() => import("@/app/components/daily-call"), {
  ssr: false,
  loading: () => <div className="daily-call daily-call-loading" role="status">Ouverture de la salle…</div>,
});

type ViewResponse = { appointment?: PatientAppointment; callOpen?: boolean; error?: string };
type CallSession = { url: string; token: string; kind: "video" | "audio" };

const statusText: Record<PatientAppointment["status"], string> = {
  pending: "En attente de confirmation",
  confirmed: "Confirmé",
  cancelled: "Annulé",
};

export default function ManageAppointment() {
  const { token } = useParams<{ token: string }>();
  const [appointment, setAppointment] = useState<PatientAppointment | null>(null);
  const [callOpen, setCallOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"view" | "cancel" | "reschedule">("view");
  const [newSlot, setNewSlot] = useState("");
  const [busy, setBusy] = useState(false);
  const [call, setCall] = useState<CallSession | null>(null);
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const send = useCallback(async (body: Record<string, unknown>) => {
    const response = await fetch("/api/appointments/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...body }),
    });
    const result = (await response.json()) as ViewResponse;
    if (!response.ok || !result.appointment) throw new Error(result.error || "Action impossible pour le moment.");
    setAppointment(result.appointment);
    setCallOpen(Boolean(result.callOpen));
  }, [token]);

  useEffect(() => {
    let active = true;
    const load = () => send({ action: "view" })
      .then(() => { if (active) { setError(""); setNow(Date.now()); } })
      .catch((reason: Error) => active && setError(reason.message))
      .finally(() => active && setLoading(false));
    void load();
    // L'ouverture de la salle dépend de l'heure : on revérifie chaque minute.
    const timer = window.setInterval(load, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [send]);

  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setError("");
    try {
      await send(body);
      setMode("view");
      setNewSlot("");
      setNotice(done);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function joinCall() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/calls/patient", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "La salle n’a pas pu s’ouvrir.");
      setCall({ url: result.url, token: result.token, kind: result.kind });
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="page-card manage-card" role="status">Chargement de votre rendez-vous…</div>;

  if (!appointment) {
    return (
      <section className="page-card manage-card">
        <h1>Lien introuvable.</h1>
        <p>{error || "Ce lien n’est pas valide."} Vérifiez que vous avez copié le lien complet reçu par e-mail, ou appelez le cabinet au <a href={practice.phones[0].href}>{practice.phones[0].label}</a>.</p>
        <Link className="button" href="/rendez-vous">Prendre un rendez-vous</Link>
      </section>
    );
  }

  const remote = appointment.kind !== "in_person";
  const upcoming = Date.parse(appointment.scheduledAt) > now;
  const active = appointment.status !== "cancelled";

  if (call) {
    return (
      <section className="manage-call">
        <div className="manage-call-heading">
          <h1>{call.kind === "audio" ? "Consultation par téléphone" : "Consultation vidéo"}</h1>
          <p>Avec {practice.doctor}. Si la dermatologue n’est pas encore là, restez dans la salle : elle vous rejoint à l’heure prévue.</p>
        </div>
        <DailyCall url={call.url} token={call.token} kind={call.kind} onLeave={() => setCall(null)} />
        <p className="manage-call-help">Un souci de son ou d’image ? Rechargez la page, ou appelez le cabinet au <a href={practice.phones[0].href}>{practice.phones[0].label}</a>.</p>
      </section>
    );
  }

  return (
    <section className="page-card manage-card">
      <p className={`manage-status status-${appointment.status}`}>{statusText[appointment.status]}</p>
      <h1>Bonjour {appointment.firstName}.</h1>
      <p className="manage-when">{formatAppointmentDate(appointment.scheduledAt)}</p>
      <dl className="manage-details">
        <div><dt>Consultation</dt><dd>{kindLabels[appointment.kind]}</dd></div>
        <div><dt>{appointment.reason.includes(",") ? "Motifs" : "Motif"}</dt><dd>{reasonLabel(appointment.reason)}</dd></div>
        <div><dt>Avec</dt><dd>{practice.doctor}, {practice.specialty.toLocaleLowerCase("fr-FR")}</dd></div>
        <div><dt>Lieu</dt><dd>{remote ? "À distance, depuis cette page" : `${practice.clinicShort}, ${practice.addressLines[0]}`}</dd></div>
      </dl>

      {notice && <p className="manage-notice" role="status">{notice}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {active && remote && appointment.status === "confirmed" && (
        <div className="manage-join">
          {callOpen ? (
            <>
              <p>La salle est ouverte. {appointment.kind === "audio" ? "Seul votre micro sera utilisé." : "Autorisez la caméra et le micro quand le navigateur le demande."}</p>
              <button className="button" type="button" disabled={busy} onClick={() => void joinCall()}>
                {busy ? "Ouverture…" : "Rejoindre la consultation"}
              </button>
            </>
          ) : upcoming ? (
            <p>Le bouton pour rejoindre la consultation apparaît ici {CALL_OPENS_MINUTES_BEFORE} minutes avant l’heure. <Link className="text-link" href={`/consultation/${appointment.kind}`}>Tester mon {appointment.kind === "audio" ? "micro" : "matériel"}</Link></p>
          ) : (
            <p>Le créneau de cette consultation est terminé.</p>
          )}
        </div>
      )}
      {active && remote && appointment.status === "pending" && (
        <p className="manage-join">Le lien de consultation sera actif ici une fois le rendez-vous confirmé par le cabinet.</p>
      )}
      {appointment.status === "cancelled" && (
        <p className="manage-join">{appointment.cancelledBy === "cabinet" ? "Le cabinet a annulé ce rendez-vous." : "Vous avez annulé ce rendez-vous."} <Link className="text-link" href="/rendez-vous">Prendre un nouveau rendez-vous</Link></p>
      )}

      {active && upcoming && mode === "view" && (
        <div className="manage-actions">
          <button className="button button-secondary" type="button" onClick={() => { setNotice(""); setMode("reschedule"); }}>Déplacer</button>
          <button className="text-link manage-cancel" type="button" onClick={() => { setNotice(""); setMode("cancel"); }}>Annuler le rendez-vous</button>
        </div>
      )}

      {mode === "cancel" && (
        <div className="manage-panel">
          <p>Annuler le rendez-vous du {formatAppointmentDate(appointment.scheduledAt)} ? Le créneau sera libéré pour un autre patient.</p>
          <div className="booking-nav">
            <button className="text-link" type="button" onClick={() => setMode("view")}>Garder le rendez-vous</button>
            <button className="button button-danger" type="button" disabled={busy} onClick={() => void run({ action: "cancel" }, "Votre rendez-vous est annulé.")}>
              {busy ? "Annulation…" : "Annuler le rendez-vous"}
            </button>
          </div>
        </div>
      )}

      {mode === "reschedule" && (
        <div className="manage-panel">
          <p>Choisissez un nouveau créneau. Le cabinet confirmera le nouvel horaire.</p>
          <SlotPicker value={newSlot} onChange={setNewSlot} />
          <div className="booking-nav">
            <button className="text-link" type="button" onClick={() => setMode("view")}>Retour</button>
            <button className="button" type="button" disabled={!newSlot || busy} onClick={() => void run({ action: "reschedule", scheduledAt: newSlot }, "Votre rendez-vous est déplacé. Il attend la confirmation du cabinet.")}>
              {busy ? "Déplacement…" : "Déplacer à ce créneau"}
            </button>
          </div>
        </div>
      )}

      <p className="manage-footnote">Gardez ce lien pour vous : il donne accès à votre rendez-vous. Urgence : {practice.emergency}.</p>
    </section>
  );
}
