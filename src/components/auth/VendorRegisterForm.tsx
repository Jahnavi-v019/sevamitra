"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/client";
import {
  generateQrSlug,
  normalizeIndianPhone,
  validateVendorRegistration,
  type ValidationErrorKey,
  type VendorRegisterInput,
} from "@/lib/validators/vendorAuth";

interface VendorRegisterFormProps {
  categories: CategoryOption[];
}

export function VendorRegisterForm({ categories }: VendorRegisterFormProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [form, setForm] = useState<VendorRegisterInput>({
    fullName: "",
    businessName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    locality: "",
    categoryId: "",
    serviceDescription: "",
  });

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VendorRegisterInput, ValidationErrorKey>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = <K extends keyof VendorRegisterInput>(
    field: K,
    value: VendorRegisterInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const validationErrors = validateVendorRegistration(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const normalizedPhone = normalizeIndianPhone(form.phone);
      const cleanFullName = form.fullName.trim();
      const cleanBusinessName = form.businessName.trim() || cleanFullName;
      const cleanLocality = form.locality.trim();
      const cleanDesc = form.serviceDescription.trim();
      const cleanEmail = form.email.trim().toLowerCase();

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/vendor/dashboard`,
          data: {
            full_name: cleanFullName,
            business_name: cleanBusinessName,
            phone: normalizedPhone,
            locality: cleanLocality,
            category_id: form.categoryId,
            service_description: cleanDesc,
            preferred_language: locale,
          },
        },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("already registered") || msg.includes("already exists")) {
          setServerError(t.errors.emailAlreadyRegistered);
        } else if (msg.includes("rate limit") || error.status === 429) {
          setServerError(t.errors.rateLimited);
        } else if (msg.includes("password")) {
          setServerError(t.errors.passwordTooShort);
        } else {
          setServerError(t.errors.generic);
        }
        return;
      }

      // If email confirmation is off, session is active immediately.
      // Ensure vendor profile exists cleanly (fallback if DB trigger wasn't updated yet).
      if (data.session && data.user) {
        const { data: existingVendor } = await supabase
          .from("vendors")
          .select("id")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (!existingVendor) {
          await supabase.from("vendors").insert({
            user_id: data.user.id,
            category_id: form.categoryId,
            business_name: cleanBusinessName,
            owner_name: cleanFullName,
            bio_en: locale === "en" ? cleanDesc : "",
            bio_kn: locale === "kn" ? cleanDesc : "",
            locality: cleanLocality,
            address: "",
            city: "Bengaluru",
            phone: normalizedPhone,
            whatsapp_number: null,
            working_hours: "",
            availability_status: "available",
            photo_path: null,
            verification_proof_path: null,
            qr_slug: generateQrSlug(cleanBusinessName, data.user.id),
          });
        }

        setSuccessMessage(t.auth.createdAndRedirecting);
        router.push("/vendor/dashboard");
        router.refresh();
        return;
      }

      // Email confirmation required flow
      setSuccessMessage(t.auth.confirmEmailSuccess);
    } catch {
      setServerError(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
          {t.auth.registerEyebrow}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#1A1D1B]">
          {t.auth.registerTitle}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#4F544E] sm:text-base">
          {t.auth.registerSubtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-md border border-[#DED8CC] bg-white p-5 sm:p-8"
      >
        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {serverError}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-5 rounded-md border border-[#16422F]/30 bg-[#E8F0EC] px-4 py-3 text-sm font-semibold text-[#16422F]"
          >
            {successMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Vendor Name */}
          <div className="sm:col-span-2">
            <label
              htmlFor="reg-fullname"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.fullName} <span className="text-[#8C4A27]">*</span>
            </label>
            <input
              id="reg-fullname"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              placeholder={t.auth.fields.fullNamePlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.fullName]}
              </p>
            )}
          </div>

          {/* Shop / Stall Name (optional) */}
          <div className="sm:col-span-2">
            <label
              htmlFor="reg-business-name"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.businessName}
            </label>
            <input
              id="reg-business-name"
              name="businessName"
              type="text"
              value={form.businessName}
              onChange={(e) => updateField("businessName", e.target.value)}
              placeholder={t.auth.fields.businessNamePlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
          </div>

          {/* Mobile Number */}
          <div>
            <label
              htmlFor="reg-phone"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.phone} <span className="text-[#8C4A27]">*</span>
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              required
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder={t.auth.fields.phonePlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.phone]}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="reg-email"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.email} <span className="text-[#8C4A27]">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder={t.auth.fields.emailPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.email]}
              </p>
            )}
          </div>

          {/* Service Category */}
          <div>
            <label
              htmlFor="reg-category"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.category} <span className="text-[#8C4A27]">*</span>
            </label>
            <select
              id="reg-category"
              name="categoryId"
              required
              value={form.categoryId}
              onChange={(e) => updateField("categoryId", e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            >
              <option value="">{t.auth.fields.selectCategoryPlaceholder}</option>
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

          {/* Locality */}
          <div>
            <label
              htmlFor="reg-locality"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.locality} <span className="text-[#8C4A27]">*</span>
            </label>
            <input
              id="reg-locality"
              name="locality"
              type="text"
              required
              value={form.locality}
              onChange={(e) => updateField("locality", e.target.value)}
              placeholder={t.auth.fields.localityPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.locality && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.locality]}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="reg-password"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.password} <span className="text-[#8C4A27]">*</span>
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              placeholder={t.auth.fields.passwordPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.password]}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="reg-confirm-password"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.confirmPassword}{" "}
              <span className="text-[#8C4A27]">*</span>
            </label>
            <input
              id="reg-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={(e) => updateField("confirmPassword", e.target.value)}
              placeholder={t.auth.fields.confirmPasswordPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.confirmPassword]}
              </p>
            )}
          </div>

          {/* Short Service Description */}
          <div className="sm:col-span-2">
            <label
              htmlFor="reg-description"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.serviceDescription}
            </label>
            <textarea
              id="reg-description"
              name="serviceDescription"
              rows={3}
              value={form.serviceDescription}
              onChange={(e) => updateField("serviceDescription", e.target.value)}
              placeholder={t.auth.fields.serviceDescriptionPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {fieldErrors.serviceDescription && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.serviceDescription]}
              </p>
            )}
          </div>
        </div>

        <p className="mt-5 rounded-md border border-[#DED8CC] bg-[#F2EFE8] px-3.5 py-2.5 text-xs font-medium text-[#4F544E]">
          {t.auth.privacyNote}
        </p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-md bg-[#16422F] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? t.auth.submittingRegister : t.auth.submitRegister}
          </button>

          <p className="text-sm text-[#4F544E]">
            {t.auth.alreadyRegistered}{" "}
            <Link
              href="/login"
              className="font-semibold text-[#16422F] hover:underline"
            >
              {t.auth.signInHere}
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
