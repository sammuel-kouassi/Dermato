import type { Metadata } from "next";
import PageShell, { PageIntro } from "@/app/components/page-shell";

export const metadata: Metadata = {
  title: "Mentions légales — SOS Dermato",
  description: "Informations légales du site SOS Dermato.",
};

export default function LegalPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro title="Mentions légales." description="Les informations d’éditeur et d’hébergement doivent être renseignées par le cabinet avant publication." />
        <article className="section-wrap page-card legal-copy">
          <h2>Éditeur du site</h2><p>Dr Marie Flavie Yede, dermatologue. CM Care, Centre médical cardio-respiratoire Les Jardins, rue des Jardins, Deux-Plateaux Vallon, Cocody, 01 BP 551 Abidjan Plateau. Téléphone : +225 05 05 05 04 07. Numéro d’inscription à l’Ordre des médecins : à compléter.</p>
          <h2>Directeur ou directrice de publication</h2><p>À renseigner par l’éditeur avant la mise en ligne.</p>
          <h2>Hébergement</h2><p>Nom, adresse et coordonnées de l’hébergeur du site et de la base de données : à renseigner après le choix du fournisseur.</p>
          <h2>Limites d’usage</h2><p>Les contenus de ce site sont informatifs et ne remplacent pas une consultation ni un avis médical personnalisé.</p>
        </article>
      </main>
    </PageShell>
  );
}