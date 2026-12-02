"use client";

import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { Locale } from "@/lib/i18n/types";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useTranslation();

  const options: { code: Locale; label: string }[] = [
    { code: "en", label: t.common.english },
    { code: "kn", label: t.common.kannada },
  ];

  return (
    <div
      className="inline-flex items-center rounded-md border border-[#DED8CC] bg-[#F2EFE8] p-0.5"
      role="group"
      aria-label={t.common.languageLabel}
    >
      {options.map((opt) => {
        const isActive = locale === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            aria-pressed={isActive}
            className={`rounded-[5px] px-2.5 py-1 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              isActive
                ? "bg-[#16422F] text-white"
                : "text-[#4F544E] hover:text-[#1A1D1B]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
