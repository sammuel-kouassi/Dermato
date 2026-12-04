import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { PageIntro } from "@/app/components/page-shell";
import { practice } from "@/lib/practice";

export const metadata: Metadata = {
  title: "Nos services — SOS Dermato",
  description: `Conseils, consultations au cabinet ou en téléconsultation, cosmétiques et expertises avec ${practice.doctor}, dermato-vénérologue à Abidjan.`,
};

type Service = {
  id: string;
  title: string;
  subtitle?: string;
  intro: string;
  details: string[];
  actions: { label: string; href: string; primary?: boolean }[];
};

// Les quatre services de la carte de visite du cabinet.
const services: Service[] = [
  {
    id: "conseils",
    title: "Conseils",
    intro: "Des réponses claires et des habitudes simples pour prendre soin de votre peau, de vos cheveux et de vos ongles au quotidien.",
    details: [
      "Routine de soin adaptée à votre type de peau et au climat d’Abidjan",
      "Protection solaire, hydratation et hygiène de la peau",
      "Entretien du cuir chevelu, des cheveux et des ongles",
      "Risques de la dépigmentation volontaire et produits à éviter",
      "Prévention des infections sexuellement transmissibles",
    ],
    actions: [{ label: "Demander un conseil", href: "/rendez-vous?motif=cosmetique", primary: true }],
  },
  {
    id: "consultations",
    title: "Consultations",
    subtitle: "Présentielle et téléconsultation",
    intro: "Un examen et un diagnostic par une dermato-vénérologue, au cabinet ou à distance selon votre situation.",
    details: [
      "Maladies de la peau : acné, eczéma, mycoses, taches, rougeurs, démangeaisons",
      "Cheveux et cuir chevelu : chute de cheveux, pellicules, alopécie",
      "Ongles : déformations, colorations, infections",
      "Infections sexuellement transmissibles : dépistage, traitement et suivi, en toute confidentialité",
      "Contrôle des grains de beauté, au cabinet uniquement",
      `Au cabinet : ${practice.clinicShort}, ${practice.addressLines[0]}`,
      "À distance : en vidéo ou par appel vocal, depuis votre lien personnel",
    ],
    actions: [
      { label: "Consulter au cabinet", href: "/rendez-vous?type=in_person", primary: true },
      { label: "Téléconsultation", href: "/rendez-vous?type=video" },
    ],
  },
  {
    id: "cosmetiques",
    title: "Cosmétiques",
    intro: "Un avis médical pour choisir des soins qui conviennent à votre peau, sans danger et sans dépenses inutiles.",
    details: [
      "Choix des produits selon votre peau : grasse, sèche, mixte ou sensible",
      "Lecture des étiquettes et ingrédients à éviter",
      "Taches, teint irrégulier et cicatrices : des solutions sans risque pour la peau",
      "Soins du visage et prévention du vieillissement cutané",
      "Bilan de vos produits actuels : apportez-les à la consultation",
    ],
    actions: [{ label: "Prendre rendez-vous", href: "/rendez-vous?motif=cosmetique", primary: true }],
  },
  {
    id: "expertises",
    title: "Expertises",
    intro: "L’avis d’une spécialiste lorsque la situation demande un regard approfondi ou un document médical.",
    details: [
      "Second avis sur un diagnostic ou un traitement en cours",
      "Avis spécialisé à la demande de votre médecin traitant",
      "Interprétation de résultats d’analyses et de biopsies cutanées",
      "Certificats et rapports médicaux en dermatologie",
    ],
    actions: [{ label: "Demander un avis", href: "/rendez-vous?motif=resultats", primary: true }],
  },
];

export default function ServicesPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="Nos services."
          description={`${practice.doctor}, ${practice.specialty.toLocaleLowerCase("fr-FR")}. ${practice.expertise}.`}
        />
        <section className="section-wrap service-page-grid services-offer">
          {services.map((service) => (
            <article className="page-card info-card service-offer" id={service.id} key={service.id} aria-labelledby={`${service.id}-title`}>
              <h2 id={`${service.id}-title`}>{service.title}</h2>
              {service.subtitle && <p className="service-offer-subtitle">{service.subtitle}</p>}
              <p className="service-offer-intro">{service.intro}</p>
              <ul className="service-offer-details">
                {service.details.map((detail) => <li key={detail}>{detail}</li>)}
              </ul>
              <div className="service-offer-actions">
                {service.actions.map((action) => (
                  <Link key={action.href} className={action.primary ? "button button-small" : "text-link"} href={action.href}>
                    {action.label}
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </section>
        <p className="section-wrap medical-disclaimer">
          Une téléconsultation n’est pas adaptée à toutes les situations : la dermatologue vous orientera vers une consultation au cabinet si nécessaire.
          En cas d’urgence, appelez {practice.emergency}.
        </p>
      </main>
    </PageShell>
  );
}
