"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Tag, Trash2, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";
import { uploadVendorImage } from "@/lib/supabase/storageUpload";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";
import {
  validateVendorServiceInput,
  type ServiceValidationErrorKey,
  type VendorServiceInput,
} from "@/lib/validators/vendorServices";
import type { ServicePriceUnit, ServiceRow } from "@/types/database";

interface VendorServicesManagerProps {
  userId: string;
  vendorId: string | null;
  categoryLabel: string;
  categories: CategoryOption[];
  initialServices: ServiceRow[];
  onSwitchToProfile?: () => void;
}

type ServiceFormState = {
  categoryId: string;
  titleEn: string;
  titleKn: string;
  description: string;
  priceMin: string;
  priceMax: string;
  priceUnit: ServicePriceUnit;
  photoPath: string;
  homeVisitAvailable: boolean;
  isActive: boolean;
};

const PRICE_UNITS: ServicePriceUnit[] = [
  "fixed",
  "starting_from",
  "per_hour",
  "per_visit",
];

function createEmptyForm(): ServiceFormState {
  // Never invent or prefill service prices; start price inputs empty.
  return {
    categoryId: "",
    titleEn: "",
    titleKn: "",
    description: "",
    priceMin: "",
    priceMax: "",
    priceUnit: "starting_from",
    photoPath: "",
    homeVisitAvailable: false,
    isActive: true,
  };
}

export function VendorServicesManager({
  userId,
  vendorId,
  categoryLabel,
  categories,
  initialServices,
  onSwitchToProfile,
}: VendorServicesManagerProps) {
  const { locale, t } = useTranslation();
  const [services, setServices] = useState<ServiceRow[]>(initialServices);
  const [form, setForm] = useState<ServiceFormState>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VendorServiceInput, ServiceValidationErrorKey>>
  >({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!vendorId) {
    return (
      <section className="rounded-md border border-[#DED8CC] bg-white p-6">
        <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
          {t.vendorDashboard.services.heading}
        </h2>
        <p className="mt-2 text-sm text-[#4F544E]">
          {t.vendorDashboard.services.needVendorProfile}
        </p>
        {onSwitchToProfile && (
          <button
            type="button"
            onClick={onSwitchToProfile}
            className="mt-4 inline-flex items-center rounded-md bg-[#16422F] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3022] cursor-pointer"
          >
            {t.vendorDashboard.tabs.profile}
          </button>
        )}
      </section>
    );
  }

  const updateField = <K extends keyof ServiceFormState>(
    key: K,
    value: ServiceFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in fieldErrors) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof VendorServiceInput];
        return next;
      });
    }
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploadingPhoto(true);
    setErrorMessage(null);
    const res = await uploadVendorImage({
      userId,
      folder: "services",
      file,
    });
    setIsUploadingPhoto(false);

    if (!res.ok) {
      setErrorMessage(t.errors[res.errorKey]);
      return;
    }

    updateField("photoPath", res.path);
  };

  const startEditing = (svc: ServiceRow) => {
    setEditingId(svc.id);
    setConfirmDeleteId(null);
    setFieldErrors({});
    setStatusMessage(null);
    setErrorMessage(null);
    setForm({
      categoryId: svc.category_id ?? "",
      titleEn: svc.title_en,
      titleKn: svc.title_kn ?? "",
      description: svc.description ?? "",
      priceMin: String(svc.price_min),
      priceMax: svc.price_max !== null ? String(svc.price_max) : "",
      priceUnit: svc.price_unit,
      photoPath: svc.photo_path ?? "",
      homeVisitAvailable: Boolean(svc.home_visit_available),
      isActive: svc.is_active,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setFieldErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const validation = validateVendorServiceInput({
      categoryId: form.categoryId || null,
      titleEn: form.titleEn,
      titleKn: form.titleKn,
      description: form.description,
      priceMin: form.priceMin,
      priceMax: form.priceMax,
      priceUnit: form.priceUnit,
      photoPath: form.photoPath || null,
      homeVisitAvailable: form.homeVisitAvailable,
      isActive: form.isActive,
    });
    if (!validation.sanitized || Object.keys(validation.fieldErrors).length > 0) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const endpoint = editingId
        ? `/api/vendor/services/${editingId}`
        : "/api/vendor/services";
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: form.categoryId || null,
          titleEn: form.titleEn,
          titleKn: form.titleKn,
          description: form.description,
          priceMin: form.priceMin,
          priceMax: form.priceMax,
          priceUnit: form.priceUnit,
          photoPath: form.photoPath || null,
          homeVisitAvailable: form.homeVisitAvailable,
          isActive: form.isActive,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload?.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        } else {
          setErrorMessage(t.errors.generic);
        }
        return;
      }

      if (payload?.service) {
        const saved: ServiceRow = payload.service;
        if (editingId) {
          setServices((prev) =>
            prev.map((item) => (item.id === saved.id ? saved : item))
          );
          setStatusMessage(t.vendorDashboard.services.updatedSuccess);
        } else {
          setServices((prev) => [...prev, saved]);
          setStatusMessage(t.vendorDashboard.services.addedSuccess);
        }
      }

      setEditingId(null);
      setForm(createEmptyForm());
    } catch {
      setErrorMessage(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (serviceId: string) => {
    setDeletingId(serviceId);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/vendor/services/${serviceId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setErrorMessage(t.errors.generic);
        return;
      }

      setServices((prev) => prev.filter((item) => item.id !== serviceId));
      if (editingId === serviceId) {
        cancelEditing();
      }
      setConfirmDeleteId(null);
      setStatusMessage(t.vendorDashboard.services.deletedSuccess);
    } catch {
      setErrorMessage(t.errors.generic);
    } finally {
      setDeletingId(null);
    }
  };

  const previewUrl = resolveVendorPhotoUrl(form.photoPath);

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-md border border-[#DED8CC] bg-white p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
              {editingId
                ? t.vendorDashboard.services.editTitle
                : t.vendorDashboard.services.addTitle}
            </h2>
            <p className="mt-1 text-sm text-[#4F544E]">
              {t.vendorDashboard.services.subtitle}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#F2EFE8] px-3 py-1 text-xs font-semibold text-[#1A1D1B]">
            <Tag className="h-3.5 w-3.5 text-[#8C4A27]" aria-hidden="true" />
            <span>
              {t.vendorDashboard.services.categoryContext} {categoryLabel}
            </span>
          </span>
        </div>

        {statusMessage && (
          <div className="mt-5 rounded-md border border-[#B7D4C3] bg-[#E8F0EC] px-4 py-3 text-sm font-medium text-[#16422F]">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-5 rounded-md border border-[#E4B8B8] bg-[#FDF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
            {errorMessage}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="service-title-en"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.vendorDashboard.services.titleEnLabel} *
            </label>
            <input
              id="service-title-en"
              type="text"
              value={form.titleEn}
              onChange={(e) => updateField("titleEn", e.target.value)}
              placeholder={t.vendorDashboard.services.titleEnPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            />
            {fieldErrors.titleEn && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.titleEn]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="service-title-kn"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.vendorDashboard.services.titleKnLabel}
            </label>
            <input
              id="service-title-kn"
              type="text"
              value={form.titleKn}
              onChange={(e) => updateField("titleKn", e.target.value)}
              placeholder={t.vendorDashboard.services.titleKnPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            />
            {fieldErrors.titleKn && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.titleKn]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="service-category"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.vendorDashboard.catalog.categoryOptional}
            </label>
            <select
              id="service-category"
              value={form.categoryId}
              onChange={(e) => updateField("categoryId", e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            >
              <option value="">—</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {locale === "kn" ? cat.name_kn : cat.name_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="service-price-unit"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.vendorDashboard.services.priceUnitLabel} *
            </label>
            <select
              id="service-price-unit"
              value={form.priceUnit}
              onChange={(e) =>
                updateField("priceUnit", e.target.value as ServicePriceUnit)
              }
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            >
              {PRICE_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {t.directory.profile.priceUnits[unit]}
                </option>
              ))}
            </select>
            {fieldErrors.priceUnit && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.priceUnit]}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <div>
              <label
                htmlFor="service-price-min"
                className="block text-sm font-semibold text-[#1A1D1B]"
              >
                {t.vendorDashboard.services.priceMinLabel} *
              </label>
              <input
                id="service-price-min"
                type="number"
                min="0"
                step="1"
                value={form.priceMin}
                onChange={(e) => updateField("priceMin", e.target.value)}
                placeholder={t.vendorDashboard.services.priceMinPlaceholder}
                className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 font-mono text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
              />
              {fieldErrors.priceMin && (
                <p className="mt-1 text-xs font-medium text-[#991B1B]">
                  {t.errors[fieldErrors.priceMin]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="service-price-max"
                className="block text-sm font-semibold text-[#1A1D1B]"
              >
                {t.vendorDashboard.services.priceMaxLabel}
              </label>
              <input
                id="service-price-max"
                type="number"
                min="0"
                step="1"
                value={form.priceMax}
                onChange={(e) => updateField("priceMax", e.target.value)}
                placeholder={t.vendorDashboard.services.priceMaxPlaceholder}
                className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 font-mono text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
              />
              {fieldErrors.priceMax && (
                <p className="mt-1 text-xs font-medium text-[#991B1B]">
                  {t.errors[fieldErrors.priceMax]}
                </p>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="service-description"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.vendorDashboard.services.descriptionLabel}
            </label>
            <textarea
              id="service-description"
              rows={2}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder={t.vendorDashboard.services.descriptionPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.description]}
              </p>
            )}
          </div>

          {/* Service Photograph Upload */}
          <div className="sm:col-span-2">
            <span className="block text-sm font-semibold text-[#1A1D1B]">
              {t.vendorDashboard.catalog.uploadPhoto}
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {previewUrl && (
                <div className="relative h-20 w-20 overflow-hidden rounded-md border border-[#DED8CC] bg-[#FAF8F4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={form.titleEn || "Service"}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => updateField("photoPath", "")}
                    aria-label={t.vendorDashboard.catalog.removePhoto}
                    className="absolute right-1 top-1 rounded bg-white/90 p-0.5 text-[#991B1B] shadow cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <label className="inline-flex items-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-2 text-xs font-bold text-[#16422F] hover:bg-[#d8e7df] cursor-pointer">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isUploadingPhoto
                    ? t.common.saving
                    : t.vendorDashboard.catalog.uploadPhoto}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={isUploadingPhoto}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:col-span-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1A1D1B] cursor-pointer">
              <input
                type="checkbox"
                checked={form.homeVisitAvailable}
                onChange={(e) =>
                  updateField("homeVisitAvailable", e.target.checked)
                }
                className="h-4 w-4 rounded border-[#CFC8B8] accent-[#16422F]"
              />
              <span>{t.vendorDashboard.catalog.homeVisitLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1A1D1B] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => updateField("isActive", e.target.checked)}
                className="h-4 w-4 rounded border-[#CFC8B8] accent-[#16422F]"
              />
              <span>{t.vendorDashboard.services.activeLabel}</span>
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#DED8CC] pt-4">
          {editingId && (
            <button
              type="button"
              onClick={cancelEditing}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CFC8B8] bg-white px-4 py-2 text-sm font-semibold text-[#1A1D1B] hover:border-[#16422F] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{t.vendorDashboard.services.cancelEdit}</span>
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isUploadingPhoto}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16422F] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
          >
            {!editingId && <Plus className="h-4 w-4" aria-hidden="true" />}
            <span>
              {isSubmitting
                ? editingId
                  ? t.vendorDashboard.services.updatingButton
                  : t.vendorDashboard.services.addingButton
                : editingId
                  ? t.vendorDashboard.services.updateButton
                  : t.vendorDashboard.services.addButton}
            </span>
          </button>
        </div>
      </form>

      <section className="rounded-md border border-[#DED8CC] bg-white p-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#DED8CC] pb-3">
          <h3 className="font-display text-xl font-bold text-[#1A1D1B]">
            {t.vendorDashboard.services.heading}
          </h3>
          <span className="rounded-sm bg-[#F2EFE8] px-2.5 py-1 font-mono text-xs font-bold text-[#1A1D1B]">
            {services.length}
          </span>
        </div>

        {services.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-[#1A1D1B]">
              {t.vendorDashboard.services.emptyTitle}
            </p>
            <p className="mt-1 text-xs text-[#4F544E]">
              {t.vendorDashboard.services.emptyDesc}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#DED8CC]">
            {services.map((svc) => {
              const primaryTitle =
                locale === "kn" && svc.title_kn ? svc.title_kn : svc.title_en;
              const secondaryTitle =
                locale === "kn" && svc.title_kn
                  ? svc.title_en
                  : svc.title_kn || null;
              const priceText =
                svc.price_max !== null && svc.price_max > svc.price_min
                  ? `₹${svc.price_min} – ₹${svc.price_max}`
                  : `₹${svc.price_min}`;
              const imgUrl = resolveVendorPhotoUrl(svc.photo_path);

              return (
                <li
                  key={svc.id}
                  className="flex flex-col gap-4 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 gap-3.5">
                    {imgUrl && (
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded border border-[#DED8CC] bg-[#FAF8F4]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={primaryTitle}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-[#16422F]">
                          {primaryTitle}
                        </h4>
                        <span
                          className={`rounded-sm px-2 py-0.5 text-[11px] font-bold ${
                            svc.is_active
                              ? "bg-[#E8F0EC] text-[#16422F]"
                              : "bg-[#F2EFE8] text-[#4F544E]"
                          }`}
                        >
                          {svc.is_active
                            ? t.vendorDashboard.services.visibleBadge
                            : t.vendorDashboard.services.hiddenBadge}
                        </span>
                        {svc.home_visit_available && (
                          <span className="rounded-sm bg-[#FBF4EF] px-2 py-0.5 text-[11px] font-semibold text-[#8C4A27]">
                            {t.vendorDashboard.catalog.homeVisitBadge}
                          </span>
                        )}
                      </div>

                      {secondaryTitle && (
                        <p className="mt-0.5 text-xs text-[#4F544E]">
                          {secondaryTitle}
                        </p>
                      )}

                      {svc.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4F544E]">
                          {svc.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
                    <div className="sm:text-right">
                      <span className="font-mono text-sm font-bold text-[#1A1D1B]">
                        {priceText}
                      </span>
                      <p className="text-[11px] font-medium text-[#4F544E]">
                        {t.directory.profile.priceUnits[svc.price_unit]}
                      </p>
                    </div>

                    {confirmDeleteId === svc.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#991B1B]">
                          {t.vendorDashboard.services.confirmDelete}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(svc.id)}
                          disabled={deletingId === svc.id}
                          className="rounded border border-[#E4B8B8] bg-[#FDF2F2] px-2.5 py-1 text-xs font-bold text-[#991B1B] hover:bg-[#fae2e2] disabled:opacity-60 cursor-pointer"
                        >
                          {deletingId === svc.id
                            ? t.vendorDashboard.services.deletingAction
                            : t.vendorDashboard.services.deleteAction}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border border-[#CFC8B8] bg-white px-2.5 py-1 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F] cursor-pointer"
                        >
                          {t.vendorDashboard.services.cancelEdit}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(svc)}
                          className="inline-flex items-center gap-1 rounded border border-[#CFC8B8] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F] cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>{t.vendorDashboard.services.editAction}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(svc.id)}
                          className="inline-flex items-center gap-1 rounded border border-[#E4B8B8] bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FDF2F2] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>{t.vendorDashboard.services.deleteAction}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
