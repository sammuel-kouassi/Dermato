import "server-only";

import { practice } from "./practice";
import { formatAppointmentDate, kindLabels, reasonLabel, type AppointmentKind } from "./schedule";

type MailAppointment = {
  fullName: string;
  email: string;
  phone?: string;
  kind: AppointmentKind;
  reason: string;
  scheduledAt: string;
};

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

function appOrigin() {
  return (process.env.APP_ORIGIN || "http://localhost:3000").replace(/\/$/, "");
}

export function manageUrl(token: string) {
  return `${appOrigin()}/rendez-vous/gerer/${token}`;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

function layout(title: string, paragraphs: string[], action?: { label: string; href: string }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;line-height:1.6">${p}</p>`).join("");
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.href)}" style="display:inline-block;background:#1c5f20;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:7px;font-weight:600">${escapeHtml(action.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#faf9f6;font-family:Arial,Helvetica,sans-serif;color:#17301a">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:20px;font-weight:800;margin:0 0 24px;color:#161a16">SOS <span style="color:#1c5f20">DERMATO</span></p>
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0 0 18px">${escapeHtml(title)}</h1>
${body}${button}
<p style="margin:28px 0 0;font-size:13px;color:#5a645e;line-height:1.6">${escapeHtml(practice.doctor)}, ${escapeHtml(practice.specialty.toLowerCase())}<br>${escapeHtml(practice.clinic)}<br>${escapeHtml(practice.addressLines.join(", "))}<br>${escapeHtml(practice.phones[0].label)}</p>
<p style="margin:16px 0 0;font-size:12px;color:#5a645e">En cas d’urgence, appelez ${escapeHtml(practice.emergency)}. Ne répondez pas à cet e-mail avec des informations médicales.</p>
</div></body></html>`;
}

function summary(appointment: MailAppointment) {
  return `<strong>${escapeHtml(formatAppointmentDate(appointment.scheduledAt))}</strong><br>${escapeHtml(kindLabels[appointment.kind])}, ${escapeHtml(reasonLabel(appointment.reason))}`;
}

async function send(to: string, subject: string, html: string) {
  if (!isEmailConfigured()) {
    console.warn(`[email] RESEND_API_KEY ou EMAIL_FROM manquant : e-mail « ${subject} » non envoyé.`);
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html }),
    });
    if (!response.ok) console.error(`[email] Envoi refusé (${response.status}) pour « ${subject} ».`);
    return response.ok;
  } catch {
    console.error(`[email] Service injoignable pour « ${subject} ».`);
    return false;
  }
}

const firstName = (fullName: string) => escapeHtml(fullName.split(" ")[0]);

export function sendRequestReceived(appointment: MailAppointment, token: string) {
  return send(
    appointment.email,
    "Votre demande de rendez-vous est enregistrée",
    layout(
      "Demande enregistrée",
      [
        `Bonjour ${firstName(appointment.fullName)},`,
        `Votre demande de rendez-vous a bien été reçue :<br>${summary(appointment)}`,
        "Elle n’est pas encore confirmée : le cabinet vous recontacte pour valider l’horaire. Vous pouvez annuler ou déplacer la demande depuis votre lien personnel.",
      ],
      { label: "Gérer mon rendez-vous", href: manageUrl(token) },
    ),
  );
}

export function sendConfirmed(appointment: MailAppointment, token: string | null) {
  const remote = appointment.kind !== "in_person";
  return send(
    appointment.email,
    "Votre rendez-vous est confirmé",
    layout(
      "Rendez-vous confirmé",
      [
        `Bonjour ${firstName(appointment.fullName)},`,
        `Votre rendez-vous est confirmé :<br>${summary(appointment)}`,
        remote
          ? `Le jour J, ouvrez votre lien personnel ${"15 minutes"} avant l’heure et cliquez sur « Rejoindre la consultation ». ${appointment.kind === "audio" ? "L’appel est uniquement vocal : un micro suffit." : "Prévoyez un endroit calme et bien éclairé."}`
          : `Rendez-vous au ${escapeHtml(practice.clinic)}, ${escapeHtml(practice.addressLines.join(", "))}.`,
      ],
      token ? { label: remote ? "Ouvrir mon lien de consultation" : "Gérer mon rendez-vous", href: manageUrl(token) } : undefined,
    ),
  );
}

export function sendCancelledByPractice(appointment: MailAppointment) {
  return send(
    appointment.email,
    "Votre rendez-vous est annulé",
    layout("Rendez-vous annulé", [
      `Bonjour ${firstName(appointment.fullName)},`,
      `Le cabinet a dû annuler votre rendez-vous :<br>${summary(appointment)}`,
      `Vous pouvez prendre un nouveau rendez-vous en ligne ou appeler le cabinet au ${escapeHtml(practice.phones[0].label)}.`,
    ], { label: "Prendre un nouveau rendez-vous", href: `${appOrigin()}/rendez-vous` }),
  );
}

// Prévenir le cabinet d'une nouvelle demande, d'une annulation ou d'un déplacement par le patient.
export function notifyPractice(subject: string, appointment: MailAppointment) {
  const to = process.env.PRACTICE_NOTIFY_EMAIL;
  if (!to) return Promise.resolve(false);
  return send(
    to,
    subject,
    layout(subject, [
      `${escapeHtml(appointment.fullName)}${appointment.phone ? `, ${escapeHtml(appointment.phone)}` : ""}`,
      summary(appointment),
    ], { label: "Ouvrir l’espace cabinet", href: `${appOrigin()}/admin` }),
  );
}
