"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Home,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { PublicVendorDetail } from "@/lib/supabase/publicVendors";
import {
  buildTelHref,
  buildWhatsAppHref,
  formatPhoneDisplay,
} from "@/lib/utils/contactLinks";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";
import { VendorQrCard } from "./VendorQrCard";

interface PublicVendorProfileViewProps {
  vendor: PublicVendorDetail;
}

export function PublicVendorProfileView({
  vendor,
}: PublicVendorProfileViewProps) {
  const { locale, t } = useTranslation();

  const primaryCategoryName = vendor.category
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

  const shopPhotoUrls = (
    vendor.shop_photos && vendor.shop_photos.length > 0
      ? vendor.shop_photos
      : vendor.photo_path
        ? [vendor.photo_path]
        : []
  )
    .map((p) => resolveVendorPhotoUrl(p))
    .filter((u): u is string => Boolean(u));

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
            <div className="flex flex-wrap gap-1.5">
              {vendor.categories.map((cat) => (
                <span
                  key={cat.id}
                  className="rounded-sm bg-[#FBF4EF] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#8C4A27]"
                >
                  {locale === "kn" ? cat.name_kn : cat.name_en}
                </span>
              ))}
            </div>

            <span
              className={`rounded-sm px-2.5 py-1 text-xs font-bold ${
                vendor.availability_status === "available" ||
                vendor.availability_status === "home_visits"
                  ? "bg-[#E8F0EC] text-[#16422F]"
                  : vendor.availability_status === "shop_only"
                    ? "bg-[#F6ECE6] text-[#8C4A27]"
                    : "bg-[#F2EFE8] text-[#4F544E]"
              }`}
            >
              {t.common.status[vendor.availability_status]}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
            {vendor.business_name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium text-[#4F544E]">
              {t.directory.profile.ownerLabel}:{" "}
              <span className="font-semibold text-[#1A1D1B]">
                {vendor.owner_name}
              </span>
            </p>

            <span
              className={`rounded-sm px-2.5 py-1 text-xs font-bold ${
                vendor.vendor_type === "street_vendor"
                  ? "bg-[#E8F0EC] text-[#16422F]"
                  : "bg-[#FBF4EF] text-[#8C4A27]"
              }`}
            >
              {t.common.vendorTypes[vendor.vendor_type]}
            </span>

            {vendor.verification_status === "approved" && (
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#16422F] px-3 py-1 text-xs font-bold text-white">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t.common.verifiedBadge}
              </span>
            )}
          </div>

          {/* Customer Quick Action Buttons */}
          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#DED8CC] pt-4">
            {telHref && (
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#16422F] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3022]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.directory.profile.callVendorBtn}</span>
              </a>
            )}
            {vendor.google_maps_url && (
              <a
                href={vendor.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-2 text-xs font-bold text-[#16422F] hover:bg-[#d8e7df]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.directory.profile.viewLocationBtn}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            <a
              href="#services-catalog"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F]"
            >
              <Wrench className="h-3.5 w-3.5 text-[#16422F]" aria-hidden="true" />
              <span>{t.directory.profile.viewServicesBtn}</span>
            </a>
            <a
              href="#products-catalog"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F]"
            >
              <Package className="h-3.5 w-3.5 text-[#8C4A27]" aria-hidden="true" />
              <span>{t.directory.profile.viewProductsBtn}</span>
            </a>
          </div>
        </header>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Main Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* Shop Photographs Gallery */}
            {shopPhotoUrls.length > 0 && (
              <section className="rounded-md border border-[#DED8CC] bg-white p-6">
                <h2 className="border-b border-[#DED8CC] pb-3 font-display text-xl font-bold text-[#1A1D1B]">
                  {t.directory.profile.shopPhotosHeading}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {shopPhotoUrls.map((url, idx) => (
                    <a
                      key={url + idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`overflow-hidden rounded-md border border-[#DED8CC] bg-[#F2EFE8] ${
                        idx === 0 && shopPhotoUrls.length % 2 === 1
                          ? "sm:col-span-2"
                          : ""
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${vendor.business_name} ${idx + 1}`}
                        className="h-56 w-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* About Description */}
            <section className="rounded-md border border-[#DED8CC] bg-white p-6">
              <h2 className="border-b border-[#DED8CC] pb-3 font-display text-xl font-bold text-[#1A1D1B]">
                {t.directory.profile.aboutHeading}
              </h2>
              {primaryBio ? (
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#1A1D1B]">
                  <p>{primaryBio}</p>
                  {secondaryBio && (
                    <p className="border-t border-[#DED8CC] pt-3 text-xs text-[#4F544E]">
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

            <div
              className={`flex flex-col gap-6 ${
                vendor.vendor_type === "street_vendor"
                  ? "flex-col-reverse"
                  : ""
              }`}
            >
              {/* Services Catalog */}
              {(vendor.vendor_type === "service_provider" ||
                vendor.services.length > 0) && (
                <section
                  id="services-catalog"
                  className="scroll-mt-24 rounded-md border border-[#DED8CC] bg-white p-6"
                >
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

                        const svcPhoto = resolveVendorPhotoUrl(svc.photo_path);

                        return (
                          <li
                            key={svc.id}
                            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                          >
                            <div className="flex min-w-0 gap-3.5">
                              {svcPhoto && (
                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded border border-[#DED8CC] bg-[#FAF8F4]">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={svcPhoto}
                                    alt={title}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-sm font-bold text-[#16422F]">
                                    {title}
                                  </h3>
                                  {svc.home_visit_available && (
                                    <span className="inline-flex items-center gap-1 rounded-sm bg-[#E8F0EC] px-2 py-0.5 text-[10px] font-bold text-[#16422F]">
                                      <Home className="h-3 w-3" aria-hidden="true" />
                                      {t.vendorDashboard.catalog.homeVisitBadge}
                                    </span>
                                  )}
                                </div>
                                {svc.description && (
                                  <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                                    {svc.description}
                                  </p>
                                )}
                              </div>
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
              )}

              {/* Products Catalog */}
              {(vendor.vendor_type === "street_vendor" ||
                vendor.products.length > 0) && (
                <section
                  id="products-catalog"
                  className="scroll-mt-24 rounded-md border border-[#DED8CC] bg-white p-6"
                >
                  <h2 className="border-b border-[#DED8CC] pb-3 font-display text-xl font-bold text-[#1A1D1B]">
                    {t.directory.profile.productsHeading}
                  </h2>

                  {vendor.products.length === 0 ? (
                    <p className="mt-4 text-sm leading-relaxed text-[#4F544E]">
                      {t.directory.profile.noProducts}
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {vendor.products.map((prod) => {
                        const title =
                          locale === "kn" && prod.title_kn
                            ? prod.title_kn
                            : prod.title_en;
                        const prodPhoto = resolveVendorPhotoUrl(prod.photo_path);

                        return (
                          <article
                            key={prod.id}
                            className="flex flex-col justify-between overflow-hidden rounded-md border border-[#DED8CC] bg-[#FAF8F4]"
                          >
                            {prodPhoto && (
                              <div className="h-36 w-full overflow-hidden border-b border-[#DED8CC] bg-white">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={prodPhoto}
                                  alt={title}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            )}
                            <div className="p-4">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-sm font-bold text-[#16422F]">
                                  {title}
                                </h3>
                                <span className="font-mono text-sm font-bold text-[#1A1D1B]">
                                  ₹{prod.price}
                                </span>
                              </div>
                              {prod.description && (
                                <p className="mt-1.5 text-xs leading-relaxed text-[#4F544E]">
                                  {prod.description}
                                </p>
                              )}
                              <span className="mt-2 inline-block rounded-sm bg-[#E8F0EC] px-2 py-0.5 text-[10px] font-bold text-[#16422F]">
                                {t.directory.profile.inStock}
                              </span>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>

          {/* Sidebar */}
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
                    <span>{t.directory.profile.callVendorBtn}</span>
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

                {vendor.google_maps_url && (
                  <a
                    href={vendor.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#8C4A27] bg-[#FBF4EF] px-4 py-3 text-sm font-bold text-[#703619] transition-colors hover:bg-[#f4e5dc]"
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    <span>{t.directory.profile.viewLocationBtn}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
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
                  {!vendor.google_maps_url &&
                    (vendor.latitude === null || vendor.longitude === null) && (
                      <p className="mt-1 text-xs text-[#4F544E]">
                        {t.directory.profile.mapPinUnavailable}
                      </p>
                    )}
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
              categoryLabel={primaryCategoryName}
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
