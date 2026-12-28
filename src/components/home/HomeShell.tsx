"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, MapPin, Navigation, Search, ShieldAlert } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";

interface HomeShellProps {
  categories?: CategoryOption[];
}

export function HomeShell({ categories = [] }: HomeShellProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [locality, setLocality] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const sortedCategories = [...categories].sort((a, b) => {
    const aIsStreet = a.category_group === "street_vendor" ? 0 : 1;
    const bIsStreet = b.category_group === "street_vendor" ? 0 : 1;
    return aIsStreet - bIsStreet || a.sort_order - b.sort_order;
  });

  const handleUseCurrentLocation = () => {
    setLocationError(null);
    setLocationStatus(null);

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
        try {
          const res = await fetch(
            `/api/geocode/reverse?lat=${encodeURIComponent(String(pos.coords.latitude))}&lng=${encodeURIComponent(String(pos.coords.longitude))}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const payload = (await res.json()) as {
              resolved?: boolean;
              area?: string | null;
              displayLabel?: string | null;
            };
            if (payload?.resolved && payload.area) {
              setLocality(payload.area);
              setLocationStatus(
                `${t.directory.locationAreaPrefix} ${payload.displayLabel ?? payload.area}`
              );
            } else {
              setLocationStatus(t.directory.locationDetectedFallback);
            }
          } else {
            setLocationStatus(t.directory.locationDetectedFallback);
          }
        } catch {
          setLocationStatus(t.directory.locationDetectedFallback);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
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

  const handleVendorSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("type", "street_vendor");
    if (query.trim()) params.set("q", query.trim());
    if (categorySlug) params.set("category", categorySlug);
    if (locality.trim()) params.set("locality", locality.trim());
    router.push(`/vendors?${params.toString()}`);
  };

  return (
    <div className="bg-[#FAF8F4]">
      {/* Section 2: Main Introduction */}
      <section className="border-b border-[#DED8CC] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
              {t.home.eyebrow}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-[#1A1D1B] sm:text-4xl">
              {t.home.heroTitle}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#4F544E]">
              {t.home.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/vendors?type=street_vendor"
                className="inline-flex items-center gap-2 rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022]"
              >
                <span>{t.home.ctaFindStreetVendors}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center rounded-md border border-[#16422F] bg-white px-5 py-2.5 text-sm font-semibold text-[#16422F] transition-colors hover:bg-[#E8F0EC]"
              >
                {t.home.ctaRegisterVendor}
              </Link>
              <Link
                href="/registration-guide"
                className="inline-flex items-center rounded-md border border-[#8C4A27]/50 bg-[#FBF4EF] px-5 py-2.5 text-sm font-semibold text-[#703619] transition-colors hover:bg-[#f4e5dc]"
              >
                {t.home.ctaGuide}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Main Services (Three Differentiated Core Capabilities) */}
      <section className="border-b border-[#DED8CC] bg-[#FAF8F4]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {t.home.mainServicesHeading}
          </h2>

          <div className="mt-6 grid grid-cols-1 border-t border-l border-[#DED8CC] bg-white md:grid-cols-3">
            {t.home.mainServices.map((svc, idx) => (
              <div
                key={svc.title}
                className="border-r border-b border-[#DED8CC] p-6"
              >
                <span className="font-mono text-xs font-bold text-[#8C4A27]">
                  0{idx + 1}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#16422F]">
                  {svc.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
                  {svc.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Find Street Vendors (Prominent Functional Search) */}
      <section
        id="find-street-vendors"
        className="border-b border-[#DED8CC] bg-[#F2EFE8]"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
              {t.home.vendorSearchEyebrow}
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#1A1D1B] sm:text-3xl">
              {t.home.vendorSearchHeading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
              {t.home.vendorSearchSubtitle}
            </p>
          </div>

          <form
            onSubmit={handleVendorSearch}
            aria-label={t.home.vendorSearchHeading}
            className="mt-6 rounded-md border border-[#DED8CC] bg-white p-5 sm:p-6"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-4">
                <label
                  htmlFor="home-vendor-query"
                  className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                >
                  {t.home.searchKeywordLabel}
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                    aria-hidden="true"
                  />
                  <input
                    id="home-vendor-query"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.home.searchPlaceholder}
                    className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C] focus:border-[#16422F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="home-vendor-category"
                  className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                >
                  {t.home.searchCategoryLabel}
                </label>
                <select
                  id="home-vendor-category"
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
                >
                  <option value="">{t.home.searchAllCategories}</option>
                  {sortedCategories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {locale === "kn" ? cat.name_kn : cat.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="home-vendor-locality"
                    className="block text-xs font-bold uppercase tracking-wide text-[#1A1D1B]"
                  >
                    {t.home.searchLocationLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating}
                    className="inline-flex items-center gap-1 rounded border border-[#16422F]/40 bg-[#E8F0EC] px-2 py-0.5 text-[11px] font-bold text-[#16422F] hover:bg-[#d8e7df] disabled:opacity-60 cursor-pointer"
                  >
                    <Navigation className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {isLocating
                        ? t.directory.detectingLocation
                        : t.home.useCurrentLocation}
                    </span>
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                    aria-hidden="true"
                  />
                  <input
                    id="home-vendor-locality"
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder={t.home.searchLocationPlaceholder}
                    className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-3 pl-9 text-sm text-[#1A1D1B] placeholder:text-[#6E736C] focus:border-[#16422F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] cursor-pointer"
                >
                  <span>{t.home.browseStreetVendorsBtn}</span>
                </button>
              </div>
            </div>

            {locationStatus && (
              <p
                role="status"
                className="mt-3 text-xs font-semibold text-[#16422F]"
              >
                {locationStatus}
              </p>
            )}
            {locationError && (
              <p
                role="alert"
                className="mt-3 text-xs font-medium text-[#991B1B]"
              >
                {locationError}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Section 5: Registration and Government Support */}
      <section className="border-b border-[#DED8CC] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
                {t.home.regSupportEyebrow}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#1A1D1B]">
                {t.home.regSupportHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4F544E]">
                {t.home.regSupportBody}
              </p>

              <div className="mt-5 flex items-start gap-2.5 rounded-md border border-[#8C4A27]/40 bg-[#FBF4EF] p-3.5 text-xs leading-relaxed text-[#703619]">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#8C4A27]"
                  aria-hidden="true"
                />
                <span>{t.home.regSupportDisclaimer}</span>
              </div>

              <div className="mt-6">
                <Link
                  href="/registration-guide"
                  className="inline-flex items-center gap-2 rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022]"
                >
                  <span>{t.home.regSupportButton}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-5 sm:p-6 lg:col-span-6">
              <ul className="divide-y divide-[#DED8CC]">
                {t.home.regSupportPoints.map((pt) => (
                  <li key={pt.title} className="py-3.5 first:pt-0 last:pb-0">
                    <h3 className="text-sm font-bold text-[#16422F]">
                      {pt.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                      {pt.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Local Service Providers (Additional Module, Visually Restrained) */}
      <section className="bg-[#FAF8F4]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 rounded-md border border-[#DED8CC] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4F544E]">
                {t.home.localServicesEyebrow}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#1A1D1B]">
                {t.home.localServicesHeading}
              </h2>
              <p className="mt-1.5 text-sm text-[#4F544E]">
                {t.home.localServicesBody}
              </p>
            </div>
            <Link
              href="/vendors?type=service_provider"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-[#16422F] bg-white px-4 py-2.5 text-sm font-semibold text-[#16422F] transition-colors hover:bg-[#E8F0EC]"
            >
              <span>{t.home.localServicesButton}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
