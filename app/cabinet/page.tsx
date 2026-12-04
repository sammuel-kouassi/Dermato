import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import PageShell, { PageIntro } from "@/app/components/page-shell";
import PracticeMap from "@/app/components/practice-map";
import OpeningHours from "@/app/components/opening-hours";
import { practice } from "@/lib/practice";

export const metadata: Metadata = {
  title: "Le cabinet — SOS Dermato",
  description: `${practice.doctor}, ${practice.specialty.toLowerCase()} à ${practice.clinicShort}, Deux-Plateaux Vallon, Cocody (Abidjan). Horaires, accès et déroulement de la consultation.`,
};

// Les quatre domaines de la carte de visite : « peau, cheveux, ongles et IST ».
const domains = [
  { title: "La peau", text: "Acné, eczéma, taches, mycoses, démangeaisons, grains de beauté." },
  { title: "Les cheveux", text: "Chute de cheveux, pellicules, maladies du cuir chevelu." },
  { title: "Les ongles", text: "Ongles abîmés, déformés, colorés ou infectés." },
  { title: "Les IST", text: "Dépistage, traitement et suivi, en toute confidentialité." },
];

const bring = [
  "Vos ordonnances et la liste des médicaments que vous prenez",
  "Vos résultats d’analyses ou de biopsie, s’il y en a",
  "Les produits que vous appliquez sur la peau ou les cheveux",
  "Des photos de la lésion si elle varie d’un jour à l’autre",
];

const visit = [
  "Arrivez 10 minutes avant l’heure de votre rendez-vous et présentez-vous à l’accueil du centre.",
  "Évitez le maquillage et le vernis à ongles s’ils couvrent la zone à examiner.",
  "Un empêchement ? Annulez ou déplacez le rendez-vous depuis votre lien personnel, reçu par e-mail.",
];

export default function CabinetPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="Une dermatologie attentive et accessible."
          description={`${practice.doctor} vous reçoit à ${practice.clinicShort}, aux Deux-Plateaux Vallon, et en téléconsultation.`}
        />

        <section className="section-wrap cabinet-doctor" aria-labelledby="cabinet-doctor-title">
          <figure className="cabinet-portrait">
            <Image
              src={practice.portrait}
              alt={`${practice.doctor} dans son cabinet`}
              width={1200}
              height={1480}
              sizes="(max-width: 820px) 100vw, 42vw"
              quality={90}
              priority
            />
          </figure>
          <div className="cabinet-doctor-copy">
            <h2 id="cabinet-doctor-title">{practice.doctor}</h2>
            <p className="doctor-role">{practice.specialty}</p>
            <p className="cabinet-doctor-lead">
              La dermato-vénérologie soigne la peau, les cheveux, les ongles et les infections sexuellement transmissibles.
              La consultation commence par ce qui vous amène : depuis quand, ce que vous avez déjà essayé, ce qui vous gêne au quotidien.
              Vient ensuite l’examen, puis une prise en charge expliquée simplement, que vous pouvez suivre chez vous.
            </p>
            <ul className="cabinet-domains">
              {domains.map((domain) => (
                <li key={domain.title}>
                  <h3>{domain.title}</h3>
                  <p>{domain.text}</p>
                </li>
              ))}
            </ul>
            <div className="service-offer-actions">
              <Link className="button" href="/rendez-vous?type=in_person">Prendre rendez-vous au cabinet</Link>
              <Link className="text-link" href="/services">Voir nos services</Link>
            </div>
          </div>
        </section>

        <section className="section-wrap cabinet-practical" aria-label="Informations pratiques">
          <article className="page-card cabinet-hours" aria-labelledby="cabinet-hours-title">
            <h2 id="cabinet-hours-title">Horaires de consultation</h2>
            <p className="cabinet-card-note">Uniquement sur rendez-vous.</p>
            <Suspense fallback={<p className="hours-fallback">Chargement des horaires…</p>}>
              <OpeningHours />
            </Suspense>
          </article>
          <aside className="cabinet-profile cabinet-contact" aria-labelledby="cabinet-contact-title">
            <h2 id="cabinet-contact-title">Adresse et contact</h2>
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
            <a className="text-link" href="#practice-map-title">Calculer mon itinéraire</a>
          </aside>
        </section>

        <section className="section-wrap cabinet-visit" aria-labelledby="cabinet-visit-title">
          <h2 id="cabinet-visit-title" className="tele-section-title">Votre visite au cabinet</h2>
          <div className="cabinet-visit-grid">
            <div>
              <h3>À apporter</h3>
              <ul className="tele-checklist">
                {bring.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <h3>Le jour du rendez-vous</h3>
              <ul className="cabinet-visit-notes">
                {visit.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        </section>

        <PracticeMap />
      </main>
    </PageShell>
  );
}
