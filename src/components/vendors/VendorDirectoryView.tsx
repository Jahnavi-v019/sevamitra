"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type {
  PublicCategory,
  PublicVendorCard,
} from "@/lib/supabase/publicVendors";
import {
  buildTelHref,
  buildWhatsAppHref,
} from "@/lib/utils/contactLinks";

interface VendorDirectoryViewProps {
  categories: PublicCategory[];
  vendors: PublicVendorCard[];
  initialCategorySlug: string;
  initialLocality: string;
  initialQuery: string;
  loadError: boolean;
}

export function VendorDirectoryView({
  categories,
  vendors,
  initialCategorySlug,
  initialLocality,
  initialQuery,
  loadError,
}: VendorDirectoryViewProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [categorySlug, setCategorySlug] = useState(initialCategorySlug);
  const [locality, setLocality] = useState(initialLocality);
  const [keyword, setKeyword] = useState(initialQuery);

  const navigateWithFilters = (
    nextCategory: string,
    nextLocality: string,
    nextKeyword: string
  ) => {
    const params = new URLSearchParams();
    if (nextCategory) params.set("category", nextCategory);
    if (nextLocality.trim()) params.set("locality", nextLocality.trim());
    if (nextKeyword.trim()) params.set("q", nextKeyword.trim());
    const qs = params.toString();
    router.push(qs ? `/vendors?${qs}` : "/vendors");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithFilters(categorySlug, locality, keyword);
  };

  const handleCategoryClick = (slug: string) => {
    const next = categorySlug === slug ? "" : slug;
    setCategorySlug(next);
    navigateWithFilters(next, locality, keyword);
  };

  const handleClear = () => {
    setCategorySlug("");
    setLocality("");
    setKeyword("");
    router.push("/vendors");
  };

  const hasActiveFilters = Boolean(
    initialCategorySlug || initialLocality || initialQuery
  );

  return (
    <div className="bg-[#FAF8F4]">
      {/* Directory Header & Search Controls */}
      <section className="border-b border-[#DED8CC] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
              {t.directory.eyebrow}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
              {t.directory.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4F544E] sm:text-base">
              {t.directory.subtitle}
            </p>
          </div>

          {/* Search Inputs */}
          <form
            onSubmit={handleSubmit}
            className="mt-7 rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
              <div className="min-w-0 sm:col-span-5">
                <label
                  htmlFor="dir-keyword"
                  className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                >
                  {t.directory.searchKeywordLabel}
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                    aria-hidden="true"
                  />
                  <input
                    id="dir-keyword"
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={t.directory.searchKeywordPlaceholder}
                    className="block w-full rounded-md border border-[#CFC8B8] bg-white py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C]"
                  />
                </div>
              </div>

              <div className="min-w-0 sm:col-span-4">
                <label
                  htmlFor="dir-locality"
                  className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                >
                  {t.directory.searchLocalityLabel}
                </label>
                <div className="relative mt-1.5">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                    aria-hidden="true"
                  />
                  <input
                    id="dir-locality"
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder={t.directory.searchLocalityPlaceholder}
                    className="block w-full rounded-md border border-[#CFC8B8] bg-white py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C]"
                  />
                </div>
              </div>

              <div className="flex gap-2 sm:col-span-3">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] cursor-pointer"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.directory.applySearch}</span>
                </button>
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="mt-5 border-t border-[#DED8CC] pt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#4F544E]">
                {t.directory.categoryFilterLabel}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleCategoryClick("")}
                  aria-pressed={categorySlug === ""}
                  className={`rounded-md border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    categorySlug === ""
                      ? "border-[#16422F] bg-[#16422F] text-white"
                      : "border-[#DED8CC] bg-white text-[#1A1D1B] hover:bg-[#F2EFE8]"
                  }`}
                >
                  {t.directory.allCategories}
                </button>

                {categories.map((cat) => {
                  const isActive = categorySlug === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryClick(cat.slug)}
                      aria-pressed={isActive}
                      className={`rounded-md border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? "border-[#16422F] bg-[#16422F] text-white"
                          : "border-[#DED8CC] bg-white text-[#1A1D1B] hover:bg-[#F2EFE8]"
                      }`}
                    >
                      {locale === "kn" ? cat.name_kn : cat.name_en}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Results Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {loadError && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {t.directory.loadError}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#1A1D1B]">
            <span className="font-mono text-base font-bold text-[#16422F]">
              {vendors.length}
            </span>{" "}
            {t.directory.resultsCount}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1D1B] hover:bg-[#F2EFE8] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t.directory.clearFilters}
            </button>
          )}
        </div>

        {vendors.length === 0 ? (
          <div className="rounded-md border border-[#DED8CC] bg-white px-6 py-14 text-center">
            <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
              {t.directory.noResultsTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#4F544E]">
              {t.directory.noResultsDesc}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClear}
                className="mt-5 inline-flex items-center rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3022] cursor-pointer"
              >
                {t.directory.showAllVendors}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {vendors.map((vendor) => {
              const categoryName = vendor.category
                ? locale === "kn"
                  ? vendor.category.name_kn
                  : vendor.category.name_en
                : "—";

              const bio =
                locale === "kn"
                  ? vendor.bio_kn || vendor.bio_en || t.directory.noBio
                  : vendor.bio_en || vendor.bio_kn || t.directory.noBio;

              const telHref = buildTelHref(vendor.phone);
              const waHref = buildWhatsAppHref({
                whatsappNumber: vendor.whatsapp_number,
                phone: vendor.phone,
                businessName: vendor.business_name,
                locale,
              });

              return (
                <article
                  key={vendor.id}
                  className="flex min-w-0 flex-col justify-between rounded-md border border-[#DED8CC] bg-white p-5 transition-colors hover:border-[#16422F]/50"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
                        {categoryName}
                      </span>

                      <span
                        className={`rounded-sm px-2 py-0.5 text-[11px] font-bold ${
                          vendor.availability_status === "available"
                            ? "bg-[#E8F0EC] text-[#16422F]"
                            : vendor.availability_status === "busy"
                              ? "bg-[#F6ECE6] text-[#8C4A27]"
                              : "bg-[#F2EFE8] text-[#4F544E]"
                        }`}
                      >
                        {t.common.status[vendor.availability_status]}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-xl font-bold text-[#1A1D1B]">
                      <Link
                        href={`/vendors/${vendor.id}`}
                        className="hover:text-[#16422F] hover:underline"
                      >
                        {vendor.business_name}
                      </Link>
                    </h2>

                    <p className="text-xs font-medium text-[#4F544E]">
                      {vendor.owner_name}
                    </p>

                    {vendor.verification_status === "approved" && (
                      <div className="mt-2.5">
                        <span
                          title={t.common.verifiedNote}
                          className="inline-flex items-center gap-1 rounded-sm bg-[#16422F] px-2.5 py-0.5 text-[11px] font-bold text-white"
                        >
                          <ShieldCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {t.common.verifiedBadge}
                        </span>
                      </div>
                    )}

                    <div className="mt-3 space-y-1 text-xs text-[#4F544E]">
                      <p className="flex items-center gap-1.5 text-[#1A1D1B]">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-[#8C4A27]"
                          aria-hidden="true"
                        />
                        <span>
                          {vendor.locality}
                          {vendor.city ? `, ${vendor.city}` : ""}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock
                          className="h-3.5 w-3.5 shrink-0 text-[#4F544E]"
                          aria-hidden="true"
                        />
                        <span>
                          {vendor.working_hours || t.directory.workingHoursNotSet}
                        </span>
                      </p>
                    </div>

                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#4F544E]">
                      {bio}
                    </p>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-[#DED8CC] pt-4">
                    <div className="grid grid-cols-2 gap-2">
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#16422F] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0F3022]"
                        >
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.common.callNow}</span>
                        </a>
                      )}
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#16422F] bg-[#E8F0EC] px-3 py-2 text-xs font-bold text-[#16422F] transition-colors hover:bg-[#d8e7df]"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>{t.common.whatsapp}</span>
                        </a>
                      )}
                    </div>

                    <Link
                      href={`/vendors/${vendor.id}`}
                      className="block w-full rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-3 py-2 text-center text-xs font-semibold text-[#1A1D1B] transition-colors hover:bg-[#F2EFE8]"
                    >
                      {t.directory.viewProfile}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
