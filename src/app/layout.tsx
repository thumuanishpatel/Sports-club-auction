import type { Metadata } from "next";
import { Barlow_Condensed, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-barlow-condensed",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "THE BIG LEAGUE 2026 | NIAT X CDU Star Player Auction",
  description:
    "NIAT X CDU – House Formation & Star Player Auction Platform. Live IPL-style real-time sports player auction across Himadri, Agni, Prithvi, Vajra, Samudra & Vayu Houses.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${barlowCondensed.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen stadium-bg font-sans text-slate-100 antialiased selection:bg-amber-500/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
