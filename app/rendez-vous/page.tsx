import type { Metadata } from "next";
import { Suspense } from "react";
import BookingForm from "@/app/components/booking-form";
import PageShell, { PageIntro } from "@/app/components/page-shell";

export const metadata: Metadata = {
  title: "Prendre rendez-vous — SOS Dermato",
  description: "Envoyez une demande de rendez-vous en dermatologie au cabinet ou à distance.",
};

export default function BookingPage() {

  return (
    <PageShell>
      <main className="subpage-main">
        <PageIntro
          title="Un créneau, à votre rythme."
          description="Choisissez le format, le motif puis un créneau libre. Le cabinet confirme votre rendez-vous par e-mail."
        />
        <div className="section-wrap booking-form-wrap">
          <Suspense fallback={<div className="page-card booking-form-loading" aria-live="polite">Préparation du formulaire…</div>}>
            <BookingForm />
          </Suspense>
        </div>
      </main>
    </PageShell>
  );
}