import Link from "next/link";

// Logo du cabinet (croix en relief) et nom, tels que sur la carte de visite.
export default function Brand({ className = "brand", onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link className={className} href="/" aria-label="SOS Dermato, accueil" onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG vectoriel léger, inutile de le passer par l’optimiseur */}
      <img className="brand-logo" src="/images/sos-dermato-logo.svg" alt="" width={38} height={38} />
      <span className="brand-name">SOS <span>DERMATO</span></span>
    </Link>
  );
}
