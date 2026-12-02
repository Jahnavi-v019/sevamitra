"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto flex max-w-3xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <p className="font-mono text-sm font-bold text-[#8C4A27]">
        {t.notFound.code}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
        {t.notFound.heading}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[#4F544E]">
        {t.notFound.description}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F3022]"
      >
        {t.notFound.backHome}
      </Link>
    </section>
  );
}
