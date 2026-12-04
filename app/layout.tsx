import type { Metadata } from "next";
import { Albert_Sans, Newsreader } from "next/font/google";
import { Suspense } from "react";
import MotionLayer from "./components/motion-layer";
import "./globals.css";

const albertSans = Albert_Sans({
  variable: "--font-text",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "SOS Dermato — Dr Marie Flavie Yede, dermato-vénérologue à Abidjan",
  description:
    "Consultations dermatologiques en ligne ou au cabinet, conseils de soin et accompagnement personnalisé.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      data-scroll-behavior="smooth"
      className={`${albertSans.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Suspense fallback={null}><MotionLayer /></Suspense>
      </body>
    </html>
  );
}
