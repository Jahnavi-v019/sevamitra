"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";
import { ArrowRight, BookOpen, ImagePlus, MapPin, ShieldCheck, Upload, X } from "lucide-react";
import { resolveVendorType } from "@/lib/constants/vendorClassification";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/client";
import {
  uploadVendorImage,
  uploadVerificationProof,
} from "@/lib/supabase/storageUpload";
import {
  clearPendingOnboardingFiles,
  readPendingOnboardingFiles,
} from "@/lib/utils/pendingOnboardingUploads";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";
import {
  validateVendorProfileUpdate,
  type ValidationErrorKey,
  type VendorProfileUpdateInput,
} from "@/lib/validators/vendorAuth";
import type {
  ProductRow,
  ServiceRow,
  UserRow,
  VendorAvailabilityStatus,
  VendorRow,
  VendorType,
} from "@/types/database";
import { VendorQrCard } from "@/components/vendors/VendorQrCard";
import { VendorProductsManager } from "./VendorProductsManager";
import { VendorServicesManager } from "./VendorServicesManager";

type SafeUserInfo = Pick<
  UserRow,
  "id" | "email" | "full_name" | "phone" | "role" | "preferred_language"
>;

export type SafeVendorInfo = Pick<
  VendorRow,
  | "id"
  | "user_id"
  | "category_id"
  | "vendor_type"
  | "business_name"
  | "owner_name"
  | "bio_en"
  | "bio_kn"
  | "locality"
  | "address"
  | "city"
  | "phone"
  | "whatsapp_number"
  | "working_hours"
  | "availability_status"
  | "photo_path"
  | "shop_photos"
  | "google_maps_url"
  | "latitude"
  | "longitude"
  | "verification_proof_path"
  | "verification_status"
  | "rejection_reason"
  | "qr_slug"
>;

interface VendorDashboardViewProps {
  user: SafeUserInfo;
  initialVendor: SafeVendorInfo | null;
  initialExtraCategoryIds: string[];
  initialServices: ServiceRow[];
  initialProducts: ProductRow[];
  categories: CategoryOption[];
  initialMigrationRequired?: boolean;
}

type DashboardTab = "profile" | "services" | "qrCode";
type CatalogSubTab = "services" | "products";

export function VendorDashboardView({
  user,
  initialVendor,
  initialExtraCategoryIds,
  initialServices,
  initialProducts,
  categories,
  initialMigrationRequired = false,
}: VendorDashboardViewProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const initialResolvedType: VendorType = resolveVendorType({
    explicitVendorType: initialVendor?.vendor_type,
    primaryCategorySlug: categories.find(
      (c) => c.id === initialVendor?.category_id
    )?.slug,
    productsCount: initialProducts.length,
    servicesCount: initialServices.length,
  });

  const [activeTab, setActiveTab] = useState<DashboardTab>("profile");
  const [catalogTab, setCatalogTab] = useState<CatalogSubTab>(
    initialResolvedType === "street_vendor" ? "products" : "services"
  );
  const [vendor, setVendor] = useState<SafeVendorInfo | null>(initialVendor);
  const [migrationRequired, setMigrationRequired] = useState(
    initialMigrationRequired
  );

  const [form, setForm] = useState<VendorProfileUpdateInput>({
    vendorType: initialResolvedType,
    ownerName: initialVendor?.owner_name ?? user.full_name ?? "",
    businessName: initialVendor?.business_name ?? user.full_name ?? "",
    phone: initialVendor?.phone ?? user.phone ?? "",
    whatsappNumber: initialVendor?.whatsapp_number ?? "",
    locality: initialVendor?.locality ?? "",
    address: initialVendor?.address ?? "",
    city: initialVendor?.city ?? "Bengaluru",
    categoryId: initialVendor?.category_id ?? categories[0]?.id ?? "",
    extraCategoryIds: initialExtraCategoryIds,
    workingHours: initialVendor?.working_hours ?? "",
    availabilityStatus: initialVendor?.availability_status ?? "available",
    googleMapsUrl: initialVendor?.google_maps_url ?? "",
    latitude: initialVendor?.latitude ?? null,
    longitude: initialVendor?.longitude ?? null,
    shopPhotos: initialVendor?.shop_photos ?? [],
    verificationProofPath: initialVendor?.verification_proof_path ?? null,
    bioEn: initialVendor?.bio_en ?? "",
    bioKn: initialVendor?.bio_kn ?? "",
  });

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VendorProfileUpdateInput, ValidationErrorKey>>
  >({});
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function syncPendingOnboardingUploads() {
      const pending = await readPendingOnboardingFiles(user.id);
      if (!pending || cancelled) return;
      if (pending.shopPhotos.length === 0 && !pending.proofFile) return;

      setSaveMessage(t.auth.fields.syncingPendingUploads);
      let hasAnyFailure = false;
      const uploadedShopPaths: string[] = [];

      for (const file of pending.shopPhotos) {
        const res = await uploadVendorImage({
          userId: user.id,
          folder: "shop",
          file,
        });
        if (res.ok) {
          uploadedShopPaths.push(res.path);
        } else {
          hasAnyFailure = true;
        }
      }

      let uploadedProofPath: string | null = null;
      if (pending.proofFile) {
        const proofRes = await uploadVerificationProof({
          userId: user.id,
          file: pending.proofFile,
        });
        if (proofRes.ok) {
          uploadedProofPath = proofRes.path;
        } else {
          hasAnyFailure = true;
        }
      }

      if (cancelled) return;

      if (uploadedShopPaths.length > 0 || uploadedProofPath) {
        const supabase = createClient();
        const existingPhotos = vendor?.shop_photos ?? [];
        const mergedPhotos = Array.from(
          new Set([...existingPhotos, ...uploadedShopPaths])
        ).slice(0, 6);
        const coverPath = mergedPhotos[0] ?? vendor?.photo_path ?? null;
        const nextProofPath =
          uploadedProofPath ?? vendor?.verification_proof_path ?? null;

        const updateFull = await supabase
          .from("vendors")
          .update({
            photo_path: coverPath,
            shop_photos: mergedPhotos,
            verification_proof_path: nextProofPath,
          })
          .eq("user_id", user.id);

        let updateFailed = Boolean(updateFull.error);
        if (updateFull.error?.code === "42703") {
          const updateBase = await supabase
            .from("vendors")
            .update({
              photo_path: coverPath,
              verification_proof_path: nextProofPath,
            })
            .eq("user_id", user.id);
          updateFailed = Boolean(updateBase.error);
        }

        if (!cancelled) {
          if (updateFailed) {
            setSaveError(t.errors.generic);
            setSaveMessage(null);
            return;
          }
          setVendor((prev) =>
            prev
              ? {
                  ...prev,
                  photo_path: coverPath,
                  shop_photos: mergedPhotos,
                  verification_proof_path: nextProofPath,
                }
              : prev
          );
          setForm((prev) => ({
            ...prev,
            shopPhotos: mergedPhotos,
            verificationProofPath: nextProofPath,
          }));
          if (!hasAnyFailure) {
            await clearPendingOnboardingFiles(user.id);
            setSaveMessage(t.auth.fields.pendingUploadsComplete);
          } else {
            setSaveError(t.errors.generic);
          }
          router.refresh();
        }
      } else if (hasAnyFailure && !cancelled) {
        setSaveError(t.errors.generic);
        setSaveMessage(null);
      }
    }

    syncPendingOnboardingUploads();
    return () => {
      cancelled = true;
    };
  }, [
    user.id,
    router,
    t.auth.fields.pendingUploadsComplete,
    t.auth.fields.syncingPendingUploads,
    t.errors.generic,
    vendor?.photo_path,
    vendor?.shop_photos,
    vendor?.verification_proof_path,
  ]);

  const updateField = <K extends keyof VendorProfileUpdateInput>(
    field: K,
    value: VendorProfileUpdateInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (saveMessage) setSaveMessage(null);
    if (saveError) setSaveError(null);
  };

  const toggleExtraCategory = (catId: string) => {
    const current = new Set(form.extraCategoryIds ?? []);
    if (current.has(catId)) {
      if (catId !== form.categoryId) current.delete(catId);
    } else {
      current.add(catId);
    }
    updateField("extraCategoryIds", Array.from(current));
  };

  const handleShopPhotosUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const existing = form.shopPhotos ?? [];
    const remainingSlots = Math.max(0, 6 - existing.length);
    const toUpload = files.slice(0, remainingSlots);
    if (toUpload.length === 0) return;

    setIsUploadingPhotos(true);
    setSaveError(null);
    const uploadedPaths: string[] = [];

    for (const file of toUpload) {
      const res = await uploadVendorImage({
        userId: user.id,
        folder: "shop",
        file,
      });
      if (!res.ok) {
        setSaveError(t.errors[res.errorKey]);
      } else {
        uploadedPaths.push(res.path);
      }
    }

    setIsUploadingPhotos(false);
    if (uploadedPaths.length > 0) {
      updateField("shopPhotos", [...existing, ...uploadedPaths]);
    }
  };

  const removeShopPhoto = (idx: number) => {
    const next = (form.shopPhotos ?? []).filter((_, i) => i !== idx);
    updateField("shopPhotos", next);
  };

  const makeCoverPhoto = (idx: number) => {
    const current = [...(form.shopPhotos ?? [])];
    if (idx <= 0 || idx >= current.length) return;
    const [picked] = current.splice(idx, 1);
    current.unshift(picked);
    updateField("shopPhotos", current);
  };

  const handleProofUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploadingProof(true);
    setSaveError(null);
    const res = await uploadVerificationProof({
      userId: user.id,
      file,
    });
    setIsUploadingProof(false);

    if (!res.ok) {
      setSaveError(t.errors[res.errorKey]);
      return;
    }

    updateField("verificationProofPath", res.path);
  };

  const handleCaptureGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 1000000) / 1000000;
        const lng = Math.round(pos.coords.longitude * 1000000) / 1000000;
        setForm((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lng,
          googleMapsUrl:
            prev.googleMapsUrl?.trim() ||
            `https://maps.google.com/?q=${lat},${lng}`,
        }));
      },
      () => {
        // Silently ignore denied geolocation
      }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);

    const validationErrors = validateVendorProfileUpdate(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/vendor/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload?.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        } else if (payload?.errorCode === "unauthorized") {
          router.push("/login");
          return;
        } else {
          setSaveError(t.errors.generic);
        }
        return;
      }

      if (payload?.vendor) {
        setVendor(payload.vendor);
      }
      if (payload?.migrationRequired) {
        setMigrationRequired(true);
      }
      setSaveMessage(t.vendorDashboard.profileSaved);
      router.refresh();
    } catch {
      setSaveError(t.errors.generic);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const status = vendor?.verification_status ?? "pending";
  const matchedCategory = categories.find(
    (c) => c.id === (vendor?.category_id ?? form.categoryId)
  );
  const categoryLabel = matchedCategory
    ? locale === "kn"
      ? matchedCategory.name_kn
      : matchedCategory.name_en
    : "—";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DED8CC] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
            {t.vendorDashboard.eyebrow}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1A1D1B]">
            {t.vendorDashboard.title}
          </h1>
          <p className="mt-1 text-sm text-[#4F544E]">
            {t.vendorDashboard.welcome}{" "}
            <span className="font-semibold text-[#1A1D1B]">
              {vendor?.owner_name || user.full_name}
            </span>{" "}
            <span className="text-xs">({user.email})</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="inline-flex shrink-0 items-center justify-center rounded-md border border-[#CFC8B8] bg-white px-4 py-2 text-sm font-semibold text-[#1A1D1B] transition-colors hover:bg-[#F2EFE8] disabled:opacity-60 cursor-pointer"
        >
          {isLoggingOut ? t.vendorDashboard.loggingOut : t.vendorDashboard.logout}
        </button>
      </div>

      {migrationRequired && (
        <div className="mt-6 rounded-md border border-[#8C4A27] bg-[#FBF4EF] px-4 py-3 text-xs font-medium text-[#703619]">
          {t.errors.migrationRequired}
        </div>
      )}

      {/* Verification Status Banner */}
      <section
        aria-live="polite"
        className={`mt-6 rounded-md border p-5 ${
          status === "approved"
            ? "border-[#16422F] bg-[#E8F0EC]"
            : status === "rejected"
              ? "border-[#B91C1C]/40 bg-[#FEF2F2]"
              : "border-[#8C4A27]/50 bg-[#FBF4EF]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`h-5 w-5 shrink-0 ${
                status === "approved"
                  ? "text-[#16422F]"
                  : status === "rejected"
                    ? "text-[#991B1B]"
                    : "text-[#8C4A27]"
              }`}
              aria-hidden="true"
            />
            <h2 className="text-base font-bold text-[#1A1D1B]">
              {t.vendorDashboard.statusCardTitle}
            </h2>
          </div>

          <span
            className={`rounded-sm px-3 py-1 text-xs font-bold ${
              status === "approved"
                ? "bg-[#16422F] text-white"
                : status === "rejected"
                  ? "bg-[#991B1B] text-white"
                  : "bg-[#8C4A27] text-white"
            }`}
          >
            {t.common.status[status]}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[#1A1D1B]">
          {status === "approved"
            ? t.vendorDashboard.statusApprovedMsg
            : status === "rejected"
              ? t.vendorDashboard.statusRejectedMsg
              : t.vendorDashboard.statusPendingMsg}
        </p>

        {vendor?.rejection_reason && (
          <p className="mt-2 rounded border border-[#B91C1C]/20 bg-white px-3 py-2 text-xs text-[#991B1B]">
            <span className="font-bold">
              {t.vendorDashboard.rejectionReasonLabel}
            </span>{" "}
            {vendor.rejection_reason}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3 border-t border-[#DED8CC]/70 pt-3">
          <Link
            href="/registration-guide"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#16422F]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#16422F] hover:bg-[#FAF8F4]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.vendorDashboard.openMunicipalGuide}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/learning"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#8C4A27]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#8C4A27] hover:bg-[#FAF8F4]"
          >
            <span>{t.nav.learningCentre}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Dashboard Navigation Tabs */}
      <nav
        aria-label="Vendor workspace sections"
        className="mt-8 flex flex-wrap gap-2 border-b border-[#DED8CC]"
      >
        {(["profile", "services", "qrCode"] as const).map((tabKey) => {
          const isActive = activeTab === tabKey;
          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`border-b-2 px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                isActive
                  ? "border-[#16422F] text-[#16422F]"
                  : "border-transparent text-[#4F544E] hover:text-[#1A1D1B]"
              }`}
            >
              {t.vendorDashboard.tabs[tabKey]}
            </button>
          );
        })}
      </nav>

      {/* Manage Catalog Tab */}
      {activeTab === "services" && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCatalogTab("services")}
              className={`rounded-md px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                catalogTab === "services"
                  ? "bg-[#16422F] text-white"
                  : "border border-[#DED8CC] bg-white text-[#1A1D1B] hover:border-[#16422F]"
              }`}
            >
              {t.vendorDashboard.catalog.servicesTab}
            </button>
            <button
              type="button"
              onClick={() => setCatalogTab("products")}
              className={`rounded-md px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                catalogTab === "products"
                  ? "bg-[#16422F] text-white"
                  : "border border-[#DED8CC] bg-white text-[#1A1D1B] hover:border-[#16422F]"
              }`}
            >
              {t.vendorDashboard.catalog.productsTab}
            </button>
          </div>

          {catalogTab === "services" ? (
            <VendorServicesManager
              userId={user.id}
              vendorId={vendor?.id ?? null}
              categoryLabel={categoryLabel}
              categories={categories}
              initialServices={initialServices}
              onSwitchToProfile={() => setActiveTab("profile")}
            />
          ) : (
            <VendorProductsManager
              userId={user.id}
              vendorId={vendor?.id ?? null}
              categories={categories}
              initialProducts={initialProducts}
              initialMigrationRequired={migrationRequired}
              onSwitchToProfile={() => setActiveTab("profile")}
            />
          )}
        </div>
      )}

      {/* My QR Code Tab */}
      {activeTab === "qrCode" && (
        <div className="mt-8">
          {vendor ? (
            <VendorQrCard
              qrSlug={vendor.qr_slug}
              businessName={vendor.business_name}
              categoryLabel={categoryLabel}
              verificationStatus={vendor.verification_status}
              variant="dashboard"
            />
          ) : (
            <section className="rounded-md border border-[#DED8CC] bg-white p-6">
              <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
                {t.vendorDashboard.qr.heading}
              </h2>
              <p className="mt-2 text-sm text-[#4F544E]">
                {t.vendorDashboard.services.needVendorProfile}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="mt-4 inline-flex items-center rounded-md bg-[#16422F] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3022] cursor-pointer"
              >
                {t.vendorDashboard.tabs.profile}
              </button>
            </section>
          )}
        </div>
      )}

      {/* Manage Shop Tab */}
      {activeTab === "profile" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-md border border-[#DED8CC] bg-white p-5">
              <h2 className="border-b border-[#DED8CC] pb-3 text-base font-bold text-[#16422F]">
                {t.vendorDashboard.profileOverviewTitle}
              </h2>

              {vendor ? (
                <dl className="mt-3 divide-y divide-[#DED8CC] text-sm">
                  <div className="py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.vendorDashboard.fields.businessName}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#1A1D1B]">
                      {vendor.business_name}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.vendorDashboard.fields.category}
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1A1D1B]">
                      {categoryLabel}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.vendorDashboard.fields.locality}
                    </dt>
                    <dd className="mt-0.5 text-[#1A1D1B]">
                      {vendor.locality}
                      {vendor.city ? `, ${vendor.city}` : ""}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.vendorDashboard.fields.phone}
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#1A1D1B]">
                      {vendor.phone}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.vendorDashboard.fields.availabilityStatus}
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#16422F]">
                      {t.common.status[vendor.availability_status]}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                      {t.vendorDashboard.qrSlugLabel}
                    </dt>
                    <dd className="mt-0.5 break-all font-mono text-xs text-[#4F544E]">
                      {vendor.qr_slug}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-3 text-sm text-[#4F544E]">
                  {t.vendorDashboard.noVendorProfileYet}
                </p>
              )}
            </div>

            <div className="rounded-md border border-[#DED8CC] bg-[#F2EFE8] p-4 text-xs leading-relaxed text-[#4F544E]">
              {t.vendorDashboard.futureModulesNote}
            </div>
          </aside>

          <section className="lg:col-span-8">
            <form
              onSubmit={handleSave}
              noValidate
              className="rounded-md border border-[#DED8CC] bg-white p-5 sm:p-7"
            >
              <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
                {t.vendorDashboard.editProfileTitle}
              </h2>
              <p className="mt-1 text-sm text-[#4F544E]">
                {t.vendorDashboard.editProfileSubtitle}
              </p>

              {saveError && (
                <div
                  role="alert"
                  className="mt-5 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
                >
                  {saveError}
                </div>
              )}

              {saveMessage && (
                <div
                  role="status"
                  className="mt-5 rounded-md border border-[#16422F]/30 bg-[#E8F0EC] px-4 py-3 text-sm font-semibold text-[#16422F]"
                >
                  {saveMessage}
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-vendor-type"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.auth.fields.vendorTypeLabel}
                  </label>
                  <select
                    id="edit-vendor-type"
                    value={form.vendorType ?? "street_vendor"}
                    onChange={(e) =>
                      updateField(
                        "vendorType",
                        e.target.value as VendorType
                      )
                    }
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  >
                    <option value="street_vendor">
                      {t.common.vendorTypes.street_vendor}
                    </option>
                    <option value="service_provider">
                      {t.common.vendorTypes.service_provider}
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-owner-name"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.ownerName}
                  </label>
                  <input
                    id="edit-owner-name"
                    type="text"
                    value={form.ownerName}
                    onChange={(e) => updateField("ownerName", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.ownerName && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.ownerName]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-business-name"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.businessName}
                  </label>
                  <input
                    id="edit-business-name"
                    type="text"
                    value={form.businessName}
                    onChange={(e) => updateField("businessName", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.businessName && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.businessName]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-category"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.category}
                  </label>
                  <select
                    id="edit-category"
                    value={form.categoryId}
                    onChange={(e) => updateField("categoryId", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {locale === "kn" ? cat.name_kn : cat.name_en}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.categoryId && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.categoryId]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-availability"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.availabilityStatus}
                  </label>
                  <select
                    id="edit-availability"
                    value={form.availabilityStatus}
                    onChange={(e) =>
                      updateField(
                        "availabilityStatus",
                        e.target.value as VendorAvailabilityStatus
                      )
                    }
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  >
                    <option value="available">{t.common.status.available}</option>
                    <option value="unavailable">{t.common.status.unavailable}</option>
                    <option value="home_visits">{t.common.status.home_visits}</option>
                    <option value="shop_only">{t.common.status.shop_only}</option>
                  </select>
                </div>

                {/* Multiple Service Categories Checkboxes */}
                <div className="sm:col-span-2">
                  <span className="block text-sm font-semibold text-[#1A1D1B]">
                    {t.vendorDashboard.fields.extraCategories}
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {categories.map((cat) => {
                      const isPrimary = cat.id === form.categoryId;
                      const isChecked =
                        isPrimary ||
                        (form.extraCategoryIds ?? []).includes(cat.id);
                      return (
                        <label
                          key={cat.id}
                          className="inline-flex items-center gap-2 rounded border border-[#DED8CC] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1A1D1B] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isPrimary}
                            onChange={() => toggleExtraCategory(cat.id)}
                            className="h-3.5 w-3.5 accent-[#16422F]"
                          />
                          <span>
                            {locale === "kn" ? cat.name_kn : cat.name_en}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="edit-phone"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.phone}
                  </label>
                  <input
                    id="edit-phone"
                    type="tel"
                    inputMode="numeric"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.phone]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-whatsapp"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.whatsappNumber}
                  </label>
                  <input
                    id="edit-whatsapp"
                    type="tel"
                    inputMode="numeric"
                    value={form.whatsappNumber}
                    onChange={(e) => updateField("whatsappNumber", e.target.value)}
                    placeholder={t.auth.fields.phonePlaceholder}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.whatsappNumber && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.whatsappNumber]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-locality"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.locality}
                  </label>
                  <input
                    id="edit-locality"
                    type="text"
                    value={form.locality}
                    onChange={(e) => updateField("locality", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.locality && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.locality]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-city"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.city}
                  </label>
                  <input
                    id="edit-city"
                    type="text"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-address"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.address}
                  </label>
                  <input
                    id="edit-address"
                    type="text"
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                </div>

                {/* Google Maps Link + Coordinates */}
                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="edit-maps-url"
                      className="block text-sm font-semibold text-[#1A1D1B]"
                    >
                      {t.vendorDashboard.fields.googleMapsUrl}
                    </label>
                    <button
                      type="button"
                      onClick={handleCaptureGps}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#16422F] hover:underline cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.vendorDashboard.fields.useMyCoords}</span>
                    </button>
                  </div>
                  <input
                    id="edit-maps-url"
                    type="url"
                    value={form.googleMapsUrl ?? ""}
                    onChange={(e) =>
                      updateField("googleMapsUrl", e.target.value)
                    }
                    placeholder={t.vendorDashboard.fields.googleMapsPlaceholder}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.googleMapsUrl && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.googleMapsUrl]}
                    </p>
                  )}
                  {typeof form.latitude === "number" &&
                    typeof form.longitude === "number" && (
                      <p className="mt-1 font-mono text-[11px] text-[#16422F]">
                        {t.vendorDashboard.fields.coordsSaved} {form.latitude},{" "}
                        {form.longitude}
                      </p>
                    )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-hours"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.workingHours}
                  </label>
                  <input
                    id="edit-hours"
                    type="text"
                    value={form.workingHours}
                    onChange={(e) => updateField("workingHours", e.target.value)}
                    placeholder={t.vendorDashboard.fields.workingHoursPlaceholder}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                </div>

                {/* Multiple Shop Photographs Uploader */}
                <div className="sm:col-span-2 rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1A1D1B]">
                      {t.vendorDashboard.fields.shopPhotos}
                    </span>
                    <label className="inline-flex items-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-3.5 py-1.5 text-xs font-bold text-[#16422F] hover:bg-[#d8e7df] cursor-pointer">
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isUploadingPhotos
                          ? t.common.saving
                          : t.vendorDashboard.fields.uploadShopPhotos}
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleShopPhotosUpload}
                        disabled={
                          isUploadingPhotos || (form.shopPhotos ?? []).length >= 6
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {(form.shopPhotos ?? []).length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {(form.shopPhotos ?? []).map((photoPath, idx) => {
                        const url = resolveVendorPhotoUrl(photoPath);
                        return (
                          <div
                            key={photoPath + idx}
                            className="relative overflow-hidden rounded-md border border-[#DED8CC] bg-white"
                          >
                            {url && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={url}
                                alt={`Shop ${idx + 1}`}
                                className="h-28 w-full object-cover"
                              />
                            )}
                            <div className="flex items-center justify-between gap-1 border-t border-[#DED8CC] px-2 py-1 text-[11px]">
                              {idx === 0 ? (
                                <span className="font-bold text-[#16422F]">
                                  {t.vendorDashboard.fields.coverBadge}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => makeCoverPhoto(idx)}
                                  className="font-semibold text-[#16422F] hover:underline cursor-pointer"
                                >
                                  {t.vendorDashboard.fields.coverBadge}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeShopPhoto(idx)}
                                className="inline-flex items-center gap-0.5 font-semibold text-[#991B1B] hover:underline cursor-pointer"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                                {t.vendorDashboard.fields.removePhoto}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Optional Stall Proof Photo Upload (Private Admin-Only Bucket) */}
                <div className="sm:col-span-2 rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1A1D1B]">
                      {t.vendorDashboard.fields.verificationProof}
                    </span>
                    <label className="inline-flex items-center gap-2 rounded-md border border-[#8C4A27]/50 bg-[#FBF4EF] px-3.5 py-1.5 text-xs font-bold text-[#703619] hover:bg-[#f4e5dc] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isUploadingProof
                          ? t.common.saving
                          : t.vendorDashboard.fields.uploadProofBtn}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={handleProofUpload}
                        disabled={isUploadingProof}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {form.verificationProofPath && (
                    <p className="mt-2 text-xs font-semibold text-[#16422F]">
                      {t.vendorDashboard.fields.proofUploaded}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-bio-en"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.bioEn}
                  </label>
                  <textarea
                    id="edit-bio-en"
                    rows={3}
                    value={form.bioEn}
                    onChange={(e) => updateField("bioEn", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.bioEn && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.bioEn]}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-bio-kn"
                    className="block text-sm font-semibold text-[#1A1D1B]"
                  >
                    {t.vendorDashboard.fields.bioKn}
                  </label>
                  <textarea
                    id="edit-bio-kn"
                    rows={3}
                    value={form.bioKn}
                    onChange={(e) => updateField("bioKn", e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                  />
                  {fieldErrors.bioKn && (
                    <p className="mt-1 text-xs font-medium text-[#991B1B]">
                      {t.errors[fieldErrors.bioKn]}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#DED8CC] pt-5">
                <p className="text-xs text-[#4F544E]">{t.auth.privacyNote}</p>
                <button
                  type="submit"
                  disabled={isSaving || isUploadingPhotos || isUploadingProof}
                  className="inline-flex items-center justify-center rounded-md bg-[#16422F] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
                >
                  {isSaving
                    ? t.common.saving
                    : vendor
                      ? t.vendorDashboard.saveProfile
                      : t.vendorDashboard.createProfileButton}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
