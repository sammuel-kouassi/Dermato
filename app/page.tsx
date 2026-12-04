import Link from "next/link";
import ContactLauncher from "./components/contact-launcher";
import Icon from "./components/line-icon";
import SiteFooter from "./components/site-footer";
import HeroStage from "./components/hero-stage";
import SiteHeader from "./components/site-header";
import { practice } from "@/lib/practice";

const services = [
  {
    title: "Consultations",
    description: "Peau, cheveux, ongles et IST : un examen et un diagnostic au cabinet, aux Deux-Plateaux.",
    image: "service-skin",
    href: "/services#consultations",
    label: "Voir les consultations",
  },
  {
    title: "Téléconsultation",
    description: "En vidéo ou par appel vocal, depuis chez vous, pour un premier avis ou le suivi d’un traitement.",
    image: "service-video",
    href: "/teleconsultation",
    label: "Comprendre la téléconsultation",
  },
  {
    title: "Conseils et cosmétiques",
    description: "Une routine adaptée à votre peau et au climat d’Abidjan, et des produits choisis sans risque.",
    image: "service-care",
    href: "/services#cosmetiques",
    label: "Voir les conseils",
  },
];

const steps = [
  { title: "Choisissez votre créneau", text: "Au cabinet, en vidéo ou par téléphone : vos motifs, puis un horaire libre dans l’agenda de la dermatologue." },
  { title: "Le cabinet confirme", text: "Vous recevez un e-mail avec votre lien personnel. Il permet aussi de déplacer ou d’annuler le rendez-vous." },
  { title: "Vous consultez", text: "Au cabinet, ou depuis votre lien personnel quelques minutes avant l’heure pour une téléconsultation." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero section-wrap" id="accueil">
          <div className="hero-copy">
            <h1>La dermatologie<br />qui se rapproche de&nbsp;vous.</h1>
            <p className="hero-description">
              {practice.doctor}, {practice.specialty.toLowerCase()}, vous reçoit au cabinet aux Deux-Plateaux
              ou en téléconsultation. Choisissez un créneau libre en ligne, la confirmation arrive par e-mail.
            </p>
            <div className="hero-actions">
              <Link className="button" href="/rendez-vous">Prendre rendez-vous</Link>
              <a className="text-link" href="#services">Découvrir nos services</a>
            </div>
          </div>
          <HeroStage>
            <div className="hero-art-halo" />
            <div className="hero-portrait" role="img" aria-label={`${practice.doctor}, ${practice.specialty.toLowerCase()}`} />
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="float-card appointment-float">
              <span className="float-icon"><Icon name="calendar" size={19} /></span>
              <span><strong>Au cabinet ou à distance</strong><small>Vidéo, téléphone ou présentiel</small></span>
            </div>
            <div className="float-card note-float">
              <span className="note-check"><Icon name="check" size={13} /></span>
              <span><strong>{practice.doctor}</strong><small>{practice.specialty}, {practice.clinicShort}</small></span>
            </div>
          </HeroStage>
        </section>

        <section className="promise-strip" aria-label="Formats de consultation">
          <div className="promise-item"><span className="promise-icon"><Icon name="video" size={19} /></span><span>Consultations <strong>à distance</strong></span></div>
          <span className="promise-divider" />
          <div className="promise-item"><span className="promise-icon"><Icon name="pin" size={19} /></span><span>Rendez-vous <strong>au cabinet</strong></span></div>
          <span className="promise-divider" />
          <div className="promise-item"><span className="promise-icon"><Icon name="message" size={19} /></span><span>Conseils <strong>personnalisés</strong></span></div>
        </section>

        <section className="services-section section-wrap" id="services">
          <div className="section-heading">
            <h2>La bonne attention,<br />au bon moment.</h2>
            <p>Chaque peau est différente. La consultation commence par écouter ce qui vous amène, puis la dermatologue vous propose une prise en charge adaptée.</p>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <article className="service-card" key={service.title}>
                <div className={`service-image ${service.image}`} />
                <div className="service-card-copy">
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <Link className="service-link" href={service.href}>{service.label}</Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="tele-section" id="teleconsultation">
          <div className="tele-inner section-wrap">
            <div className="tele-visual" aria-hidden="true">
              <div className="tele-orb"><div className="orb-inner" /></div>
              <div className="tele-phone">
                <div className="phone-camera"><span /></div>
                <div className="phone-screen">
                  <div className="phone-image" />
                  <div className="call-label"><span /> Consultation en cours</div>
                  <div className="phone-controls"><span><Icon name="mic" size={13} /></span><span><Icon name="video" size={13} /></span><span><Icon name="phone-off" size={13} /></span></div>
                </div>
              </div>
              <div className="tele-badge"><span className="badge-pulse" /> Simple, confidentiel, à votre rythme</div>
            </div>
            <div className="tele-copy">
              <h2>Votre spécialiste,<br />à portée de clic.</h2>
              <p>Un échange en vidéo ou par téléphone, sans déplacement. La téléconsultation vous permet de parler de votre peau depuis l’endroit où vous vous sentez bien, quand la situation s’y prête.</p>
              <ul className="tele-benefits">
                <li><span><Icon name="check" size={14} /></span> Sans application : tout se passe dans votre navigateur</li>
                <li><span><Icon name="check" size={14} /></span> Vidéo ou appel vocal, selon vos préférences</li>
                <li><span><Icon name="check" size={14} /></span> Une salle privée, ouverte seulement pendant votre créneau</li>
              </ul>
              <Link className="button button-light" href="/teleconsultation">Choisir ma consultation</Link>
            </div>
          </div>
        </section>

        <section className="steps-section section-wrap" id="dermatologue">
          <div className="steps-heading">
            <h2>Votre rendez-vous,<br />en trois étapes.</h2>
            <p>Du formulaire à la consultation, voici ce qui se passe.</p>
          </div>
          <ol className="steps-grid">
            {steps.map((step, index) => (
              <li className="step-card" key={step.title}>
                <span className="step-number">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-practical section-wrap" aria-label="Informations pratiques">
          <div>
            <span className="promise-icon"><Icon name="pin" size={19} /></span>
            <h2>Le cabinet</h2>
            <p>{practice.clinicShort}<br />{practice.addressLines[0]}, {practice.addressLines[1]}</p>
            <Link className="text-link" href="/cabinet#practice-map-title">Calculer mon itinéraire</Link>
          </div>
          <div>
            <span className="promise-icon"><Icon name="phone" size={19} /></span>
            <h2>Téléphone et WhatsApp</h2>
            <p><a href={practice.phones[0].href}>{practice.phones[0].label}</a><br />Appel ou message WhatsApp</p>
            <a className="text-link" href={practice.whatsapp.href} target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a>
          </div>
          <div>
            <span className="promise-icon"><Icon name="calendar" size={19} /></span>
            <h2>Horaires</h2>
            <p>Du lundi au samedi, uniquement sur rendez-vous.</p>
            <Link className="text-link" href="/cabinet#cabinet-hours-title">Voir les horaires</Link>
          </div>
        </section>

        <section className="closing-section section-wrap">
          <div className="closing-card">
            <div className="closing-copy">
              <h2>Et si on prenait<br />soin de votre peau ?</h2>
              <p>La réservation prend deux minutes. Vous recevez la confirmation par e-mail.</p>
            </div>
            <Link className="button button-light" href="/rendez-vous">Prendre rendez-vous</Link>
          </div>
        </section>
      </main>
      <SiteFooter />

      <ContactLauncher />
    </>
  );
}
