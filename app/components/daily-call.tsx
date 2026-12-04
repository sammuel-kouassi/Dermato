'use client';

import { useEffect, useRef, useState } from "react";
import type { DailyCall as DailyCallObject } from "@daily-co/daily-js";

// Messages lisibles pour les erreurs Daily les plus courantes.
function errorMessage(code: string | undefined) {
  if (code === "account-missing-payment-method") return "La téléconsultation n’est pas encore activée chez notre prestataire vidéo. Merci d’appeler le cabinet.";
  if (code && /exp|nbf|not.*(allowed|available)|expired/i.test(code)) return "La salle n’est ouverte que pendant votre créneau. Réessayez à l’heure du rendez-vous.";
  return "La connexion à la consultation a été interrompue. Rechargez la page puis réessayez.";
}

type Props = {
  url: string;
  token: string;
  kind: "video" | "audio";
  onLeave: () => void;
};

// Salle Daily intégrée à la page. En consultation vocale, la caméra n'est jamais activée.
export default function DailyCall({ url, token, kind, onLeave }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onLeaveRef = useRef(onLeave);
  const [error, setError] = useState("");

  useEffect(() => {
    onLeaveRef.current = onLeave;
  }, [onLeave]);

  useEffect(() => {
    let frame: DailyCallObject | null = null;
    let cancelled = false;
    let failed = false;

    import("@daily-co/daily-js")
      .then(({ default: Daily }) => {
        if (cancelled || !containerRef.current) return;
        frame = Daily.createFrame(containerRef.current, {
          url,
          token,
          lang: "fr",
          showLeaveButton: true,
          showFullscreenButton: kind === "video",
          iframeStyle: { width: "100%", height: "100%", border: "0", borderRadius: "10px" },
          ...(kind === "audio" ? { videoSource: false, startVideoOff: true } : {}),
        });
        // Après une erreur, on garde le panneau ouvert pour afficher la raison.
        frame.on("left-meeting", () => {
          if (!failed) onLeaveRef.current();
        });
        frame.on("error", (event) => {
          failed = true;
          console.error("[daily]", event?.errorMsg);
          setError(errorMessage(event?.errorMsg));
        });
        return frame.join();
      })
      .catch(() => {
        // Si Daily a déjà signalé une erreur, son message (plus précis) reste affiché.
        if (!cancelled && !failed) setError("La salle de consultation n’a pas pu s’ouvrir sur ce navigateur.");
      });

    return () => {
      cancelled = true;
      void frame?.destroy();
    };
  }, [url, token, kind]);

  return (
    <div className={`daily-call daily-call-${kind}`}>
      {error && (
        <div className="form-error daily-call-error" role="alert">
          <p>{error}</p>
          <button type="button" className="text-link" onClick={() => onLeaveRef.current()}>Fermer</button>
        </div>
      )}
      <div className="daily-call-frame" ref={containerRef} />
    </div>
  );
}
