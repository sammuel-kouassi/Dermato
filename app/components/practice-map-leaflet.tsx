'use client';

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, ZoomControl, useMap } from "react-leaflet";
import { practice } from "@/lib/practice";

export type MapRoute = {
  origin: [number, number];
  originLabel: string;
  path: [number, number][];
};

// Repère aux couleurs du cabinet, sans image externe.
const pin = L.divIcon({
  className: "practice-pin",
  html: '<span class="practice-pin-dot"></span>',
  iconSize: [34, 44],
  iconAnchor: [17, 42],
  popupAnchor: [0, -38],
});

const clinic: [number, number] = [practice.geo.lat, practice.geo.lng];

// Recadre la carte sur tout le trajet, ou revient sur le cabinet.
function FitRoute({ route }: { route: MapRoute | null }) {
  const map = useMap();
  useEffect(() => {
    if (route && route.path.length > 1) {
      // Marge haute plus large pour garder l’étiquette du cabinet visible.
      map.flyToBounds(L.latLngBounds(route.path), { paddingTopLeft: [48, 96], paddingBottomRight: [48, 48], duration: 0.8 });
    } else {
      map.flyTo(clinic, 16, { duration: 0.6 });
    }
  }, [map, route]);
  return null;
}

export default function PracticeMapLeaflet({ route }: { route: MapRoute | null }) {
  return (
    <MapContainer
      center={clinic}
      zoom={16}
      scrollWheelZoom={false}
      zoomControl={false}
      className="practice-map-canvas"
      attributionControl
    >
      {/* Fond OpenStreetMap standard, sans filtre : quartiers, rues et repères bien lisibles. */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ZoomControl position="bottomright" zoomInTitle="Zoomer" zoomOutTitle="Dézoomer" />
      <FitRoute route={route} />

      {route && (
        <>
          <Polyline positions={route.path} pathOptions={{ color: "#ffffff", weight: 10, opacity: 0.95 }} />
          <Polyline positions={route.path} pathOptions={{ color: "#1c5f20", weight: 6, opacity: 1 }} />
          <CircleMarker center={route.origin} radius={8} pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#b1d311", fillOpacity: 1 }}>
            <Tooltip direction="top" offset={[0, -8]}>Départ : {route.originLabel}</Tooltip>
          </CircleMarker>
        </>
      )}

      <Marker position={clinic} icon={pin} title={practice.clinicShort}>
        <Tooltip direction="top" offset={[0, -40]} permanent className="practice-pin-label">{practice.name}</Tooltip>
        <Popup>
          <strong>{practice.clinicShort}</strong>
          <br />
          {practice.addressLines[0]}
          <br />
          {practice.addressLines[1]}
        </Popup>
      </Marker>
    </MapContainer>
  );
}
