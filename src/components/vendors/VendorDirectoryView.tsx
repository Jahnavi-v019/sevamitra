"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { getCanonicalCategoryBySlug } from "@/lib/constants/serviceTaxonomy";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { calculateDistanceKm } from "@/lib/search/serviceSearch";
import type {
  PublicCategory,
  PublicVendorCard,
} from "@/lib/supabase/publicVendors";
import {
  buildTelHref,
  buildWhatsAppHref,
} from "@/lib/utils/contactLinks";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";
import { CategoryIcon } from "./CategoryIcon";

interface VendorDirectoryViewProps {
  categories: PublicCategory[];
  vendors: PublicVendorCard[];
  initialCategorySlug: string;
  initialLocality: string;
  initialQuery: string;
  initialVendorType?: "all" | "street_vendor" | "service_provider";
  loadError: boolean;
}

const QUICK_PROBLEMS = [
  { labelEn: "Fruits & vegetables", labelKn: "ಹಣ್ಣು ಮತ್ತು ತರಕಾರಿ", q: "vegetables", type: "street_vendor" as const },
  { labelEn: "Tea & snacks", labelKn: "ಚಹಾ ಮತ್ತು ತಿಂಡಿ", q: "tea", type: "street_vendor" as const },
  { labelEn: "Flowers & garlands", labelKn: "ಹೂವು ಮತ್ತು ಹಾರ", q: "flower", type: "street_vendor" as const },
  { labelEn: "Handmade decor", labelKn: "ಕರಕುಶಲ ವಸ್ತುಗಳು", q: "handicraft", type: "street_vendor" as const },
  { labelEn: "Plumbing", labelKn: "ಪ್ಲಂಬಿಂಗ್", q: "plumbing", type: "service_provider" as const },
  { labelEn: "Electrical repair", labelKn: "ವಿದ್ಯುತ್ ದುರಸ್ತಿ", q: "electrical repair", type: "service_provider" as const },
  { labelEn: "Tailoring", labelKn: "ದರ್ಜಿ ಕೆಲಸ", q: "tailoring", type: "service_provider" as const },
  { labelEn: "Slipper repair", labelKn: "ಚಪ್ಪಲಿ ದುರಸ್ತಿ", q: "slipper repair", type: "service_provider" as const },
  { labelEn: "Bicycle & puncture", labelKn: "ಸೈಕಲ್ ಮತ್ತು ಪಂಕ್ಚರ್", q: "puncture repair", type: "service_provider" as const },
];

export function VendorDirectoryView({
  categories,
  vendors,
  initialCategorySlug,
  initialLocality,
  initialQuery,
  initialVendorType = "all",
  loadError,
}: VendorDirectoryViewProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [vendorTypeFilter, setVendorTypeFilter] = useState<
    "all" | "street_vendor" | "service_provider"
  >(initialVendorType);
  const [categorySlug, setCategorySlug] = useState(initialCategorySlug);
  const [locality, setLocality] = useState(initialLocality);
  const [keyword, setKeyword] = useState(initialQuery);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [resolvedLocationName, setResolvedLocationName] = useState<string | null>(
    null
  );
  const [resolvedAreaOnly, setResolvedAreaOnly] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const navigateWithFilters = (
    nextCategory: string,
    nextLocality: string,
    nextKeyword: string,
    nextType: "all" | "street_vendor" | "service_provider" = vendorTypeFilter
  ) => {
    const params = new URLSearchParams();
    if (nextType !== "all") params.set("type", nextType);
    if (nextCategory) params.set("category", nextCategory);
    if (nextLocality.trim()) params.set("locality", nextLocality.trim());
    if (nextKeyword.trim()) params.set("q", nextKeyword.trim());
    const qs = params.toString();
    router.push(qs ? `/vendors?${qs}` : "/vendors");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithFilters(categorySlug, locality, keyword, vendorTypeFilter);
  };

  const handleTypePick = (
    nextType: "all" | "street_vendor" | "service_provider"
  ) => {
    setVendorTypeFilter(nextType);
    setCategorySlug("");
    navigateWithFilters("", locality, keyword, nextType);
  };

  const handleCategoryPick = (slug: string) => {
    const next = initialCategorySlug === slug ? "" : slug;
    setCategorySlug(next);
    navigateWithFilters(next, locality, keyword, vendorTypeFilter);
  };

  const handleSubcategoryPick = (subName: string) => {
    setKeyword(subName);
    navigateWithFilters(categorySlug, locality, subName, vendorTypeFilter);
  };

  const handleQuickProblem = (q: string) => {
    setKeyword(q);
    navigateWithFilters("", locality, q, vendorTypeFilter);
  };

  const handleClear = () => {
    setVendorTypeFilter("all");
    setCategorySlug("");
    setLocality("");
    setKeyword("");
    router.push("/vendors");
  };

  const handleUseMyLocation = () => {
    setLocationError(null);

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setLocationError(t.directory.locationInsecure);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(t.directory.locationUnavailable);
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserCoords({ lat, lng });

        try {
          const res = await fetch(
            `/api/geocode/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const payload = (await res.json()) as {
              resolved?: boolean;
              area?: string | null;
              displayLabel?: string | null;
            };
            if (payload?.resolved && payload.displayLabel) {
              setResolvedLocationName(payload.displayLabel);
              setResolvedAreaOnly(payload.area ?? null);
            } else {
              setResolvedLocationName(null);
              setResolvedAreaOnly(null);
            }
          } else {
            setResolvedLocationName(null);
            setResolvedAreaOnly(null);
          }
        } catch {
          setResolvedLocationName(null);
          setResolvedAreaOnly(null);
        } finally {
          setIsLocating(false);
          setLocationError(null);
        }
      },
      (err) => {
        setIsLocating(false);
        setUserCoords(null);
        setResolvedLocationName(null);
        setResolvedAreaOnly(null);
        if (err.code === 1) {
          setLocationError(t.directory.locationDenied);
        } else if (err.code === 3) {
          setLocationError(t.directory.locationTimeout);
        } else {
          setLocationError(t.directory.locationUnavailable);
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 300000,
      }
    );
  };

  const handleClearLocation = () => {
    setUserCoords(null);
    setResolvedLocationName(null);
    setResolvedAreaOnly(null);
    setLocationError(null);
  };

  const visibleVendors = useMemo(() => {
    if (vendorTypeFilter === "all") return vendors;
    return vendors.filter((v) => v.vendor_type === vendorTypeFilter);
  }, [vendors, vendorTypeFilter]);

  const visibleCategories = useMemo(() => {
    if (vendorTypeFilter === "all") return categories;
    return categories.filter((c) => c.category_group === vendorTypeFilter);
  }, [categories, vendorTypeFilter]);

  const sortedVendorsWithDistance = useMemo(() => {
    const enriched = visibleVendors.map((v) => ({
      vendor: v,
      distanceKm: userCoords
        ? calculateDistanceKm(
          userCoords.lat,
          userCoords.lng,
          v.latitude,
          v.longitude
        )
        : null,
    }));

    if (!userCoords) return enriched;

    return enriched.sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.distanceKm !== null) return -1;
      if (b.distanceKm !== null) return 1;
      return 0;
    });
  }, [visibleVendors, userCoords]);

  const activeCategory = categories.find((c) => c.slug === initialCategorySlug);
  const activeCanonical = activeCategory
    ? getCanonicalCategoryBySlug(activeCategory.slug)
    : undefined;
  const activeSubcategories = activeCategory
    ? locale === "kn" && activeCanonical
      ? activeCanonical.subcategories_kn
      : activeCategory.subcategories.length > 0
        ? activeCategory.subcategories
        : (activeCanonical?.subcategories_en ?? [])
    : [];

  const hasActiveFilters = Boolean(
    vendorTypeFilter !== "all" || initialCategorySlug || initialLocality || initialQuery
  );

  return (
    <div className="bg-[#FAF8F4]">
      {/* Search & Discovery Header */}
      <section className="border-b border-[#DED8CC] bg-[#F2EFE8]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
            {t.directory.eyebrow}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
            {t.directory.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4F544E] sm:text-base">
            {t.directory.subtitle}
          </p>

          {/* Clear Separation Tabs: All vs Street Vendors (Primary) vs Local Service Providers (Additional) */}
          <div
            role="tablist"
            aria-label={t.directory.typeFilterLabel}
            className="mt-6 flex flex-wrap gap-2"
          >
            {(
              [
                { key: "all", label: t.directory.typeTabs.all },
                { key: "street_vendor", label: t.directory.typeTabs.street_vendor },
                { key: "service_provider", label: t.directory.typeTabs.service_provider },
              ] as const
            ).map((tab) => {
              const isSelected = vendorTypeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTypePick(tab.key)}
                  className={`rounded-md border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[#16422F] bg-[#16422F] text-white"
                      : "border-[#CFC8B8] bg-white text-[#1A1D1B] hover:border-[#16422F]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Service & Problem Search Form */}
          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-md border border-[#DED8CC] bg-white p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5">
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
                    className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C] focus:border-[#16422F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="dir-locality"
                    className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                  >
                    {t.directory.searchLocalityLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={isLocating}
                    className="inline-flex items-center gap-1 rounded border border-[#16422F]/40 bg-[#E8F0EC] px-2 py-0.5 text-[11px] font-bold text-[#16422F] hover:bg-[#d8e7df] disabled:opacity-60 cursor-pointer"
                  >
                    <Navigation className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {isLocating
                        ? t.directory.detectingLocation
                        : t.directory.useMyLocation}
                    </span>
                  </button>
                </div>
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
                    className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C] focus:border-[#16422F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] cursor-pointer"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>{t.directory.applySearch}</span>
                </button>
              </div>
            </div>

            {isLocating && (
              <div
                role="status"
                className="mt-3 rounded border border-[#DED8CC] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#16422F]"
              >
                {t.directory.detectingLocation}
              </div>
            )}

            {locationError && (
              <div
                role="alert"
                className="mt-3 rounded border border-[#E4B8B8] bg-[#FDF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
              >
                {locationError}
              </div>
            )}

            {userCoords && (
              <div
                role="status"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#B7D4C3] bg-[#E8F0EC] px-3 py-2 text-xs text-[#16422F]"
              >
                <div>
                  <span className="font-bold">
                    {resolvedLocationName
                      ? `${t.directory.locationAreaPrefix} ${resolvedLocationName}`
                      : t.directory.locationDetectedFallback}
                  </span>{" "}
                  <span className="text-[#1A1D1B]">
                    — {t.directory.locationActive}
                  </span>
                  {sortedVendorsWithDistance.some(
                    (item) => item.distanceKm === null
                  ) && (
                      <p className="mt-0.5 text-[11px] text-[#1A1D1B]">
                        {t.directory.someVendorsNoCoords}
                      </p>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {resolvedAreaOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocality(resolvedAreaOnly);
                        navigateWithFilters(
                          categorySlug,
                          resolvedAreaOnly,
                          keyword
                        );
                      }}
                      className="rounded border border-[#16422F] bg-[#16422F] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0F3022] cursor-pointer"
                    >
                      {t.directory.filterByDetectedArea}: {resolvedAreaOnly}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClearLocation}
                    className="rounded border border-[#16422F]/40 bg-white px-2.5 py-1 text-[11px] font-bold text-[#16422F] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    {t.directory.clearLocation}
                  </button>
                </div>
              </div>
            )}

            {/* Quick Problem & Service Chips */}
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#DED8CC] pt-3">
              {QUICK_PROBLEMS.map((chip) => (
                <button
                  key={chip.q}
                  type="button"
                  onClick={() => handleQuickProblem(chip.q)}
                  className="rounded-sm border border-[#DED8CC] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#16422F] transition-colors hover:border-[#16422F] hover:bg-[#E8F0EC] cursor-pointer"
                >
                  {locale === "kn" ? chip.labelKn : chip.labelEn}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* 14 Main Service Categories */}
        <section aria-label={t.directory.categoryFilterLabel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#1A1D1B] sm:text-2xl">
              {t.directory.categoryFilterLabel}
            </h2>
            {initialCategorySlug && (
              <button
                type="button"
                onClick={() => handleCategoryPick(initialCategorySlug)}
                className="text-xs font-bold text-[#8C4A27] hover:underline cursor-pointer"
              >
                {t.directory.allCategories}
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleCategories.map((cat) => {
              const isSelected = initialCategorySlug === cat.slug;
              const name = locale === "kn" ? cat.name_kn : cat.name_en;
              const desc =
                locale === "kn" ? cat.description_kn : cat.description_en;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryPick(cat.slug)}
                  aria-pressed={isSelected}
                  className={`flex items-start gap-3 rounded-md border p-4 text-left transition-colors cursor-pointer ${isSelected
                    ? "border-[#16422F] bg-[#16422F] text-white"
                    : "border-[#DED8CC] bg-white text-[#1A1D1B] hover:border-[#16422F] hover:bg-[#FAF8F4]"
                    }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${isSelected
                      ? "bg-white/15 text-white"
                      : "bg-[#E8F0EC] text-[#16422F]"
                      }`}
                  >
                    <CategoryIcon iconName={cat.icon_name} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      className={`text-sm font-bold leading-snug ${isSelected ? "text-white" : "text-[#16422F]"
                        }`}
                    >
                      {name}
                    </h3>
                    {desc && (
                      <p
                        className={`mt-1 line-clamp-2 text-xs leading-relaxed ${isSelected ? "text-[#E8F0EC]" : "text-[#4F544E]"
                          }`}
                      >
                        {desc}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Subcategories for Selected Category */}
          {activeCategory && activeSubcategories.length > 0 && (
            <div className="mt-5 rounded-md border border-[#DED8CC] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#8C4A27]">
                {t.directory.subcategoriesHeading} —{" "}
                {locale === "kn"
                  ? activeCategory.name_kn
                  : activeCategory.name_en}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {activeSubcategories.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => handleSubcategoryPick(sub)}
                    className={`rounded-sm border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${initialQuery.toLowerCase() === sub.toLowerCase()
                      ? "border-[#16422F] bg-[#16422F] text-white"
                      : "border-[#DED8CC] bg-[#FAF8F4] text-[#1A1D1B] hover:border-[#16422F]"
                      }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Results Count Bar */}
        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#DED8CC] pb-3">
            <p className="text-sm font-semibold text-[#1A1D1B]">
              <span className="font-mono text-[#16422F]">
                {sortedVendorsWithDistance.length}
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

          {loadError ? (
            <div
              role="alert"
              className="rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] p-6 text-sm font-medium text-[#991B1B]"
            >
              {t.directory.loadError}
            </div>
          ) : sortedVendorsWithDistance.length === 0 ? (
            <div className="rounded-md border border-[#DED8CC] bg-white p-8 text-center">
              <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
                {t.directory.noResultsTitle}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#4F544E]">
                {t.directory.noResultsDesc}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="mt-5 inline-flex items-center rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F3022] cursor-pointer"
                >
                  {t.directory.showAllVendors}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {sortedVendorsWithDistance.map(({ vendor, distanceKm }) => {
                const coverPhotoUrl = resolveVendorPhotoUrl(
                  vendor.shop_photos?.[0] ?? vendor.photo_path
                );
                const telHref = buildTelHref(vendor.phone);
                const waHref = buildWhatsAppHref({
                  whatsappNumber: vendor.whatsapp_number,
                  phone: vendor.phone,
                  businessName: vendor.business_name,
                  locale,
                });

                const bio =
                  locale === "kn"
                    ? vendor.bio_kn || vendor.bio_en
                    : vendor.bio_en || vendor.bio_kn;

                return (
                  <article
                    key={vendor.id}
                    className="flex flex-col justify-between overflow-hidden rounded-md border border-[#DED8CC] bg-white"
                  >
                    <div>
                      {coverPhotoUrl && (
                        <div className="h-44 w-full overflow-hidden border-b border-[#DED8CC] bg-[#F2EFE8]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={coverPhotoUrl}
                            alt={vendor.business_name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-sm px-2 py-0.5 text-[11px] font-bold ${
                                vendor.vendor_type === "street_vendor"
                                  ? "bg-[#E8F0EC] text-[#16422F]"
                                  : "bg-[#FBF4EF] text-[#8C4A27]"
                              }`}
                            >
                              {t.common.vendorTypes[vendor.vendor_type]}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-sm bg-[#16422F] px-2 py-0.5 text-[11px] font-bold text-white">
                              <ShieldCheck
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {t.common.verifiedBadge}
                            </span>
                          </div>

                          <span
                            className={`rounded-sm px-2 py-0.5 text-[11px] font-bold ${vendor.availability_status === "available" ||
                              vendor.availability_status === "home_visits"
                              ? "bg-[#E8F0EC] text-[#16422F]"
                              : vendor.availability_status === "shop_only"
                                ? "bg-[#FBF4EF] text-[#8C4A27]"
                                : "bg-[#F2EFE8] text-[#4F544E]"
                              }`}
                          >
                            {t.common.status[vendor.availability_status]}
                          </span>
                        </div>

                        <h2 className="mt-3 font-display text-xl font-bold text-[#1A1D1B]">
                          <Link
                            href={`/vendors/${vendor.qr_slug}`}
                            className="hover:text-[#16422F] hover:underline"
                          >
                            {vendor.business_name}
                          </Link>
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-[#4F544E]">
                          {vendor.owner_name}
                        </p>

                        {/* Category Badges */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {vendor.categories.map((c) => (
                            <span
                              key={c.id}
                              className="rounded-sm bg-[#FBF4EF] px-2 py-0.5 text-[11px] font-bold text-[#8C4A27]"
                            >
                              {locale === "kn" ? c.name_kn : c.name_en}
                            </span>
                          ))}
                        </div>

                        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#4F544E]">
                          {bio || t.directory.noBio}
                        </p>

                        {/* Matching Product & Service Preview Tags */}
                        {vendor.products.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1">
                            {vendor.products.slice(0, 3).map((p) => (
                              <span
                                key={p.id}
                                className="rounded border border-[#B7D4C3] bg-[#E8F0EC]/60 px-2 py-0.5 text-[11px] font-medium text-[#16422F]"
                              >
                                {locale === "kn" && p.title_kn
                                  ? p.title_kn
                                  : p.title_en}{" "}
                                <span className="font-mono font-bold">
                                  • ₹{p.price}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}
                        {vendor.services.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {vendor.services.slice(0, 3).map((s) => (
                              <span
                                key={s.id}
                                className="rounded border border-[#DED8CC] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#1A1D1B]"
                              >
                                {locale === "kn" && s.title_kn
                                  ? s.title_kn
                                  : s.title_en}
                              </span>
                            ))}
                          </div>
                        )}

                        <dl className="mt-4 space-y-1.5 border-t border-[#DED8CC] pt-3 text-xs text-[#4F544E]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-[#8C4A27]"
                                aria-hidden="true"
                              />
                              <span className="font-medium text-[#1A1D1B]">
                                {vendor.locality}
                                {vendor.city ? `, ${vendor.city}` : ""}
                              </span>
                            </span>
                            {distanceKm !== null ? (
                              <span className="font-mono text-[11px] font-bold text-[#16422F]">
                                ~{distanceKm} {t.directory.distanceKm}
                              </span>
                            ) : userCoords ? (
                              <span className="text-[11px] text-[#8C4A27]">
                                {t.directory.vendorNoCoords}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {vendor.working_hours ||
                                t.directory.workingHoursNotSet}
                            </span>
                          </div>
                        </dl>
                      </div>
                    </div>

                    <div className="border-t border-[#DED8CC] bg-[#FAF8F4] p-4 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/vendors/${vendor.qr_slug}`}
                        className="inline-flex flex-1 items-center justify-center rounded-md bg-[#16422F] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0F3022]"
                      >
                        {t.directory.viewProfile}
                      </Link>

                      {vendor.google_maps_url && (
                        <a
                          href={vendor.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${t.directory.profile.viewLocationBtn}: ${vendor.business_name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#CFC8B8] bg-white px-2.5 py-2 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F]"
                        >
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      )}

                      {telHref && (
                        <a
                          href={telHref}
                          aria-label={`${t.common.callNow} ${vendor.business_name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#16422F] bg-white px-2.5 py-2 text-xs font-bold text-[#16422F] hover:bg-[#E8F0EC]"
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
                          aria-label={`${t.common.whatsapp} ${vendor.business_name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#8C4A27] bg-white px-2.5 py-2 text-xs font-bold text-[#8C4A27] hover:bg-[#FBF4EF]"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
