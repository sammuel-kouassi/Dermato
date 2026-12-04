'use client';

import Link from "next/link";
import Brand from "@/app/components/brand";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const links = [
  { href: "/services", label: "Nos services" },
  // Le test du matériel (/consultation/...) fait partie de la téléconsultation.
  { href: "/teleconsultation", label: "Téléconsultation", also: "/consultation" },
  { href: "/cabinet", label: "Le cabinet" },
  { href: "/faq", label: "Questions" },
];

function NavLinks({ pathname, onNavigate }: { pathname: string | null; onNavigate: () => void }) {
  const isCurrent = (href: string, also?: string) =>
    !!pathname && [href, also].some((base) => base && (pathname === base || pathname.startsWith(`${base}/`)));
  return links.map((link) => {
    const current = isCurrent(link.href, link.also);
    return (
      <Link key={link.href} href={link.href} onClick={onNavigate} className={current ? "is-current" : undefined} aria-current={current ? "page" : undefined}>
        {link.label}
      </Link>
    );
  });
}

// La page affichée est soulignée dans le menu.
function CurrentNavLinks({ onNavigate }: { onNavigate: () => void }) {
  return <NavLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <Brand onClick={closeMenu} />
      <button
        className="mobile-menu-toggle"
        type="button"
        aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span /><span />
      </button>
      <nav className={`main-nav${menuOpen ? " is-open" : ""}`} aria-label="Navigation principale">
        <Suspense fallback={<NavLinks pathname={null} onNavigate={closeMenu} />}>
          <CurrentNavLinks onNavigate={closeMenu} />
        </Suspense>
        <Link className="button button-small" href="/rendez-vous" onClick={closeMenu}>
          Prendre rendez-vous
        </Link>
      </nav>
    </header>
  );
}