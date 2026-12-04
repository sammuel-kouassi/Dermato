import type { Metadata } from "next";
import Link from "next/link";
import Brand from "@/app/components/brand";
import AdminConsole from "@/app/components/admin-console";

export const metadata: Metadata = {
  title: "Administration — SOS Dermato",
  description: "Espace sécurisé de gestion des demandes de rendez-vous SOS Dermato.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="admin-layout">
      <header className="admin-topbar">
        <Brand />
        <Link className="admin-back-link" href="/">Retour au site</Link>
      </header>
      <main className="admin-main">
        <AdminConsole />
      </main>
    </div>
  );
}