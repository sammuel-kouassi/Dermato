'use client';

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Éléments qui apparaissent au défilement (les frères d'un même groupe sont décalés).
const REVEAL_SELECTOR = [
  ".promise-item",
  ".section-heading > *",
  ".service-card",
  ".tele-copy > *",
  ".tele-visual",
  ".steps-heading > *",
  ".step-card",
  ".closing-card",
  ".page-card",
  ".cabinet-profile",
  ".practice-map",
  ".faq-item",
  ".faq-cta",
  ".medical-disclaimer",
  ".teleconsultation-notice",
].join(",");

// Cartes qui s'inclinent en 3D sous le pointeur.
const TILT_SELECTOR = ".service-card, .service-page-grid .page-card";
const MAX_TILT_DEG = 7;

export default function MotionLayer() {
  const pathname = usePathname();

  // Apparition au défilement. Web Animations API : aucun attribut n’est ajouté au DOM,
  // donc rien ne gêne l’hydratation de React.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window) || !("animate" in Element.prototype)) return;

    const targets = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR))
      // Ce qui est déjà à l’écran reste tel quel : pas de clignotement au chargement.
      .filter((element) => element.getBoundingClientRect().top > window.innerHeight * 0.92);

    const groupIndex = new Map<Element, number>();
    const animations = new Map<Element, Animation>();
    for (const element of targets) {
      const parent = element.parentElement;
      const index = parent ? groupIndex.get(parent) ?? 0 : 0;
      if (parent) groupIndex.set(parent, index + 1);
      const animation = element.animate(
        [
          { opacity: 0, translate: "0 28px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 850, delay: Math.min(index, 4) * 90, easing: "cubic-bezier(.16, .84, .3, 1)", fill: "both" },
      );
      animation.pause();
      animation.currentTime = 0;
      animations.set(element, animation);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const animation = animations.get(entry.target);
          observer.unobserve(entry.target);
          if (!animation) continue;
          animation.onfinish = () => animation.cancel();
          animation.play();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    targets.forEach((element) => observer.observe(element));

    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [pathname]);

  // Inclinaison 3D des cartes de services.
  useEffect(() => {
    const canTilt = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!canTilt.matches) return;

    let active: HTMLElement | null = null;
    let frame = 0;
    let pending: { card: HTMLElement; x: number; y: number } | null = null;

    const reset = (card: HTMLElement) => {
      card.classList.remove("is-tilting");
      card.style.removeProperty("--tilt-x");
      card.style.removeProperty("--tilt-y");
      card.style.removeProperty("--tilt-nx");
      card.style.removeProperty("--tilt-ny");
    };
    const paint = () => {
      frame = 0;
      if (!pending) return;
      const { card, x, y } = pending;
      card.style.setProperty("--tilt-x", `${(-y * MAX_TILT_DEG).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${(x * MAX_TILT_DEG).toFixed(2)}deg`);
      card.style.setProperty("--tilt-nx", x.toFixed(3));
      card.style.setProperty("--tilt-ny", y.toFixed(3));
      card.style.setProperty("--glare-x", `${((x + 1) * 50).toFixed(1)}%`);
      card.style.setProperty("--glare-y", `${((y + 1) * 50).toFixed(1)}%`);
    };
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>(TILT_SELECTOR) ?? null;
      if (active && active !== card) reset(active);
      active = card;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.classList.add("is-tilting");
      pending = {
        card,
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      };
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeaveWindow = () => {
      if (active) reset(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      if (frame) cancelAnimationFrame(frame);
      if (active) reset(active);
    };
  }, []);

  return null;
}
