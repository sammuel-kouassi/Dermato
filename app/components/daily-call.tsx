'use client';

import { useEffect, useRef, useState } from "react";
import type { DailyCall as DailyCallObject } from "@daily-co/daily-js";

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
        frame.on("left-meeting", () => onLeaveRef.current());
        frame.on("error", () => setError("La connexion à la consultation a été interrompue."));
        return frame.join();
      })
      .catch(() => {
        if (!cancelled) setError("La salle de consultation n’a pas pu s’ouvrir sur ce navigateur.");
      });

    return () => {
      cancelled = true;
      void frame?.destroy();
    };
  }, [url, token, kind]);

  return (
    <div className={`daily-call daily-call-${kind}`}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="daily-call-frame" ref={containerRef} />
    </div>
  );
}
