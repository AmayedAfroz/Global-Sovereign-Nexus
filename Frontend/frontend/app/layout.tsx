import type { Metadata } from "next";
import { Big_Shoulders_Display, Chakra_Petch, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const hero = Big_Shoulders_Display({
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
  variable: "--font-hero",
  display: "swap",
});

const display = Chakra_Petch({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GLOBAL SOVEREIGN NEXUS // v1.0",
  description: "GLOBAL SOVEREIGN NEXUS — Tactical Signal Intelligence Frontend",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${hero.variable} ${display.variable} ${mono.variable}`}
    >
      <body className="bg-void font-mono text-ink-200 antialiased">
        {children}
      </body>
    </html>
  );
}
