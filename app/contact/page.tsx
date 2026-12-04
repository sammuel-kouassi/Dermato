import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { PageIntro } from "@/app/components/page-shell";
import PracticeMap from "@/app/components/practice-map";
import { practice } from "@/lib/practice";

export const metadata: Metadata = {
  title: "Contact — SOS Dermato",
  description: `Contacter ${practice.doctor}, ${practice.specialty.toLowerCase()} à ${practice.clinicShort}, Cocody (Abidjan).`,
};

export default function ContactPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro title="Nous sommes à votre écoute." description="Appelez le cabinet, écrivez sur WhatsApp ou envoyez une demande de rendez-vous : le cabinet vous recontacte pour confirmer." />
        <section className="section-wrap content-grid contact-grid">
          <article className="page-card info-card">
            <h2>Au cabinet</h2>
            <p><strong>{practice.clinic}</strong></p>
            <address className="practice-address">
              {practice.addressLines.map((line) => <span key={line}>{line}</span>)}
            </address>
            <ul className="practice-phones">
              {practice.phones.map((phone) => (
                <li key={phone.href}>
                  <a href={phone.href}>{phone.label}</a>
                  {phone.label === practice.whatsapp.label && <> (appel ou <a href={practice.whatsapp.href} target="_blank" rel="noopener noreferrer">WhatsApp</a>)</>}
                </li>
              ))}
            </ul>
            <a className="text-link" href="#practice-map-title">Voir la carte</a>
          </article>
          <article className="page-card info-card">
            <h2>Demander un rendez-vous</h2>
            <p>Indiquez vos coordonnées et le créneau souhaité. N’ajoutez pas de symptômes, de photos ni de documents médicaux au formulaire ni sur WhatsApp.</p>
            <Link className="button" href="/rendez-vous">Ouvrir le formulaire</Link>
          </article>
        </section>
        <PracticeMap />
        <p className="section-wrap medical-disclaimer">Ce site ne surveille pas les urgences et ne remplace pas un service médical d’urgence. En cas d’urgence, appelez {practice.emergency}.</p>
      </main>
    </PageShell>
  );
}
