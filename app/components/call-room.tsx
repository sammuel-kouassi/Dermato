'use client';

import { useEffect, useRef, useState } from "react";
import type { AppointmentType } from "@/lib/booking-validation";

export default function CallRoom({ mode }: { mode: Extract<AppointmentType, "audio" | "video"> }) {
  const isVideo = mode === "video";
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<{ context: AudioContext; frame: number } | null>(null);
  const [heard, setHeard] = useState(false);
  const [testing, setTesting] = useState(false);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [error, setError] = useState("");

  // Niveau réel du micro : chaque barre suit une bande de fréquences de la voix.
  function startMeter(stream: MediaStream) {
    stopMeter();
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;
    context.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const bands = [[2, 5], [5, 9], [9, 14], [14, 22], [22, 34]];
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const bars = meterRef.current?.children;
      let loudest = 0;
      bands.forEach(([from, to], index) => {
        let sum = 0;
        for (let i = from; i < to; i++) sum += data[i];
        const level = sum / (to - from) / 255;
        loudest = Math.max(loudest, level);
        const bar = bars?.[index] as HTMLElement | undefined;
        if (bar) bar.style.height = `${Math.round(14 + level * 86)}%`;
      });
      if (loudest > 0.35) setHeard(true);
      if (audioRef.current) audioRef.current.frame = requestAnimationFrame(tick);
    };
    audioRef.current = { context, frame: requestAnimationFrame(tick) };
  }

  function stopMeter() {
    if (!audioRef.current) return;
    cancelAnimationFrame(audioRef.current.frame);
    void audioRef.current.context.close();
    audioRef.current = null;
    Array.from(meterRef.current?.children ?? []).forEach((bar) => ((bar as HTMLElement).style.height = ""));
  }

  useEffect(() => () => {
    if (audioRef.current) {
      cancelAnimationFrame(audioRef.current.frame);
      void audioRef.current.context.close();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function startTest() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Le navigateur ne permet pas l’accès au matériel. Utilisez un navigateur récent en HTTPS.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: isVideo });
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setMicrophoneEnabled(true);
      setCameraEnabled(true);
      setHeard(false);
      setTesting(true);
      startMeter(stream);
    } catch {
      setError("Accès au microphone ou à la caméra refusé. Autorisez le matériel dans les réglages du navigateur puis réessayez.");
    }
  }

  function stopTest() {
    stopMeter();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setTesting(false);
  }

  function toggleMicrophone() {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicrophoneEnabled(track.enabled);
  }

  function toggleCamera() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraEnabled(track.enabled);
  }

  return (
    <section className="call-room page-card">
      <div className={`call-preview${isVideo ? " has-video" : " is-audio"}`}>
        {isVideo ? (
          <>
            <video ref={videoRef} autoPlay muted playsInline aria-label="Aperçu local de votre caméra" />
            {!testing && <div className="preview-placeholder"><p>L’aperçu caméra apparaîtra ici</p></div>}
          </>
        ) : (
          <div className={`audio-test-indicator${testing ? " is-active" : ""}`}>
            <div className="audio-meter" ref={meterRef} aria-hidden="true"><i /><i /><i /><i /><i /></div>
            <p>{testing ? "Parlez normalement : les barres doivent bouger avec votre voix." : "Le test n’enregistre ni ne transmet votre voix."}</p>
          </div>
        )}
        {isVideo && (
          <div className={`audio-meter audio-meter-overlay${testing ? " is-active" : ""}`} ref={meterRef} aria-hidden="true"><i /><i /><i /><i /><i /></div>
        )}
      </div>
      <p className="call-safety-note">Cet écran vérifie uniquement votre appareil. Il ne vous met pas en relation avec un médecin et aucun appel n’est enregistré ou transmis.</p>
      {testing && (
        <p className={`call-test-result${heard ? " is-ok" : ""}`} role="status">
          {heard ? "Votre micro fonctionne." : "Parlez pour vérifier votre micro…"}
          {heard && isVideo && cameraEnabled ? " Vérifiez aussi que votre visage est bien éclairé." : ""}
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="call-controls">
        {!testing ? (
          <button className="button" type="button" onClick={startTest}>Tester {isVideo ? "la caméra et le micro" : "le microphone"}</button>
        ) : (
          <>
            <button className="button button-secondary" type="button" onClick={toggleMicrophone}>
              {microphoneEnabled ? "Couper le micro" : "Activer le micro"}
            </button>
            {isVideo && <button className="button button-secondary" type="button" onClick={toggleCamera}>{cameraEnabled ? "Couper la caméra" : "Activer la caméra"}</button>}
            <button className="button button-danger" type="button" onClick={stopTest}>Terminer le test</button>
          </>
        )}
      </div>
    </section>
  );
}