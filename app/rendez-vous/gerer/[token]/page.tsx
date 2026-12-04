import type { Metadata } from "next";
import { Suspense } from "react";
import ManageAppointment from "@/app/components/manage-appointment";
import PageShell from "@/app/components/page-shell";

// Lien personnel : jamais indexé, et jamais transmis à un autre site via l'en-tête Referer.
export const metadata: Metadata = {
  title: "Mon rendez-vous — SOS Dermato",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ManageAppointmentPage() {
  return (
    <PageShell>
      <main className="subpage-main">
        <div className="section-wrap manage-wrap">
          <Suspense fallback={<div className="page-card manage-card" role="status">Chargement de votre rendez-vous…</div>}>
            <ManageAppointment />
          </Suspense>
        </div>
      </main>
    </PageShell>
  );
}
