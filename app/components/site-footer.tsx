import Link from "next/link";
import Brand from "@/app/components/brand";

export default function SiteFooter() {
  return (
    <footer className="site-footer site-footer-pages">
      <Brand className="brand brand-footer" />
      <nav className="footer-links" aria-label="Informations">
        <Link href="/contact">Contact</Link>
        <Link href="/confidentialite">Confidentialité</Link>
        <Link href="/mentions-legales">Mentions légales</Link>
        <Link href="/admin">Espace cabinet</Link>
      </nav>
      <span className="footer-note">La dermatologie qui se rapproche de vous.</span>
    </footer>
  );
}