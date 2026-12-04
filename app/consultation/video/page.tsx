import type { Metadata } from "next";
import CallRoom from "@/app/components/call-room";
import PageShell, { PageIntro } from "@/app/components/page-shell";

export const metadata: Metadata = {
  title: "Préparer une consultation vidéo — SOS Dermato",
  description: "Vérifiez votre caméra et votre microphone avant une demande de téléconsultation.",
};

export default function VideoConsultationPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="Préparez votre caméra."
          description="Vérifiez votre équipement avant votre rendez-vous. Le jour du rendez-vous, vous rejoindrez la consultation depuis votre lien personnel reçu par e-mail."
        />
        <div className="section-wrap call-room-wrap"><CallRoom mode="video" /></div>
      </main>
    </PageShell>
  );
}