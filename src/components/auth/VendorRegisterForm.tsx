"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { FileText, ImagePlus, RefreshCw, Upload, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/client";
import {
  inferMimeType,
  uploadVendorImage,
  uploadVerificationProof,
} from "@/lib/supabase/storageUpload";
import { savePendingOnboardingFiles } from "@/lib/utils/pendingOnboardingUploads";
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

type SelectedPhotoItem = {
  id: string;
  file: File;
  previewUrl: string;
};

type SelectedProofItem = {
  file: File;
  previewUrl: string | null;
};

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const ALLOWED_PROOF_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_PROOF_BYTES = 3 * 1024 * 1024;

export function VendorRegisterForm({ categories }: VendorRegisterFormProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [form, setForm] = useState<VendorRegisterInput>({
    vendorType: "street_vendor",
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

  const [shopPhotos, setShopPhotos] = useState<SelectedPhotoItem[]>([]);
  const [proofDoc, setProofDoc] = useState<SelectedProofItem | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(
    null
  );

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VendorRegisterInput, ValidationErrorKey>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const previewUrlsRef = useRef<Set<string>>(new Set());
  const statusBannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const validationFields: Array<{
    key: keyof VendorRegisterInput;
    scrollId: string;
    focusId: string;
    label: string;
  }> = [
    {
      key: "fullName",
      scrollId: "reg-fullname",
      focusId: "reg-fullname",
      label: t.auth.fields.fullName,
    },
    {
      key: "phone",
      scrollId: "reg-phone",
      focusId: "reg-phone",
      label: t.auth.fields.phone,
    },
    {
      key: "email",
      scrollId: "reg-email",
      focusId: "reg-email",
      label: t.auth.fields.email,
    },
    {
      key: "categoryId",
      scrollId: "reg-category",
      focusId: "reg-category",
      label: t.auth.fields.category,
    },
    {
      key: "locality",
      scrollId: "reg-locality",
      focusId: "reg-locality",
      label: t.auth.fields.locality,
    },
    {
      key: "password",
      scrollId: "reg-password",
      focusId: "reg-password",
      label: t.auth.fields.password,
    },
    {
      key: "confirmPassword",
      scrollId: "reg-confirm-password",
      focusId: "reg-confirm-password",
      label: t.auth.fields.confirmPassword,
    },
    {
      key: "serviceDescription",
      scrollId: "reg-description",
      focusId: "reg-description",
      label: t.auth.fields.serviceDescription,
    },
  ];

  const scrollAndFocusField = (scrollId: string, focusId: string) => {
    requestAnimationFrame(() => {
      const scrollTarget = document.getElementById(scrollId);
      scrollTarget?.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusTarget = document.getElementById(focusId);
      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus({ preventScroll: true });
      }
    });
  };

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

  const handleAddShopPhotos = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setUploadError(null);
    const remaining = Math.max(0, 6 - shopPhotos.length);
    const picked = files.slice(0, remaining);
    const nextItems: SelectedPhotoItem[] = [];

    for (const file of picked) {
      const mime = inferMimeType(file, false);
      if (!ALLOWED_IMAGE_TYPES.has(mime)) {
        setUploadError(t.errors.invalidFileType);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setUploadError(t.errors.uploadTooLarge);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
      nextItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl,
      });
    }

    if (nextItems.length > 0) {
      setShopPhotos((prev) => [...prev, ...nextItems]);
    }
  };

  const handleReplaceShopPhoto = (
    idx: number,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
    const mime = inferMimeType(file, false);
    if (!ALLOWED_IMAGE_TYPES.has(mime)) {
      setUploadError(t.errors.invalidFileType);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setUploadError(t.errors.uploadTooLarge);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    previewUrlsRef.current.add(previewUrl);

    setShopPhotos((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current.delete(item.previewUrl);
        return { id: `${Date.now()}-${idx}`, file, previewUrl };
      })
    );
  };

  const handleRemoveShopPhoto = (idx: number) => {
    setShopPhotos((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSelectProofDoc = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setProofError(null);
    const mime = inferMimeType(file, true);
    if (!ALLOWED_PROOF_TYPES.has(mime)) {
      setProofError(t.errors.invalidFileType);
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setProofError(t.errors.uploadTooLarge);
      return;
    }

    let previewUrl: string | null = null;
    if (mime.startsWith("image/")) {
      previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
    }

    if (proofDoc?.previewUrl) {
      URL.revokeObjectURL(proofDoc.previewUrl);
      previewUrlsRef.current.delete(proofDoc.previewUrl);
    }

    setProofDoc({ file, previewUrl });
  };

  const handleRemoveProofDoc = () => {
    if (proofDoc?.previewUrl) {
      URL.revokeObjectURL(proofDoc.previewUrl);
      previewUrlsRef.current.delete(proofDoc.previewUrl);
    }
    setProofDoc(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setSuccessMessage(null);
    setUploadProgressText(null);
    setProofError(null);

    const validationErrors = validateVendorRegistration(form);
    let hasProofMissing = false;

    if (!proofDoc) {
      setProofError(t.auth.fields.verificationDocRequired);
      hasProofMissing = true;
    }

    if (Object.keys(validationErrors).length > 0 || hasProofMissing) {
      setFieldErrors(validationErrors);
      const firstInvalidField = validationFields.find(
        (item) => validationErrors[item.key]
      );
      if (firstInvalidField) {
        scrollAndFocusField(firstInvalidField.scrollId, firstInvalidField.focusId);
      } else if (hasProofMissing) {
        scrollAndFocusField("reg-proof-section", "reg-proof-input");
      }
      return;
    }

    setFieldErrors({});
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
            vendor_type: form.vendorType ?? "street_vendor",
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
        if (
          msg.includes("already registered") ||
          msg.includes("already exists")
        ) {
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

      // Supabase obfuscates existing confirmed accounts with empty identities when
      // email confirmation is on; surface a clear error instead of queuing files.
      if (
        !data.session &&
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setServerError(t.errors.emailAlreadyRegistered);
        return;
      }

      // Mode A: Immediate active session (email confirmation disabled)
      if (data.session && data.user) {
        const uploadedShopPaths: string[] = [];

        if (shopPhotos.length > 0) {
          for (let i = 0; i < shopPhotos.length; i += 1) {
            setUploadProgressText(
              `${t.auth.fields.uploadingPhotosProgress} (${i + 1}/${shopPhotos.length})`
            );
            const res = await uploadVendorImage({
              userId: data.user.id,
              folder: "shop",
              file: shopPhotos[i].file,
            });
            if (!res.ok) {
              setServerError(t.errors[res.errorKey]);
              return;
            }
            uploadedShopPaths.push(res.path);
          }
        }

        let uploadedProofPath: string | null = null;
        if (proofDoc) {
          setUploadProgressText(t.auth.fields.uploadingProofProgress);
          const proofRes = await uploadVerificationProof({
            userId: data.user.id,
            file: proofDoc.file,
          });
          if (!proofRes.ok) {
            setServerError(t.errors[proofRes.errorKey]);
            return;
          }
          uploadedProofPath = proofRes.path;
        }

        const { data: existingVendor } = await supabase
          .from("vendors")
          .select("id")
          .eq("user_id", data.user.id)
          .maybeSingle();

        const coverPath = uploadedShopPaths[0] ?? null;

        if (existingVendor) {
          const updateFull = await supabase
            .from("vendors")
            .update({
              photo_path: coverPath,
              shop_photos: uploadedShopPaths,
              verification_proof_path: uploadedProofPath,
            })
            .eq("user_id", data.user.id);

          if (updateFull.error?.code === "42703") {
            await supabase
              .from("vendors")
              .update({
                photo_path: coverPath,
                verification_proof_path: uploadedProofPath,
              })
              .eq("user_id", data.user.id);
          }
          // Persist vendor_type cleanly if migration has been run (ignore 42703)
          await supabase
            .from("vendors")
            .update({ vendor_type: form.vendorType ?? "street_vendor" })
            .eq("user_id", data.user.id);
        } else {
          const insertFull = await supabase.from("vendors").insert({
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
            photo_path: coverPath,
            shop_photos: uploadedShopPaths,
            verification_proof_path: uploadedProofPath,
            qr_slug: generateQrSlug(cleanBusinessName, data.user.id),
          });

          if (insertFull.error?.code === "42703") {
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
              photo_path: coverPath,
              verification_proof_path: uploadedProofPath,
              qr_slug: generateQrSlug(cleanBusinessName, data.user.id),
            });
          }
        }

        setUploadProgressText(null);
        setSuccessMessage(t.auth.createdAndRedirecting);
        router.push("/vendor/dashboard");
        router.refresh();
        return;
      }

      // Mode B: Email confirmation required -> persist files securely in browser IndexedDB
      // so they upload automatically under the vendor's authenticated RLS folder upon login.
      if (data.user && (shopPhotos.length > 0 || proofDoc)) {
        await savePendingOnboardingFiles({
          userId: data.user.id,
          shopPhotos: shopPhotos.map((p) => p.file),
          proofFile: proofDoc?.file ?? null,
          createdAt: Date.now(),
        });
        setSuccessMessage(t.auth.fields.confirmEmailWithPendingUploads);
        requestAnimationFrame(() => {
          statusBannerRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        });
        return;
      }

      setSuccessMessage(t.auth.confirmEmailSuccess);
      requestAnimationFrame(() => {
        statusBannerRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    } catch {
      setServerError(t.errors.generic);
    } finally {
      setUploadProgressText(null);
      setIsSubmitting(false);
    }
  };

  const validationSummaryItems = [
    ...validationFields
      .filter((item) => fieldErrors[item.key])
      .map((item) => ({
        scrollId: item.scrollId,
        focusId: item.focusId,
        label: item.label,
        message: t.errors[fieldErrors[item.key]!],
      })),
    ...(proofError
      ? [
          {
            scrollId: "reg-proof-section",
            focusId: "reg-proof-input",
            label: t.auth.fields.verificationDocLabel,
            message: proofError,
          },
        ]
      : []),
  ];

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

        {uploadProgressText && (
          <div
            role="status"
            className="mb-5 rounded-md border border-[#16422F]/30 bg-[#F2EFE8] px-4 py-3 text-sm font-semibold text-[#16422F]"
          >
            {uploadProgressText}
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
          {/* Profile Type: Street Vendor (Primary) vs Local Service Provider (Additional) */}
          <div className="sm:col-span-2">
            <span className="block text-sm font-semibold text-[#1A1D1B]">
              {t.auth.fields.vendorTypeLabel}{" "}
              <span className="text-[#8C4A27]">*</span>
            </span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(["street_vendor", "service_provider"] as const).map((typeKey) => {
                const isSelected = (form.vendorType ?? "street_vendor") === typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => updateField("vendorType", typeKey)}
                    aria-pressed={isSelected}
                    className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[#16422F] bg-[#E8F0EC]"
                        : "border-[#CFC8B8] bg-[#FAF8F4] hover:border-[#16422F]"
                    }`}
                  >
                    <p className="text-sm font-bold text-[#16422F]">
                      {t.common.vendorTypes[typeKey]}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                      {t.auth.fields.vendorTypeHints[typeKey]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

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
              {[...categories]
                .sort((a, b) => {
                  const target = form.vendorType ?? "street_vendor";
                  const aMatch = a.category_group === target ? 0 : 1;
                  const bMatch = b.category_group === target ? 0 : 1;
                  return aMatch - bMatch || a.sort_order - b.sort_order;
                })
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {locale === "kn" ? cat.name_kn : cat.name_en} (
                    {t.common.vendorTypes[cat.category_group]})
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

          {/* Shop Photographs Upload (Multiple with Previews, Replace & Remove) */}
          <div className="sm:col-span-2 rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="block text-sm font-semibold text-[#1A1D1B]">
                  {t.auth.fields.shopPhotosLabel}
                </span>
                <p className="mt-1 text-xs text-[#4F544E]">
                  {t.auth.fields.shopPhotosHint}
                </p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-3.5 py-2 text-xs font-bold text-[#16422F] hover:bg-[#d8e7df] cursor-pointer">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>{t.auth.fields.selectShopPhotos}</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAddShopPhotos}
                  disabled={shopPhotos.length >= 6 || isSubmitting}
                  className="sr-only"
                />
              </label>
            </div>

            {uploadError && (
              <p className="mt-2 text-xs font-medium text-[#991B1B]">
                {uploadError}
              </p>
            )}

            {shopPhotos.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {shopPhotos.map((item, idx) => (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-md border border-[#DED8CC] bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={`Shop preview ${idx + 1}`}
                      className="h-28 w-full object-cover"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-1 border-t border-[#DED8CC] px-2 py-1.5 text-[11px]">
                      {idx === 0 && (
                        <span className="font-bold text-[#16422F]">
                          {t.auth.fields.coverPhotoBadge}
                        </span>
                      )}
                      <div className="ml-auto flex items-center gap-2">
                        <label className="inline-flex items-center gap-0.5 font-semibold text-[#16422F] hover:underline cursor-pointer">
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>{t.auth.fields.replacePhoto}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(ev) => handleReplaceShopPhoto(idx, ev)}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveShopPhoto(idx)}
                          className="inline-flex items-center gap-0.5 font-semibold text-[#991B1B] hover:underline cursor-pointer"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          <span>{t.auth.fields.removePhoto}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Required Verification Document Upload (Private Admin-Only Bucket) */}
          <div
            id="reg-proof-section"
            className="sm:col-span-2 rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-md">
                <span className="block text-sm font-semibold text-[#1A1D1B]">
                  {t.auth.fields.verificationDocLabel}{" "}
                  <span className="text-[#8C4A27]">*</span>
                </span>
                <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                  {t.auth.fields.verificationDocHint}
                </p>
              </div>
              <label
                htmlFor="reg-proof-input"
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-[#8C4A27] bg-[#FBF4EF] px-3.5 py-2 text-xs font-bold text-[#703619] hover:bg-[#f4e5dc] focus-within:outline-3 focus-within:outline-[#16422F] focus-within:outline-offset-2 cursor-pointer"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  {proofDoc
                    ? t.auth.fields.replaceVerificationDoc
                    : t.auth.fields.selectVerificationDoc}
                </span>
                <input
                  id="reg-proof-input"
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={handleSelectProofDoc}
                  disabled={isSubmitting}
                  className="sr-only"
                />
              </label>
            </div>

            {proofError && (
              <p className="mt-2 text-xs font-medium text-[#991B1B]">
                {proofError}
              </p>
            )}

            {proofDoc && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-[#DED8CC] bg-white p-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  {proofDoc.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={proofDoc.previewUrl}
                      alt={proofDoc.file.name}
                      className="h-14 w-14 shrink-0 rounded border border-[#DED8CC] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#DED8CC] bg-[#F2EFE8] text-[#8C4A27]">
                      <FileText className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1A1D1B]">
                      {proofDoc.file.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#4F544E]">
                      {Math.round(proofDoc.file.size / 1024)} KB
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveProofDoc}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E4B8B8] px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FDF2F2] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.auth.fields.removeVerificationDoc}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="mt-5 rounded-md border border-[#DED8CC] bg-[#F2EFE8] px-3.5 py-2.5 text-xs font-medium text-[#4F544E]">
          {t.auth.privacyNote}
        </p>

        {/* Validation Error Summary, Signup Errors, Upload Progress & Confirmation Messages near Submit Button */}
        <div ref={statusBannerRef} className="mt-5 space-y-3">
          {validationSummaryItems.length > 0 && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-md border border-[#B91C1C]/40 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
            >
              <ul className="space-y-1.5">
                {validationSummaryItems.map((item) => (
                  <li key={item.scrollId}>
                    <button
                      type="button"
                      onClick={() =>
                        scrollAndFocusField(item.scrollId, item.focusId)
                      }
                      className="text-left hover:underline cursor-pointer"
                    >
                      <span className="font-bold">{item.label}:</span>{" "}
                      <span>{item.message}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-md border border-[#B91C1C]/40 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
            >
              {serverError}
            </div>
          )}

          {uploadProgressText && (
            <div
              role="status"
              className="rounded-md border border-[#16422F]/30 bg-[#F2EFE8] px-4 py-3 text-sm font-semibold text-[#16422F]"
            >
              {uploadProgressText}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-3.5 text-sm font-semibold text-[#16422F]"
            >
              <p>{successMessage}</p>
              <p className="mt-2">
                <Link
                  href="/login"
                  className="inline-block font-bold text-[#16422F] underline"
                >
                  {t.auth.signInHere}
                </Link>
              </p>
            </div>
          )}
        </div>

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
