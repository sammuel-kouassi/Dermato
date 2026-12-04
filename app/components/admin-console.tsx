'use client';

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AvailabilityEditor from "@/app/components/availability-editor";
import type { AdminAppointment } from "@/lib/appointments";
import type { AppointmentStatus } from "@/lib/admin-validation";
import { addDays, isCallOpen, kindLabels, reasonLabel, todayInZone } from "@/lib/schedule";

const DailyCall = dynamic(() => import("@/app/components/daily-call"), {
  ssr: false,
  loading: () => <div className="daily-call daily-call-loading" role="status">Ouverture de la salle…</div>,
});

type CallSession = { url: string; token: string; kind: "video" | "audio"; patient: string };

type AppointmentResponse = {
  appointments?: AdminAppointment[];
  error?: string;
};

const statusLabels: Record<AppointmentStatus, string> = {
  pending: "À confirmer",
  confirmed: "Confirmé",
  cancelled: "Annulé",
};


type View = "upcoming" | "today" | "pending" | "past" | "all";

const views: { value: View; label: string }[] = [
  { value: "upcoming", label: "À venir" },
  { value: "today", label: "Aujourd’hui" },
  { value: "pending", label: "À confirmer" },
  { value: "past", label: "Passés" },
  { value: "all", label: "Tous" },
];

const dayFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Abidjan", weekday: "short", day: "numeric", month: "short" });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Abidjan", hour: "2-digit", minute: "2-digit" });
const dayKey = (iso: string) => todayInZone(Date.parse(iso));

// Rendez-vous encore à venir (ou en cours depuis moins d’une heure).
const isUpcoming = (appointment: AdminAppointment, now: number) => Date.parse(appointment.scheduledAt) > now - 60 * 60_000;

export default function AdminConsole() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [password, setPassword] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("upcoming");
  const [confirmCancelId, setConfirmCancelId] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [tab, setTab] = useState<"appointments" | "availability">("appointments");
  const [call, setCall] = useState<CallSession | null>(null);
  const [notice, setNotice] = useState("");
  // Heure lue côté navigateur uniquement (au premier chargement puis chaque minute).
  const [now, setNow] = useState(0);

  const handleUnauthorized = useCallback(() => {
    setAuthenticated(false);
    setAppointments([]);
  }, []);

  async function startCall(appointment: AdminAppointment) {
    setUpdatingId(appointment.id);
    setError("");
    try {
      const response = await fetch("/api/admin/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: appointment.id }),
      });
      const result = await response.json();
      if (response.status === 401) return handleUnauthorized();
      if (!response.ok) {
        setError(result.error || "La salle n’a pas pu s’ouvrir.");
        return;
      }
      setCall({ url: result.url, token: result.token, kind: result.kind, patient: result.patient });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Le serveur ne répond pas. Réessayez dans quelques instants.");
    } finally {
      setUpdatingId("");
    }
  }

  const loadAppointments = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/appointments", { cache: "no-store" });
      const result = await response.json() as AppointmentResponse;
      if (response.status === 401) {
        setAuthenticated(false);
        setAppointments([]);
        return;
      }
      setAuthenticated(true);
      if (!response.ok) {
        setError(result.error || "Impossible de charger les rendez-vous.");
        return;
      }
      setAppointments(result.appointments || []);
      setError("");
    } catch {
      setError("Le serveur ne répond pas. Réessayez dans quelques instants.");
    } finally {
      setCheckingSession(false);
    }
  }, []);

  // Premier chargement, puis toutes les minutes : nouvelles demandes et boutons d’appel à jour.
  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active) return;
      setNow(Date.now());
      void loadAppointments();
    };
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") tick();
    }, 60_000);
    return () => {
      active = false;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [loadAppointments]);

  const today = todayInZone(now);
  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr-FR");
    const inView = (appointment: AdminAppointment) => {
      switch (view) {
        case "upcoming": return appointment.status !== "cancelled" && isUpcoming(appointment, now);
        case "today": return dayKey(appointment.scheduledAt) === today;
        case "pending": return appointment.status === "pending" && isUpcoming(appointment, now);
        case "past": return !isUpcoming(appointment, now);
        default: return true;
      }
    };
    const list = appointments.filter((appointment) => inView(appointment) && (!query || [appointment.fullName, appointment.email, appointment.phone]
      .some((value) => value.toLocaleLowerCase("fr-FR").includes(query))));
    // Passés : du plus récent au plus ancien ; sinon dans l’ordre du jour.
    return view === "past" ? list.sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt)) : list;
  }, [appointments, search, view, now, today]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error || "Connexion impossible.");
        return;
      }
      setPassword("");
      await loadAppointments();
    } catch {
      setError("Le serveur ne répond pas. Réessayez dans quelques instants.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
      setAuthenticated(false);
      setAppointments([]);
      setError("");
    } catch {
      setError("La déconnexion n’a pas abouti. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  async function refreshAppointments() {
    setRefreshing(true);
    await loadAppointments();
    setRefreshing(false);
  }

  async function handleStatusChange(id: string, status: AppointmentStatus) {
    setConfirmCancelId("");
    setUpdatingId(id);
    setError("");
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json() as { appointment?: AdminAppointment; emailSent?: boolean | null; error?: string };
      if (response.status === 401) {
        setAuthenticated(false);
        setAppointments([]);
      }
      if (!response.ok || !result.appointment) {
        setError(result.error || "Le statut n’a pas pu être modifié.");
        return;
      }
      setAppointments((current) => current.map((appointment) => appointment.id === id ? result.appointment! : appointment));
      if (result.emailSent === true) setNotice(`Patient prévenu par e-mail (${statusLabels[status].toLocaleLowerCase("fr-FR")}).`);
      else if (result.emailSent === false) setNotice("Statut modifié, mais l’e-mail n’est pas parti : prévenez le patient par téléphone.");
      else setNotice("");
    } catch {
      setError("Le serveur ne répond pas. Le statut n’a pas été modifié.");
    } finally {
      setUpdatingId("");
    }
  }

  if (checkingSession) {
    return <div className="admin-loading" role="status">Vérification de votre session…</div>;
  }

  if (!authenticated) {
    return (
      <section className="admin-login page-card">
        <h1>Connexion cabinet</h1>
        <p className="admin-login-copy">Connectez-vous pour consulter et gérer les demandes de rendez-vous.</p>
        <form className="admin-login-form" onSubmit={handleLogin}>
          <label htmlFor="admin-password">Mot de passe administrateur</label>
          <input
            autoComplete="current-password"
            id="admin-password"
            maxLength={256}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button admin-login-button" disabled={submitting} type="submit">
            {submitting ? "Connexion…" : "Se connecter"}
          </button>
        </form>
        <p className="admin-security-note">Session protégée, valable 8 heures. Ne partagez pas votre accès.</p>
      </section>
    );
  }

  const active = appointments.filter((appointment) => appointment.status !== "cancelled");
  const todayCount = active.filter((appointment) => dayKey(appointment.scheduledAt) === today).length;
  const pendingCount = active.filter((appointment) => appointment.status === "pending" && isUpcoming(appointment, now)).length;
  const weekEnd = addDays(today, 7);
  const weekCount = active.filter((appointment) => isUpcoming(appointment, now) && dayKey(appointment.scheduledAt) < weekEnd).length;

  return (
    <section className="admin-dashboard">
      <header className="admin-heading">
        <div>
          <h1>Vos rendez-vous.</h1>
          <p>Confirmez les nouvelles demandes et lancez vos téléconsultations. La liste se met à jour toutes les minutes.</p>
        </div>
        <div className="admin-heading-actions">
          <button className="button button-secondary" disabled={refreshing} onClick={() => void refreshAppointments()} type="button">{refreshing ? "Actualisation…" : "Actualiser"}</button>
          <button className="admin-logout" disabled={submitting} onClick={() => void handleLogout()} type="button">Déconnexion</button>
        </div>
      </header>

      {call && (
        <section className="page-card admin-call" aria-label="Consultation en cours">
          <div className="admin-list-heading">
            <div>
              <h2>{call.kind === "audio" ? "Appel vocal" : "Consultation vidéo"} avec {call.patient}</h2>
              <p>Vous êtes l’hôte de la salle. Quitter l’appel ferme ce panneau.</p>
            </div>
          </div>
          <DailyCall url={call.url} token={call.token} kind={call.kind} onLeave={() => setCall(null)} />
        </section>
      )}

      <div className="admin-tabs" role="tablist" aria-label="Espace cabinet">
        <button type="button" role="tab" aria-selected={tab === "appointments"} className={tab === "appointments" ? "is-selected" : ""} onClick={() => setTab("appointments")}>Rendez-vous</button>
        <button type="button" role="tab" aria-selected={tab === "availability"} className={tab === "availability" ? "is-selected" : ""} onClick={() => setTab("availability")}>Horaires</button>
      </div>

      {tab === "availability" ? <AvailabilityEditor onUnauthorized={handleUnauthorized} /> : <>
      <div className="admin-stats" aria-label="Résumé">
        <button type="button" className={`page-card admin-stat${view === "today" ? " is-selected" : ""}`} onClick={() => setView("today")}><span>Aujourd’hui</span><strong>{todayCount}</strong></button>
        <button type="button" className={`page-card admin-stat${pendingCount ? " has-pending" : ""}${view === "pending" ? " is-selected" : ""}`} onClick={() => setView("pending")}><span>À confirmer</span><strong>{pendingCount}</strong></button>
        <button type="button" className={`page-card admin-stat${view === "upcoming" ? " is-selected" : ""}`} onClick={() => setView("upcoming")}><span>Dans les 7 jours</span><strong>{weekCount}</strong></button>
      </div>

      <section className="page-card admin-appointments" aria-labelledby="appointments-heading">
        <div className="admin-list-heading">
          <div>
            <h2 id="appointments-heading">Rendez-vous</h2>
            <div className="admin-views" role="group" aria-label="Afficher">
              {views.map((item) => (
                <button key={item.value} type="button" aria-pressed={view === item.value} className={view === item.value ? "is-selected" : ""} onClick={() => setView(item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="admin-filters">
            <label className="admin-search-label" htmlFor="admin-search">Rechercher</label>
            <input id="admin-search" onChange={(event) => setSearch(event.target.value)} placeholder="Nom, e-mail ou téléphone" value={search} />
          </div>
        </div>

        {error && <p className="admin-alert" role="alert">{error}</p>}
        {notice && <p className="manage-notice" role="status">{notice}</p>}
        {filteredAppointments.length === 0 ? (
          <div className="admin-empty">{appointments.length === 0 ? "Aucune demande de rendez-vous pour le moment." : (search ? "Aucun rendez-vous ne correspond à cette recherche." : "Aucun rendez-vous dans cette liste.")}</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Date</th><th>Patient</th><th>Consultation</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {filteredAppointments.map((appointment) => (
                  <tr key={appointment.id} className={dayKey(appointment.scheduledAt) === today && appointment.status !== "cancelled" ? "is-today" : undefined}>
                    <td data-label="Date" className="admin-when">
                      <strong>{timeFormat.format(new Date(appointment.scheduledAt))}</strong>
                      <span>{dayKey(appointment.scheduledAt) === today ? "Aujourd’hui" : dayFormat.format(new Date(appointment.scheduledAt))}</span>
                    </td>
                    <td data-label="Patient">
                      <strong>{appointment.fullName}</strong>
                      <a href={`tel:${appointment.phone.replace(/[^+\d]/g, "")}`}>{appointment.phone}</a>
                      <a href={`mailto:${appointment.email}`}>{appointment.email}</a>
                    </td>
                    <td data-label="Consultation">
                      <span className={`admin-kind kind-${appointment.kind}`}>{kindLabels[appointment.kind]}</span>
                      <span className="admin-reason">{reasonLabel(appointment.reason)}</span>
                      {appointment.kind !== "in_person" && appointment.status === "confirmed" && isCallOpen(appointment.scheduledAt, now) && (
                        <button className="button admin-call-button" type="button" disabled={updatingId === appointment.id || Boolean(call)} onClick={() => void startCall(appointment)}>
                          {appointment.kind === "audio" ? "Démarrer l’appel" : "Démarrer la vidéo"}
                        </button>
                      )}
                    </td>
                    <td data-label="Statut">
                      <span className={`admin-status status-${appointment.status}`}>{statusLabels[appointment.status]}</span>
                      {appointment.status === "cancelled" && appointment.cancelledBy && (
                        <span className="admin-reason">{appointment.cancelledBy === "patient" ? "par le patient" : "par le cabinet"}</span>
                      )}
                      {appointment.status !== "cancelled" && isUpcoming(appointment, now) && (
                        confirmCancelId === appointment.id ? (
                          <div className="admin-actions admin-confirm-cancel" role="group" aria-label={`Annuler le rendez-vous de ${appointment.fullName}`}>
                            <span>Annuler et prévenir le patient ?</span>
                            <button type="button" className="admin-action is-danger" disabled={updatingId === appointment.id} onClick={() => void handleStatusChange(appointment.id, "cancelled")}>Oui, annuler</button>
                            <button type="button" className="admin-action" onClick={() => setConfirmCancelId("")}>Non</button>
                          </div>
                        ) : (
                          <div className="admin-actions">
                            {appointment.status === "pending" && (
                              <button type="button" className="admin-action is-primary" disabled={updatingId === appointment.id} onClick={() => void handleStatusChange(appointment.id, "confirmed")}>
                                {updatingId === appointment.id ? "…" : "Confirmer"}
                              </button>
                            )}
                            <button type="button" className="admin-action" disabled={updatingId === appointment.id} onClick={() => setConfirmCancelId(appointment.id)}>Annuler</button>
                          </div>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-privacy-note">Ces informations sont confidentielles. Utilisez uniquement un appareil et un réseau de confiance.</p>
      </section>
      </>}
    </section>
  );
}