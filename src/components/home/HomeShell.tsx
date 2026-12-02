"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, MapPin, Search, ShieldCheck, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

type CategoryKey =
  | "cobbler"
  | "plumber"
  | "carpenter"
  | "electrician"
  | "tailor"
  | "bicycleRepair"
  | "other";

const CATEGORIES: {
  key: CategoryKey;
  slug: string;
  descKey:
    | "cobblerDesc"
    | "plumberDesc"
    | "carpenterDesc"
    | "electricianDesc"
    | "tailorDesc"
    | "bicycleRepairDesc"
    | "otherDesc";
}[] = [
  { key: "cobbler", slug: "cobbler", descKey: "cobblerDesc" },
  { key: "plumber", slug: "plumber", descKey: "plumberDesc" },
  { key: "carpenter", slug: "carpenter", descKey: "carpenterDesc" },
  { key: "electrician", slug: "electrician", descKey: "electricianDesc" },
  { key: "tailor", slug: "tailor", descKey: "tailorDesc" },
  { key: "bicycleRepair", slug: "bicycle-repair", descKey: "bicycleRepairDesc" },
  { key: "other", slug: "other", descKey: "otherDesc" },
];

export function HomeShell() {
  const router = useRouter();
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | "">("");
  const [locationInput, setLocationInput] = useState("");
  const [appliedCategory, setAppliedCategory] = useState<CategoryKey | "">("");
  const [appliedLocation, setAppliedLocation] = useState("");

  const selectedSlug =
    CATEGORIES.find((c) => c.key === (appliedCategory || selectedCategory))
      ?.slug ?? "";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const chosenSlug =
      CATEGORIES.find((c) => c.key === selectedCategory)?.slug ?? "";
    if (chosenSlug) params.set("category", chosenSlug);
    if (locationInput.trim()) params.set("locality", locationInput.trim());
    const qs = params.toString();
    router.push(qs ? `/vendors?${qs}` : "/vendors");
  };

  const handleSelectTrade = (key: CategoryKey) => {
    const next = appliedCategory === key ? "" : key;
    setSelectedCategory(next);
    setAppliedCategory(next);
  };

  const handleClearFilters = () => {
    setSelectedCategory("");
    setLocationInput("");
    setAppliedCategory("");
    setAppliedLocation("");
  };

  const visibleCategories = appliedCategory
    ? CATEGORIES.filter((cat) => cat.key === appliedCategory)
    : CATEGORIES;

  const hasActiveFilter = Boolean(appliedCategory || appliedLocation);

  return (
    <div className="bg-[#FAF8F4]">
      {/* Hero & Search Area */}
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

              {/* Clearly Labelled Functional Search Form */}
              <form
                onSubmit={handleSearchSubmit}
                aria-label={t.home.searchFormLabel}
                className="mt-7 rounded-md border border-[#DED8CC] bg-white p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
                  <div className="min-w-0 sm:col-span-5">
                    <label
                      htmlFor="hero-category"
                      className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                    >
                      {t.home.searchCategoryLabel}
                    </label>
                    <select
                      id="hero-category"
                      value={selectedCategory}
                      onChange={(e) =>
                        setSelectedCategory(e.target.value as CategoryKey | "")
                      }
                      className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2.5 text-sm font-medium text-[#1A1D1B]"
                    >
                      <option value="">{t.home.searchAllCategories}</option>
                      {CATEGORIES.map((cat) => (
                        <option key={cat.key} value={cat.key}>
                          {t.categories[cat.key]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0 sm:col-span-4">
                    <label
                      htmlFor="hero-location"
                      className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                    >
                      {t.home.searchLocationLabel}
                    </label>
                    <div className="relative mt-1.5">
                      <MapPin
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                        aria-hidden="true"
                      />
                      <input
                        id="hero-location"
                        type="text"
                        value={locationInput}
                        onChange={(e) => setLocationInput(e.target.value)}
                        placeholder={t.home.searchLocationPlaceholder}
                        className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C]"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] cursor-pointer"
                    >
                      <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t.home.searchButton}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Secondary Section Links */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
                <a
                  href="#vendor-registration"
                  className="inline-flex items-center gap-1.5 text-[#16422F] hover:underline"
                >
                  {t.home.ctaVendorRegister}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/registration-guide"
                  className="inline-flex items-center gap-1.5 text-[#8C4A27] hover:underline"
                >
                  {t.home.ctaGuide}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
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

      {/* Find Local Service Providers (Interactive Category Filter) */}
      <section
        id="find-vendors"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#1A1D1B] sm:text-3xl">
              {t.home.categoriesHeading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4F544E] sm:text-base">
              {t.home.categoriesSubheading}
            </p>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[#DED8CC] bg-white px-3 py-2 text-xs font-semibold text-[#1A1D1B] hover:bg-[#F2EFE8] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t.home.clearFilter}
            </button>
          )}
        </div>

        {/* Active Search Status Summary */}
        <div
          role="status"
          aria-live="polite"
          className="mt-5 rounded-md border border-[#DED8CC] bg-[#F2EFE8] px-4 py-3 text-sm text-[#1A1D1B]"
        >
          {hasActiveFilter ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="font-semibold text-[#16422F]">
                  {t.home.filterResultActive}{" "}
                  {appliedCategory
                    ? t.categories[appliedCategory]
                    : t.home.searchAllCategories}
                  {appliedLocation ? ` — ${appliedLocation}` : ""}
                </p>
              </div>
              <Link
                href={
                  selectedSlug
                    ? `/vendors?category=${encodeURIComponent(selectedSlug)}`
                    : "/vendors"
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#16422F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0F3022]"
              >
                <span>{t.home.browseInDirectory}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-[#1A1D1B]">{t.home.filterResultAll}</p>
                <p className="text-xs text-[#4F544E]">{t.home.selectTradeHint}</p>
              </div>
              <Link
                href="/vendors"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[#16422F] bg-white px-3.5 py-2 text-xs font-bold text-[#16422F] hover:bg-[#E8F0EC] sm:self-auto"
              >
                <span>{t.home.browseInDirectory}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* Structured Trade Directory Grid */}
        <div
          className={`mt-6 grid grid-cols-1 border-t border-l border-[#DED8CC] bg-white ${
            visibleCategories.length === 1
              ? "sm:grid-cols-1"
              : "sm:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {visibleCategories.map((cat) => {
            const isSelected = appliedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleSelectTrade(cat.key)}
                aria-pressed={isSelected}
                className={`min-w-0 border-r border-b border-[#DED8CC] p-5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#E8F0EC]"
                    : "bg-white hover:bg-[#FAF8F4]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#16422F]">
                    {t.categories[cat.key]}
                  </h3>
                  {isSelected && (
                    <span className="rounded-sm bg-[#16422F] px-2 py-0.5 text-[11px] font-semibold text-white">
                      {t.home.selectedBadge}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4F544E]">
                  {t.categories[cat.descKey]}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* How Seva Mitra Works */}
      <section
        id="how-it-works"
        className="border-y border-[#DED8CC] bg-white"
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
