'use client';

import { useEffect, useState } from "react";
import CallRoom from "@/app/components/call-room";

type Mode = "video" | "audio";

// Test du matériel intégré à la page, avec un onglet vidéo et un onglet micro seul.
export default function DeviceTest() {
  const [mode, setMode] = useState<Mode>("video");

  // Les liens « Tester mon matériel » (#test-video, #test-audio) choisissent l'onglet.
  useEffect(() => {
    const sync = () => {
      if (window.location.hash === "#test-audio") setMode("audio");
      if (window.location.hash === "#test-video") setMode("video");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <div className="device-test">
      <span id="test-video" className="device-test-anchor" />
      <span id="test-audio" className="device-test-anchor" />
      <h3>Tester mon matériel</h3>
      <div className="route-modes" role="tablist" aria-label="Type de test">
        {(["video", "audio"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            className={mode === value ? "is-selected" : ""}
            onClick={() => setMode(value)}
          >
            {value === "video" ? "Caméra et micro" : "Micro seul"}
          </button>
        ))}
      </div>
      {/* La clé remonte le composant : le test en cours s'arrête quand on change d'onglet. */}
      <CallRoom key={mode} mode={mode} />
    </div>
  );
}
