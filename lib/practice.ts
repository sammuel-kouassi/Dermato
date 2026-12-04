// Coordonnées du cabinet, affichées sur le site. Une seule source à mettre à jour.
export const practice = {
  name: "SOS Dermato",
  doctor: "Dr Marie Flavie Yede",
  specialty: "Dermato-vénérologue",
  expertise: "Spécialiste peau, cheveux, ongles et IST",
  clinic: "CM Care, Centre médical cardio-respiratoire Les Jardins",
  clinicShort: "CM Care Les Jardins",
  addressLines: ["Rue des Jardins, Deux-Plateaux Vallon", "Cocody, Abidjan", "01 BP 551 Abidjan Plateau"],
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=CM+CARE+Les+Jardins+Rue+des+Jardins+Deux-Plateaux+Vallon+Cocody+Abidjan",
  phones: [
    // Ligne de la dermatologue (appel et WhatsApp), indiquée sur sa carte de visite.
    { label: "+225 01 40 31 34 83", href: "tel:+2250140313483" },
    { label: "+225 05 05 05 04 07", href: "tel:+2250505050407" },
    { label: "+225 27 22 41 38 38", href: "tel:+2252722413838" },
  ],
  whatsapp: { label: "+225 01 40 31 34 83", href: "https://wa.me/2250140313483" },
  // Position estimée d’après la fiche AfriDoctor (rue des Jardins, Deux-Plateaux Vallon). À confirmer sur place.
  geo: { lat: 5.3665, lng: -3.9892 },
  directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=5.3665,-3.9892",
  emergency: "le SAMU au 185",
  portrait: "/images/dr-yede-cabinet.webp",
  portraitFace: "/images/dr-yede-cabinet-visage.webp",
} as const;
