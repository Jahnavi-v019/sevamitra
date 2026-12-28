"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search, ShieldCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export function HomeShell() {
  const router = useRouter();
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    router.push(clean ? `/vendors?q=${encodeURIComponent(clean)}` : "/vendors");
  };

  return (
    <div className="bg-[#FAF8F4]">
      {/* Hero & Compact Service Discovery Shortcut */}
      <section className="border-b border-[#DED8CC] bg-[#FAF8F4]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
                {t.home.eyebrow}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold leading-[1.2] tracking-tight text-[#1A1D1B] sm:text-4xl lg:text-[2.65rem]">
                {t.home.heroTitle}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4F544E]">
                {t.home.heroSubtitle}
              </p>

              {/* Compact Search Shortcut to Find Local Services (/vendors) */}
              <form
                onSubmit={handleSearchSubmit}
                aria-label={t.home.searchFormLabel}
                className="mt-7 rounded-md border border-[#DED8CC] bg-white p-3.5 sm:p-4"
              >
                <label htmlFor="hero-search-query" className="sr-only">
                  {t.home.searchFormLabel}
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-search-query"
                      name="q"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.home.searchPlaceholder}
                      className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-3 pl-10 text-sm text-[#1A1D1B] placeholder:text-[#6E736C] focus:border-[#16422F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] sm:w-auto cursor-pointer"
                  >
                    <span>{t.home.searchButton}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </form>

              {/* Secondary Section Links */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
                <Link
                  href="/vendors?type=street_vendor"
                  className="inline-flex items-center gap-1.5 text-[#16422F] hover:underline"
                >
                  {t.home.ctaStreetVendors}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/registration-guide"
                  className="inline-flex items-center gap-1.5 text-[#8C4A27] hover:underline"
                >
                  {t.home.ctaGuide}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/vendors?type=service_provider"
                  className="inline-flex items-center gap-1.5 text-[#4F544E] hover:text-[#16422F] hover:underline"
                >
                  {t.home.ctaServiceProviders}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#vendor-registration"
                  className="inline-flex items-center gap-1.5 text-[#16422F] hover:underline"
                >
                  {t.home.ctaVendorRegister}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <aside
                aria-label={t.home.heroPanelEyebrow}
                className="overflow-hidden rounded-md border border-[#DED8CC] bg-white"
              >
                <div className="flex h-1.5 w-full">
                  <span className="w-3/4 bg-[#16422F]" />
                  <span className="w-1/4 bg-[#8C4A27]" />
                </div>

                <div className="border-b border-[#DED8CC] bg-[#F2EFE8] px-5 py-4 sm:px-6">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C4A27]">
                    {t.home.heroPanelEyebrow}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#1A1D1B]">
                    {t.home.heroPanelTitle}
                  </h2>
                </div>

                <ol className="divide-y divide-[#DED8CC] px-5 sm:px-6">
                  {t.home.heroPanelItems.map((item, idx) => (
                    <li key={item.title} className="flex gap-3.5 py-4">
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-[#8C4A27]">
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#16422F]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                          {item.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="border-t border-[#DED8CC] bg-[#E8F0EC] px-5 py-3.5 sm:px-6">
                  <p className="border-l-2 border-[#16422F] pl-3 text-xs font-medium leading-relaxed text-[#16422F]">
                    {t.home.heroImageCaption}
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>

      {/* How Seva Mitra Works */}
      <section
        id="how-it-works"
        className="border-b border-[#DED8CC] bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B] sm:text-3xl">
            {t.home.audienceHeading}
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="min-w-0">
              <h3 className="border-b-2 border-[#16422F] pb-2.5 text-lg font-bold text-[#16422F]">
                {t.home.residentTitle}
              </h3>
              <ol className="mt-4 divide-y divide-[#DED8CC]">
                {t.home.residentPoints.map((point, index) => (
                  <li key={point} className="flex gap-4 py-3.5">
                    <span className="shrink-0 font-mono text-sm font-bold text-[#8C4A27]">
                      0{index + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-[#1A1D1B]">
                      {point}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="min-w-0">
              <h3 className="border-b-2 border-[#8C4A27] pb-2.5 text-lg font-bold text-[#8C4A27]">
                {t.home.vendorTitle}
              </h3>
              <ol className="mt-4 divide-y divide-[#DED8CC]">
                {t.home.vendorPoints.map((point, index) => (
                  <li key={point} className="flex gap-4 py-3.5">
                    <span className="shrink-0 font-mono text-sm font-bold text-[#16422F]">
                      0{index + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-[#1A1D1B]">
                      {point}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Registering as a Vendor */}
      <section
        id="vendor-registration"
        className="border-b border-[#DED8CC] bg-[#F2EFE8]"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
                {t.home.vendorSectionEyebrow}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#1A1D1B] sm:text-3xl">
                {t.home.vendorSectionHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4F544E] sm:text-base">
                {t.home.vendorSectionBody}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F3022]"
                >
                  {t.nav.vendorRegister}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center rounded-md border border-[#16422F] bg-white px-5 py-2.5 text-sm font-semibold text-[#16422F] transition-colors hover:bg-[#E8F0EC]"
                >
                  {t.nav.vendorLogin}
                </Link>
              </div>
            </div>

            <div className="min-w-0 rounded-md border border-[#DED8CC] bg-white p-5 sm:p-6 lg:col-span-6">
              <h3 className="text-base font-bold text-[#16422F]">
                {t.home.vendorChecklistHeading}
              </h3>
              <ul className="mt-3 divide-y divide-[#DED8CC]">
                {t.home.vendorChecklistItems.map((item) => (
                  <li
                    key={item}
                    className="py-3 text-sm leading-relaxed text-[#1A1D1B]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Registration Guide & Learning Centre */}
      <section
        id="registration-guide"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-1 w-10 bg-[#16422F]" />
              <span className="h-1 w-4 bg-[#8C4A27]" />
            </div>

            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
              {t.home.resourcesEyebrow}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#1A1D1B] sm:text-3xl">
              {t.home.resourcesHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4F544E] sm:text-base">
              {t.home.resourcesBody}
            </p>

            <div className="mt-6 rounded-md border border-[#DED8CC] bg-[#E8F0EC] p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[#16422F]"
                  aria-hidden="true"
                />
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.home.verificationHeading}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#1A1D1B]">
                {t.home.verificationBody}
              </p>
            </div>
          </div>

          <div id="learning-centre" className="min-w-0 lg:col-span-7">
            <div className="divide-y divide-[#DED8CC] rounded-md border border-[#DED8CC] bg-white">
              <Link
                href="/registration-guide"
                className="flex items-start justify-between gap-4 p-5 transition-colors hover:bg-[#FAF8F4]"
              >
                <div className="flex min-w-0 gap-4">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[#F2EFE8] font-mono text-xs font-bold text-[#8C4A27]">
                    01
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#16422F]">
                      {t.home.resourceGuideTitle}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#4F544E]">
                      {t.home.resourceGuideDesc}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#16422F]"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/registration-guide#official-links"
                className="flex items-start justify-between gap-4 p-5 transition-colors hover:bg-[#FAF8F4]"
              >
                <div className="flex min-w-0 gap-4">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[#F2EFE8] font-mono text-xs font-bold text-[#8C4A27]">
                    02
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#16422F]">
                      {t.home.resourceLinksTitle}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#4F544E]">
                      {t.home.resourceLinksDesc}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#16422F]"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/registration-guide#document-checklist"
                className="flex items-start justify-between gap-4 p-5 transition-colors hover:bg-[#FAF8F4]"
              >
                <div className="flex min-w-0 gap-4">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[#F2EFE8] font-mono text-xs font-bold text-[#8C4A27]">
                    03
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#16422F]">
                      {t.home.resourceChecklistTitle}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#4F544E]">
                      {t.home.resourceChecklistDesc}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#16422F]"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/learning"
                className="flex items-start justify-between gap-4 p-5 transition-colors hover:bg-[#FAF8F4]"
              >
                <div className="flex min-w-0 gap-4">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[#F2EFE8] font-mono text-xs font-bold text-[#8C4A27]">
                    04
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#16422F]">
                      {t.home.resourceLearningTitle}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#4F544E]">
                      {t.home.resourceLearningDesc}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#16422F]"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
