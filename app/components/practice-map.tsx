'use client';

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import type { MapRoute } from "./practice-map-leaflet";
import { practice } from "@/lib/practice";

// Leaflet lit `window` dès l'import : la carte n'est rendue que dans le navigateur.
const PracticeMapLeaflet = dynamic(() => import("./practice-map-leaflet"), {
  ssr: false,
  loading: () => <div className="practice-map-canvas practice-map-loading">Chargement de la carte…</div>,
});

type Mode = "car" | "foot";
type Place = { label: string; lat: number; lng: number };

// Services libres OpenStreetMap, appelés directement depuis le navigateur du visiteur.
const ROUTERS: Record<Mode, string> = {
  car: "https://routing.openstreetmap.de/routed-car/route/v1/driving",
  foot: "https://routing.openstreetmap.de/routed-foot/route/v1/foot",
};
// Recherche limitée à la Côte d'Ivoire, avec priorité au Grand Abidjan.
const GEOCODER = "https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ci&accept-language=fr&limit=5&viewbox=-4.25,5.55,-3.75,5.2";

function formatDistance(meters: number) {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;
}

function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

function shortLabel(displayName: string) {
  return displayName.split(",").slice(0, 3).join(",").trim();
}

export default function PracticeMap() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("car");
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [origin, setOrigin] = useState<Place | null>(null);
  const [route, setRoute] = useState<MapRoute | null>(null);
  const [summary, setSummary] = useState<{ distance: number; duration: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function trace(from: Place, travelMode: Mode) {
    setBusy(true);
    setError("");
    setSuggestions([]);
    try {
      const url = `${ROUTERS[travelMode]}/${from.lng},${from.lat};${practice.geo.lng},${practice.geo.lat}?overview=full&geometries=geojson`;
      const response = await fetch(url);
      const result = await response.json();
      const best = result?.routes?.[0];
      if (!response.ok || result.code !== "Ok" || !best) throw new Error();
      setOrigin(from);
      setRoute({
        origin: [from.lat, from.lng],
        originLabel: from.label,
        path: (best.geometry.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]),
      });
      setSummary({ distance: best.distance, duration: best.duration });
    } catch {
      setError("Aucun itinéraire trouvé depuis ce point. Essayez une adresse plus précise ou un quartier voisin.");
    } finally {
      setBusy(false);
    }
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 3) {
      setError("Indiquez un quartier, une rue ou un lieu connu (au moins 3 caractères).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${GEOCODER}&q=${encodeURIComponent(text)}`);
      const results = (await response.json()) as { display_name: string; lat: string; lon: string }[];
      const places = results.map((item) => ({ label: shortLabel(item.display_name), lat: Number(item.lat), lng: Number(item.lon) }));
      if (!places.length) {
        setError("Lieu introuvable. Essayez le nom du quartier (par exemple « Riviera Palmeraie ») ou un lieu connu.");
        setBusy(false);
        return;
      }
      if (places.length === 1) return void trace(places[0], mode);
      setSuggestions(places);
      setBusy(false);
    } catch {
      setError("La recherche d’adresse ne répond pas. Réessayez dans un instant.");
      setBusy(false);
    }
  }

  function useMyPosition() {
    if (!("geolocation" in navigator)) {
      setError("Votre navigateur ne permet pas la localisation. Saisissez votre quartier.");
      return;
    }
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => void trace({ label: "votre position", lat: position.coords.latitude, lng: position.coords.longitude }, mode),
      () => {
        setBusy(false);
        setError("Position non disponible (autorisation refusée ou signal faible). Saisissez votre quartier.");
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  }

  function changeMode(next: Mode) {
    setMode(next);
    if (origin) void trace(origin, next);
  }

  function reset() {
    setRoute(null);
    setSummary(null);
    setOrigin(null);
    setSuggestions([]);
    setError("");
  }

  const externalUrl = origin
    ? `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${practice.geo.lat},${practice.geo.lng}&travelmode=${mode === "car" ? "driving" : "walking"}`
    : practice.directionsUrl;

  return (
    <section className="section-wrap practice-map" aria-labelledby="practice-map-title">
      <div className="practice-map-head">
        <div>
          <h2 id="practice-map-title">Venir au cabinet</h2>
          <p>{practice.clinicShort}, {practice.addressLines[0]}, {practice.addressLines[1]}.</p>
        </div>
      </div>

      <div className="route-panel">
        <form className="route-form" onSubmit={search}>
          <label className="form-label" htmlFor="route-from">D’où partez-vous ?</label>
          <div className="route-search">
            <input
              id="route-from"
              className="form-input"
              type="search"
              placeholder="Quartier, rue ou lieu connu (ex. Riviera 2, Plateau…)"
              value={query}
              maxLength={120}
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
            <button className="button button-small" type="submit" disabled={busy}>
              {busy ? "Calcul…" : "Tracer l’itinéraire"}
            </button>
          </div>
          <div className="route-options">
            <button className="text-link" type="button" onClick={useMyPosition} disabled={busy}>Partir de ma position</button>
            <div className="route-modes" role="radiogroup" aria-label="Moyen de transport">
              {(["car", "foot"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={mode === value}
                  className={mode === value ? "is-selected" : ""}
                  onClick={() => changeMode(value)}
                  disabled={busy}
                >
                  {value === "car" ? "En voiture" : "À pied"}
                </button>
              ))}
            </div>
          </div>
        </form>

        {suggestions.length > 0 && (
          <div className="route-suggestions">
            <p>Plusieurs lieux correspondent, choisissez le bon :</p>
            <ul>
              {suggestions.map((place) => (
                <li key={`${place.lat},${place.lng}`}>
                  <button type="button" onClick={() => void trace(place, mode)}>{place.label}</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}

        {summary && origin && (
          <div className="route-summary" aria-live="polite">
            <p>
              <strong>{formatDuration(summary.duration)}</strong>
              <span>{formatDistance(summary.distance)} {mode === "car" ? "en voiture, hors embouteillages" : "à pied"}, depuis {origin.label}</span>
            </p>
            <div className="route-summary-actions">
              <a className="text-link" href={externalUrl} target="_blank" rel="noopener noreferrer">Guidage dans Google Maps</a>
              <button className="text-link" type="button" onClick={reset}>Effacer</button>
            </div>
          </div>
        )}
      </div>

      <PracticeMapLeaflet route={route} />
      <p className="route-privacy">Votre point de départ sert uniquement à calculer le trajet avec les services OpenStreetMap. Il n’est ni envoyé au cabinet ni conservé.</p>
    </section>
  );
}
