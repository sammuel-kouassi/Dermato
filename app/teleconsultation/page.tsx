import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { PageIntro } from "@/app/components/page-shell";
import DeviceTest from "@/app/components/device-test";
import { practice } from "@/lib/practice";
import { CALL_OPENS_MINUTES_BEFORE } from "@/lib/schedule";

export const metadata: Metadata = {
  title: "Téléconsultation — SOS Dermato",
  description: `Consultez ${practice.doctor}, dermato-vénérologue, en vidéo ou par appel vocal depuis chez vous, sans application à installer.`,
};

const formats = [
  {
    id: "video",
    title: "En vidéo",
    text: "La dermatologue voit la zone concernée en direct. C’est le format à privilégier pour la peau, les cheveux et les ongles.",
    points: ["Caméra du téléphone ou de l’ordinateur", "Partage d’écran possible pour montrer un document", "Idéal pour un premier avis ou un suivi"],
    cta: { label: "Réserver une vidéo", href: "/rendez-vous?type=video" },
  },
  {
    id: "audio",
    title: "Par appel vocal",
    text: "Un échange sans caméra, quand la parole suffit : point sur un traitement, résultats d’analyses, conseils.",
    points: ["Votre caméra n’est jamais activée", "Fonctionne avec une connexion modeste", "Adapté au suivi et aux questions"],
    cta: { label: "Réserver un appel", href: "/rendez-vous?type=audio" },
  },
];

const steps = [
  { title: "Vous réservez", text: "Choisissez « En vidéo » ou « Par téléphone », vos motifs et un créneau libre." },
  { title: "Le cabinet confirme", text: "Vous recevez un e-mail de confirmation avec votre lien personnel. Gardez-le : il ouvre votre consultation." },
  { title: "Le jour J", text: `Ouvrez votre lien ${CALL_OPENS_MINUTES_BEFORE} minutes avant l’heure et cliquez sur « Rejoindre la consultation ». La dermatologue vous rejoint à l’heure prévue.` },
  { title: "Et ensuite", text: "La dermatologue vous explique la suite : traitement, examens complémentaires ou rendez-vous au cabinet si un examen sur place est nécessaire." },
];

const suited = [
  "Acné, eczéma, taches ou rougeurs déjà connues",
  "Suivi d’un traitement en cours",
  "Chute de cheveux, premier avis",
  "Lecture de résultats d’analyses",
  "Questions sur les IST, en toute confidentialité",
  "Conseils de soin et de cosmétiques",
];

const inPerson = [
  "Contrôle des grains de beauté",
  "Lésion qui change, saigne ou ne guérit pas",
  "Examen complet de la peau",
  "Prélèvements et soins sur place",
];

const checklist = [
  "Une connexion internet stable (wifi ou 4G)",
  "Un navigateur récent : Chrome, Safari, Firefox ou Edge",
  "Un endroit calme, où vous pouvez parler librement",
  "En vidéo, la lumière du jour en face de vous",
  "La liste de vos traitements et vos produits de soin",
  "Vos résultats d’analyses, si vous en avez",
];

export default function TeleconsultationPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="La consultation, à distance."
          description={`Consultez ${practice.doctor} depuis chez vous, en vidéo ou par appel vocal. Directement dans votre navigateur, sans application à installer.`}
        />

        <section className="section-wrap tele-formats" aria-label="Formats de téléconsultation">
          {formats.map((format) => (
            <article className="page-card tele-format" key={format.id}>
              <h2>{format.title}</h2>
              <p>{format.text}</p>
              <ul className="service-offer-details">
                {format.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
              <div className="service-offer-actions">
                <Link className="button button-small" href={format.cta.href}>{format.cta.label}</Link>
                <a className="text-link" href={`#test-${format.id}`}>Tester mon matériel</a>
              </div>
            </article>
          ))}
        </section>

        <section className="section-wrap tele-steps" aria-labelledby="tele-steps-title">
          <h2 id="tele-steps-title" className="tele-section-title">Comment ça se passe</h2>
          <ol>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="tele-step-number" aria-hidden="true">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section-wrap tele-fit" aria-labelledby="tele-fit-title">
          <h2 id="tele-fit-title" className="tele-section-title">À distance ou au cabinet ?</h2>
          <div className="tele-fit-grid">
            <div className="tele-fit-card is-remote">
              <h3>Se prête bien à la téléconsultation</h3>
              <ul>{suited.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div className="tele-fit-card is-onsite">
              <h3>Demande une consultation au cabinet</h3>
              <ul>{inPerson.map((item) => <li key={item}>{item}</li>)}</ul>
              <Link className="text-link" href="/rendez-vous?type=in_person">Réserver au cabinet</Link>
            </div>
          </div>
          <p className="tele-fit-note">En cas de doute, réservez une téléconsultation : si un examen sur place est nécessaire, la dermatologue vous le dira.</p>
        </section>

        <section className="section-wrap tele-prepare" aria-labelledby="tele-prepare-title">
          <div className="tele-prepare-copy">
            <h2 id="tele-prepare-title" className="tele-section-title">Bien préparer votre consultation</h2>
            <ul className="tele-checklist">
              {checklist.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <DeviceTest />
        </section>

        <section className="section-wrap tele-privacy" aria-labelledby="tele-privacy-title">
          <h2 id="tele-privacy-title">Une consultation confidentielle</h2>
          <p>
            Chaque rendez-vous a sa propre salle privée. Elle ne s’ouvre qu’avec votre lien personnel, uniquement pendant votre créneau,
            et seule la dermatologue peut vous y rejoindre. La consultation n’est pas enregistrée.
            N’envoyez pas de photos ni d’informations médicales par e-mail ou par messagerie : montrez-les pendant la consultation.
          </p>
          <p className="tele-privacy-emergency">Une téléconsultation ne remplace pas les urgences. En cas d’urgence, appelez {practice.emergency}.</p>
        </section>
      </main>
    </PageShell>
  );
}
