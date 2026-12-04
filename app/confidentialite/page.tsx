import type { Metadata } from "next";
import PageShell, { PageIntro } from "@/app/components/page-shell";

export const metadata: Metadata = {
  title: "Confidentialité — SOS Dermato",
  description: "Informations sur les données recueillies lors d’une demande de rendez-vous.",
};

export default function PrivacyPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro title="Vos données, avec attention." description="Cette page décrit le fonctionnement prévu du formulaire de demande de rendez-vous et doit être complétée et validée avant toute mise en production." />
        <article className="section-wrap page-card legal-copy">
          <h2>Données demandées</h2>
          <p>Le formulaire demande le nom, l’adresse e-mail, le téléphone, le type et l’horaire souhaités, ainsi que votre accord de traitement. Il ne doit pas recueillir de symptômes, de diagnostic, de photographie ou de document médical.</p>
          <h2>Utilisation et sécurité</h2>
          <p>Ces informations servent uniquement à traiter une demande de rendez-vous. Elles sont envoyées à un endpoint serveur et ne sont pas inscrites dans les journaux applicatifs par ce code. La durée de conservation, les droits des personnes, le responsable de traitement et l’hébergeur doivent être précisés par le cabinet avant l’ouverture du service.</p>
          <h2>Hébergement et données de santé</h2>
          <p>Une demande de rendez-vous auprès d’un professionnel de santé peut révéler une information sensible. Le fournisseur de base de données et de téléconsultation doit donc être choisi et validé selon la juridiction applicable (notamment les exigences d’hébergement de données de santé si elles s’appliquent). Cette maquette ne constitue pas une attestation de conformité.</p>
          <h2>Exercer vos droits</h2>
          <p>Les coordonnées du responsable de traitement et le moyen de le contacter doivent être ajoutés ici avant publication.</p>
        </article>
      </main>
    </PageShell>
  );
}