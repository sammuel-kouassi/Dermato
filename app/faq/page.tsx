import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { PageIntro } from "@/app/components/page-shell";
import { practice } from "@/lib/practice";
import {
  BOOKING_HORIZON_DAYS,
  CALL_CLOSES_MINUTES_AFTER,
  CALL_OPENS_MINUTES_BEFORE,
  MAX_REASONS,
  MIN_NOTICE_MINUTES,
} from "@/lib/schedule";

export const metadata: Metadata = {
  title: "Questions fréquentes — SOS Dermato",
  description: "Rendez-vous, téléconsultation, consultation au cabinet et confidentialité : les réponses aux questions les plus fréquentes.",
};

type Group = { id: string; title: string; items: { q: string; a: string }[] };

const doctorLine = practice.whatsapp.label;

const groups: Group[] = [
  {
    id: "rendez-vous",
    title: "Prendre rendez-vous",
    items: [
      {
        q: "Comment prendre rendez-vous ?",
        a: `En ligne, en trois étapes : le type de consultation et vos motifs, un créneau libre, puis vos coordonnées. Vous pouvez aussi appeler le cabinet ou écrire sur WhatsApp au ${doctorLine}.`,
      },
      {
        q: "Mon rendez-vous est-il confirmé tout de suite ?",
        a: "Pas immédiatement. Le créneau est réservé pour vous dès l’envoi, puis le cabinet confirme la demande. Vous recevez alors un e-mail de confirmation.",
      },
      {
        q: "Jusqu’à quand puis-je réserver ?",
        a: `Les créneaux s’ouvrent jusqu’à ${Math.round(BOOKING_HORIZON_DAYS / 7)} semaines à l’avance. Un créneau doit être réservé au moins ${MIN_NOTICE_MINUTES / 60} heures avant son début.`,
      },
      {
        q: "Puis-je indiquer plusieurs motifs ?",
        a: `Oui, jusqu’à ${MAX_REASONS} motifs pour un même rendez-vous, par exemple « Acné » et « Taches ». Cela aide la dermatologue à préparer la consultation.`,
      },
      {
        q: "Comment annuler ou déplacer mon rendez-vous ?",
        a: "Avec le lien personnel affiché à la fin de la réservation et envoyé par e-mail. Il permet d’annuler ou de choisir un autre créneau jusqu’à l’heure du rendez-vous. Un rendez-vous déplacé est de nouveau confirmé par le cabinet.",
      },
      {
        q: "J’ai perdu mon lien personnel. Que faire ?",
        a: "Retrouvez l’e-mail de confirmation, en vérifiant aussi les courriers indésirables. Sinon, appelez le cabinet : il peut annuler ou déplacer le rendez-vous pour vous.",
      },
    ],
  },
  {
    id: "teleconsultation",
    title: "Téléconsultation",
    items: [
      {
        q: "Comment se déroule une téléconsultation ?",
        a: `Le jour du rendez-vous, ouvrez votre lien personnel ${CALL_OPENS_MINUTES_BEFORE} minutes avant l’heure et cliquez sur « Rejoindre la consultation ». La dermatologue vous rejoint à l’heure prévue, en vidéo ou par appel vocal selon votre choix.`,
      },
      {
        q: "Dois-je installer une application ?",
        a: "Non. La consultation s’ouvre dans votre navigateur : Chrome, Safari, Firefox ou Edge, sur téléphone ou ordinateur. Autorisez l’accès à la caméra et au micro quand le navigateur le demande.",
      },
      {
        q: "Comment vérifier que mon matériel fonctionne ?",
        a: "La page Téléconsultation propose un test de la caméra et du micro. Il ne vous met en relation avec personne et n’enregistre rien.",
      },
      {
        q: "Quels problèmes peuvent être vus à distance ?",
        a: "Le suivi d’un traitement, l’acné, l’eczéma, les taches, la chute de cheveux, la lecture de résultats ou les questions sur les IST. Les grains de beauté et les lésions qui changent ou saignent demandent un examen au cabinet.",
      },
      {
        q: "Je suis en retard, puis-je encore me connecter ?",
        a: `Oui, la salle reste ouverte jusqu’à ${CALL_CLOSES_MINUTES_AFTER} minutes après l’heure prévue. Si vous n’arrivez pas à vous connecter, appelez le cabinet.`,
      },
    ],
  },
  {
    id: "cabinet",
    title: "Au cabinet",
    items: [
      {
        q: "Où se trouve le cabinet ?",
        a: `${practice.clinic}, ${practice.addressLines[0]}, ${practice.addressLines[1]}. La page Le cabinet calcule votre itinéraire en voiture ou à pied.`,
      },
      {
        q: "Que dois-je apporter ?",
        a: "Vos ordonnances et la liste de vos médicaments, vos résultats d’analyses, et les produits que vous appliquez sur la peau ou les cheveux.",
      },
      {
        q: "Puis-je venir sans rendez-vous ?",
        a: "Les consultations se font sur rendez-vous. Réservez en ligne ou appelez le cabinet pour connaître le prochain créneau libre.",
      },
    ],
  },
  {
    id: "confidentialite",
    title: "Confidentialité",
    items: [
      {
        q: "Mes informations sont-elles protégées ?",
        a: "Le formulaire ne demande que vos coordonnées et vos motifs de consultation. Votre lien personnel est unique, et seule une empreinte chiffrée en est conservée.",
      },
      {
        q: "La téléconsultation est-elle enregistrée ?",
        a: "Non. Chaque rendez-vous a sa propre salle privée, ouverte uniquement pendant votre créneau, et seule la dermatologue peut vous y rejoindre.",
      },
      {
        q: "Puis-je envoyer des photos par e-mail ou WhatsApp ?",
        a: "Évitez-le : ces messageries ne sont pas faites pour des données médicales. Montrez la zone concernée pendant la consultation.",
      },
    ],
  },
  {
    id: "urgences",
    title: "Urgences",
    items: [
      {
        q: "Que faire en cas d’urgence ?",
        a: `Le site et la téléconsultation ne sont pas des services d’urgence. En cas d’urgence, appelez ${practice.emergency}.`,
      },
    ],
  },
];

// Données structurées : la page peut apparaître avec ses réponses dans les moteurs de recherche.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: groups.flatMap((group) =>
    group.items.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  ),
};

export default function FaqPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="Vos questions, nos réponses."
          description="Rendez-vous, téléconsultation, visite au cabinet : tout ce qu’il faut savoir avant de consulter."
        />
        <div className="section-wrap faq-layout">
          <nav className="faq-nav" aria-label="Thèmes">
            {groups.map((group, index) => (
              <a key={group.id} href={`#${group.id}`}>
                <span aria-hidden="true">{index + 1}</span>
                {group.title}
              </a>
            ))}
          </nav>
          <div className="faq-groups">
            {groups.map((group) => (
              <section key={group.id} id={group.id} className="faq-group" aria-labelledby={`${group.id}-title`}>
                <h2 id={`${group.id}-title`}>{group.title}</h2>
                <div className="faq-list">
                  {group.items.map((item) => (
                    <details className="faq-item" key={item.q}>
                      <summary>{item.q}</summary>
                      <p>{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
            <aside className="faq-cta">
              <div>
                <h2>Vous n’avez pas trouvé votre réponse ?</h2>
                <p>
                  Appelez le cabinet au <a href={practice.phones[0].href}>{practice.phones[0].label}</a> ou écrivez sur{" "}
                  <a href={practice.whatsapp.href} target="_blank" rel="noopener noreferrer">WhatsApp</a>.
                </p>
              </div>
              <Link className="button" href="/rendez-vous">Prendre rendez-vous</Link>
            </aside>
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </main>
    </PageShell>
  );
}
