"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { PublicVendorDetail } from "@/lib/supabase/publicVendors";
import {
  buildTelHref,
  buildWhatsAppHref,
  formatPhoneDisplay,
} from "@/lib/utils/contactLinks";
import { VendorQrCard } from "./VendorQrCard";

interface PublicVendorProfileViewProps {
  vendor: PublicVendorDetail;
}

export function PublicVendorProfileView({
  vendor,
}: PublicVendorProfileViewProps) {
  const { locale, t } = useTranslation();

  const categoryName = vendor.category
    ? locale === "kn"
      ? vendor.category.name_kn
      : vendor.category.name_en
    : "—";

  const primaryBio =
    locale === "kn"
      ? vendor.bio_kn || vendor.bio_en
      : vendor.bio_en || vendor.bio_kn;

  const secondaryBio =
    locale === "kn"
      ? vendor.bio_kn && vendor.bio_en && vendor.bio_kn !== vendor.bio_en
        ? vendor.bio_en
        : null
      : vendor.bio_en && vendor.bio_kn && vendor.bio_en !== vendor.bio_kn
        ? vendor.bio_kn
        : null;

  const telHref = buildTelHref(vendor.phone);
  const waHref = buildWhatsAppHref({
    whatsappNumber: vendor.whatsapp_number,
    phone: vendor.phone,
    businessName: vendor.business_name,
    locale,
  });

  return (
    <div className="bg-[#FAF8F4]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4F544E]"
        >
          <Link href="/" className="hover:text-[#16422F] hover:underline">
            {t.directory.breadcrumbHome}
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/vendors"
            className="hover:text-[#16422F] hover:underline"
          >
            {t.directory.breadcrumbVendors}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#1A1D1B]">{vendor.business_name}</span>
        </nav>

        {/* Profile Header */}
        <header className="rounded-md border border-[#DED8CC] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
              {categoryName}
            </span>

            <span
              className={`rounded-sm px-2.5 py-1 text-xs font-bold ${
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

          <h1 className="mt-2 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
            {vendor.business_name}
          </h1>

          <p className="mt-1.5 text-sm font-medium text-[#4F544E]">
            {t.directory.profile.ownerLabel}:{" "}
            <span className="font-semibold text-[#1A1D1B]">
              {vendor.owner_name}
            </span>
          </p>

          {vendor.verification_status === "approved" && (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-[#16422F] px-3 py-1 text-xs font-bold text-white">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t.common.verifiedBadge}</span>
            </div>
          )}
        </header>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main Column: Description & Services */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-md border border-[#DED8CC] bg-white p-6">
              <h2 className="border-b border-[#DED8CC] pb-3 font-display text-xl font-bold text-[#1A1D1B]">
                {t.directory.profile.aboutHeading}
              </h2>
              {primaryBio ? (
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#1A1D1B]">
                  <p>{primaryBio}</p>
                  {secondaryBio && (
                    <p className="border-t border-[#DED8CC] pt-3 text-[#4F544E]">
                      {secondaryBio}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#4F544E]">
                  {t.directory.profile.noAbout}
                </p>
              )}
            </section>

            <section className="rounded-md border border-[#DED8CC] bg-white p-6">
              <h2 className="border-b border-[#DED8CC] pb-3 font-display text-xl font-bold text-[#1A1D1B]">
                {t.directory.profile.servicesHeading}
              </h2>

              {vendor.services.length === 0 ? (
                <p className="mt-4 text-sm leading-relaxed text-[#4F544E]">
                  {t.directory.profile.noServices}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-[#DED8CC]">
                  {vendor.services.map((svc) => {
                    const title =
                      locale === "kn" && svc.title_kn
                        ? svc.title_kn
                        : svc.title_en;

                    const priceText =
                      svc.price_max !== null && svc.price_max > svc.price_min
                        ? `₹${svc.price_min} – ₹${svc.price_max}`
                        : `₹${svc.price_min}`;

                    return (
                      <li
                        key={svc.id}
                        className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                      >
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#16422F]">
                            {title}
                          </h3>
                          {svc.description && (
                            <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                              {svc.description}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <span className="font-mono text-sm font-bold text-[#1A1D1B]">
                            {priceText}
                          </span>
                          <p className="text-[11px] font-medium text-[#4F544E]">
                            {t.directory.profile.priceUnits[svc.price_unit]}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Sidebar Column: Contact, Location & Verification Note */}
          <aside className="space-y-6 lg:col-span-5">
            <section className="rounded-md border border-[#DED8CC] bg-white p-6">
              <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
                {t.directory.profile.contactHeading}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4F544E]">
                {t.directory.profile.contactSubtext}
              </p>

              <p className="mt-4 rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-3.5 py-2.5 font-mono text-sm font-bold text-[#1A1D1B]">
                {formatPhoneDisplay(vendor.phone)}
              </p>

              <div className="mt-4 space-y-2.5">
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#16422F] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022]"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>{t.common.callNow}</span>
                  </a>
                )}

                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-3 text-sm font-bold text-[#16422F] transition-colors hover:bg-[#d8e7df]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{t.common.whatsapp}</span>
                  </a>
                )}
              </div>

              <dl className="mt-6 divide-y divide-[#DED8CC] border-t border-[#DED8CC] text-sm">
                <div className="py-3">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                    <MapPin
                      className="h-3.5 w-3.5 text-[#8C4A27]"
                      aria-hidden="true"
                    />
                    {t.directory.profile.localityLabel}
                  </dt>
                  <dd className="mt-1 font-medium text-[#1A1D1B]">
                    {vendor.locality}
                    {vendor.city ? `, ${vendor.city}` : ""}
                  </dd>
                </div>

                {vendor.address && (
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.directory.profile.addressLabel}
                    </dt>
                    <dd className="mt-1 text-[#1A1D1B]">{vendor.address}</dd>
                  </div>
                )}

                <div className="py-3">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.directory.profile.hoursLabel}
                  </dt>
                  <dd className="mt-1 text-[#1A1D1B]">
                    {vendor.working_hours || t.directory.workingHoursNotSet}
                  </dd>
                </div>
              </dl>
            </section>

            {vendor.verification_status === "approved" && (
              <div className="rounded-md border border-[#DED8CC] bg-[#E8F0EC] p-5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.directory.profile.verifiedTitle}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#1A1D1B]">
                  {t.directory.profile.verifiedNotice}
                </p>
              </div>
            )}

            <VendorQrCard
              qrSlug={vendor.qr_slug}
              businessName={vendor.business_name}
              categoryLabel={categoryName}
              variant="public"
            />

            <Link
              href="/vendors"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#16422F] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t.directory.profile.backToDirectory}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
