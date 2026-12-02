import type { Metadata } from "next";
import {
  Noto_Sans_Kannada,
  Plus_Jakarta_Sans,
  Source_Serif_4,
} from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { SevaMitraAssistant } from "@/components/chatbot/SevaMitraAssistant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { DEFAULT_LOCALE } from "@/lib/i18n/types";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const notoSansKannada = Noto_Sans_Kannada({
  variable: "--font-noto-kannada",
  subsets: ["kannada", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Seva Mitra | Street Vendor Digital Registry & Support Portal",
  description:
    "Public directory and support portal connecting local street vendors and repair providers with nearby residents, with bilingual English and Kannada registration guidance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const defaultDict = getDictionary(DEFAULT_LOCALE);

  return (
    <html
      lang={DEFAULT_LOCALE}
      className={`${plusJakarta.variable} ${sourceSerif.variable} ${notoSansKannada.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#FAF8F4] text-[#1A1D1B]">
        <LanguageProvider initialLocale={DEFAULT_LOCALE}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#16422F] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            {defaultDict.common.skipToContent}
          </a>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <SevaMitraAssistant />
        </LanguageProvider>
      </body>
    </html>
  );
}
