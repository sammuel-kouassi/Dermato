'use client';

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/app/components/line-icon";
import { practice } from "@/lib/practice";

const whatsappHref = `${practice.whatsapp.href}?text=${encodeURIComponent("Bonjour, j’ai une question pour le cabinet SOS Dermato.")}`;

// Bouton flottant : les vrais moyens de joindre le cabinet, sans messagerie factice.
export default function ContactLauncher() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={launcherRef}
        className={`chat-launcher${open ? " is-hidden" : ""}`}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Contacter le cabinet"
        aria-expanded={open}
      >
        <Icon name="message" size={22} />
      </button>
      {open && (
        <aside className="chat-panel contact-panel" aria-label="Contacter le cabinet">
          <div className="chat-header">
            <div className="chat-avatar"><Icon name="message" size={19} /></div>
            <div><strong>Contacter le cabinet</strong><span>{practice.name}, {practice.clinicShort}</span></div>
            <button ref={closeRef} type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Fermer"><Icon name="close" size={18} /></button>
          </div>
          <div className="chat-body">
            <ul className="contact-actions">
              <li>
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  <span className="contact-action-icon"><Icon name="message" size={18} /></span>
                  <span><strong>Écrire sur WhatsApp</strong><small>{practice.whatsapp.label}</small></span>
                </a>
              </li>
              <li>
                <a href={practice.phones[0].href}>
                  <span className="contact-action-icon"><Icon name="phone" size={18} /></span>
                  <span><strong>Appeler le cabinet</strong><small>{practice.phones[0].label}</small></span>
                </a>
              </li>
              <li>
                <Link href="/rendez-vous" onClick={() => setOpen(false)}>
                  <span className="contact-action-icon"><Icon name="calendar" size={18} /></span>
                  <span><strong>Prendre rendez-vous</strong><small>Au cabinet ou en téléconsultation</small></span>
                </Link>
              </li>
            </ul>
            <p className="contact-note">
              N’envoyez pas de photos ni de détails médicaux par message : montrez-les pendant la consultation.
              En cas d’urgence, appelez {practice.emergency}.
            </p>
          </div>
        </aside>
      )}
    </>
  );
}
