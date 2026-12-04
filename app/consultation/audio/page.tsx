import type { Metadata } from "next";
import CallRoom from "@/app/components/call-room";
import PageShell, { PageIntro } from "@/app/components/page-shell";

export const metadata: Metadata = {
  title: "Préparer une consultation audio — SOS Dermato",
  description: "Vérifiez votre microphone avant une demande de téléconsultation audio.",
};

export default function AudioConsultationPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="Préparez votre appel."
          description="Testez votre microphone avant votre rendez-vous téléphonique. Le jour du rendez-vous, l’appel se lance depuis votre lien personnel reçu par e-mail, sans caméra."
        />
        <div className="section-wrap call-room-wrap"><CallRoom mode="audio" /></div>
      </main>
    </PageShell>
  );
}