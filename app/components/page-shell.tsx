import type { ReactNode } from "react";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";

export default function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}

export function PageIntro({ title, description }: { title: string; description: string }) {
  return (
    <section className="page-intro section-wrap">
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}
