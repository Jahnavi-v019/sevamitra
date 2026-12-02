"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/client";
import {
  validateVendorProfileUpdate,
  type ValidationErrorKey,
  type VendorProfileUpdateInput,
} from "@/lib/validators/vendorAuth";
import type { ServiceRow, UserRow, VendorRow } from "@/types/database";
import { VendorQrCard } from "@/components/vendors/VendorQrCard";
import { VendorServicesManager } from "./VendorServicesManager";

type SafeUserInfo = Pick<
  UserRow,
  "id" | "email" | "full_name" | "phone" | "role" | "preferred_language"
>;

type SafeVendorInfo = Pick<
  VendorRow,
  | "id"
  | "user_id"
  | "category_id"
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
  | "verification_status"
  | "rejection_reason"
  | "qr_slug"
>;

interface VendorDashboardViewProps {
  user: SafeUserInfo;
  initialVendor: SafeVendorInfo | null;
  initialServices: ServiceRow[];
  categories: CategoryOption[];
}

type DashboardTab = "profile" | "services" | "qrCode";

export function VendorDashboardView({
  user,
  initialVendor,
  initialServices,
  categories,
}: VendorDashboardViewProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [activeTab, setActiveTab] = useState<DashboardTab>("profile");
  const [vendor, setVendor] = useState<SafeVendorInfo | null>(initialVendor);
  const [form, setForm] = useState<VendorProfileUpdateInput>({
    ownerName: initialVendor?.owner_name ?? user.full_name ?? "",
    businessName: initialVendor?.business_name ?? user.full_name ?? "",
    phone: initialVendor?.phone ?? user.phone ?? "",
    whatsappNumber: initialVendor?.whatsapp_number ?? "",
    locality: initialVendor?.locality ?? "",
    address: initialVendor?.address ?? "",
    city: initialVendor?.city ?? "Bengaluru",
    categoryId: initialVendor?.category_id ?? categories[0]?.id ?? "",
    workingHours: initialVendor?.working_hours ?? "",
    availabilityStatus: initialVendor?.availability_status ?? "available",
    bioEn: initialVendor?.bio_en ?? "",
    bioKn: initialVendor?.bio_kn ?? "",
  });

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VendorProfileUpdateInput, ValidationErrorKey>>
  >({});
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
      {/* Header Row */}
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
            ({user.email})
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="inline-flex shrink-0 items-center justify-center self-start rounded-md border border-[#16422F] bg-white px-4 py-2 text-sm font-semibold text-[#16422F] transition-colors hover:bg-[#E8F0EC] disabled:opacity-60 cursor-pointer sm:self-auto"
        >
          {isLoggingOut
            ? t.vendorDashboard.loggingOut
            : t.vendorDashboard.logout}
        </button>
      </div>

      {/* Verification Status Banner */}
      <section
        aria-labelledby="verification-status-heading"
        className={`mt-6 rounded-md border p-5 ${
          status === "approved"
            ? "border-[#16422F]/35 bg-[#E8F0EC]"
            : status === "rejected"
              ? "border-[#B91C1C]/35 bg-[#FEF2F2]"
              : "border-[#8C4A27]/35 bg-[#F6ECE6]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="verification-status-heading"
            className="text-sm font-bold uppercase tracking-wide text-[#1A1D1B]"
          >
            {t.vendorDashboard.statusCardTitle}
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-xs font-bold ${
              status === "approved"
                ? "bg-[#16422F] text-white"
                : status === "rejected"
                  ? "bg-[#991B1B] text-white"
                  : "bg-[#8C4A27] text-white"
            }`}
          >
            {status === "approved" && (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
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

        {status === "rejected" && vendor?.rejection_reason && (
          <p className="mt-2 rounded-sm border border-[#B91C1C]/20 bg-white px-3 py-2 text-xs font-medium text-[#991B1B]">
            <span className="font-bold">
              {t.vendorDashboard.rejectionReasonLabel}
            </span>{" "}
            {vendor.rejection_reason}
          </p>
        )}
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

      {activeTab === "services" && (
        <div className="mt-8">
          <VendorServicesManager
            vendorId={vendor?.id ?? null}
            categoryLabel={categoryLabel}
            initialServices={initialServices}
            onSwitchToProfile={() => setActiveTab("profile")}
          />
        </div>
      )}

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

      {activeTab === "profile" && (
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Summary Column */}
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

        {/* Right Edit Profile Form */}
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
                      e.target.value as "available" | "busy" | "offline"
                    )
                  }
                  className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
                >
                  <option value="available">{t.common.status.available}</option>
                  <option value="busy">{t.common.status.busy}</option>
                  <option value="offline">{t.common.status.offline}</option>
                </select>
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
                disabled={isSaving}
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
