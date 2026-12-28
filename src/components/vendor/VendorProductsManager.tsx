"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";
import { uploadVendorImage } from "@/lib/supabase/storageUpload";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";
import {
  validateVendorProductInput,
  type ServiceValidationErrorKey,
  type VendorProductInput,
} from "@/lib/validators/vendorServices";
import type { ProductRow } from "@/types/database";

interface VendorProductsManagerProps {
  userId: string;
  vendorId: string | null;
  categories: CategoryOption[];
  initialProducts: ProductRow[];
  initialMigrationRequired?: boolean;
  onSwitchToProfile?: () => void;
}

type ProductFormState = {
  categoryId: string;
  titleEn: string;
  titleKn: string;
  description: string;
  price: string;
  photoPath: string;
  isAvailable: boolean;
};

function createEmptyProductForm(): ProductFormState {
  return {
    categoryId: "",
    titleEn: "",
    titleKn: "",
    description: "",
    price: "",
    photoPath: "",
    isAvailable: true,
  };
}

export function VendorProductsManager({
  userId,
  vendorId,
  categories,
  initialProducts,
  initialMigrationRequired = false,
  onSwitchToProfile,
}: VendorProductsManagerProps) {
  const { locale, t } = useTranslation();
  const pt = t.vendorDashboard.catalog.products;

  const [products, setProducts] = useState<ProductRow[]>(initialProducts);
  const [form, setForm] = useState<ProductFormState>(createEmptyProductForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VendorProductInput, ServiceValidationErrorKey>>
  >({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [migrationRequired, setMigrationRequired] = useState(
    initialMigrationRequired
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!vendorId) {
    return (
      <section className="rounded-md border border-[#DED8CC] bg-white p-6">
        <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
          {pt.heading}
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

  const updateField = <K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in fieldErrors) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof VendorProductInput];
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
      folder: "products",
      file,
    });
    setIsUploadingPhoto(false);

    if (!res.ok) {
      setErrorMessage(t.errors[res.errorKey]);
      return;
    }

    updateField("photoPath", res.path);
  };

  const startEditing = (prod: ProductRow) => {
    setEditingId(prod.id);
    setConfirmDeleteId(null);
    setFieldErrors({});
    setStatusMessage(null);
    setErrorMessage(null);
    setForm({
      categoryId: prod.category_id ?? "",
      titleEn: prod.title_en,
      titleKn: prod.title_kn ?? "",
      description: prod.description ?? "",
      price: String(prod.price),
      photoPath: prod.photo_path ?? "",
      isAvailable: prod.is_available,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setForm(createEmptyProductForm());
    setFieldErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const validation = validateVendorProductInput({
      categoryId: form.categoryId || null,
      titleEn: form.titleEn,
      titleKn: form.titleKn,
      description: form.description,
      price: form.price,
      photoPath: form.photoPath || null,
      isAvailable: form.isAvailable,
    });

    if (!validation.sanitized || Object.keys(validation.fieldErrors).length > 0) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const endpoint = editingId
        ? `/api/vendor/products/${editingId}`
        : "/api/vendor/products";
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: form.categoryId || null,
          titleEn: form.titleEn,
          titleKn: form.titleKn,
          description: form.description,
          price: form.price,
          photoPath: form.photoPath || null,
          isAvailable: form.isAvailable,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload?.errorCode === "migrationRequired") {
          setMigrationRequired(true);
          setErrorMessage(t.errors.migrationRequired);
        } else if (payload?.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        } else {
          setErrorMessage(t.errors.generic);
        }
        return;
      }

      if (payload?.product) {
        const saved: ProductRow = payload.product;
        if (editingId) {
          setProducts((prev) =>
            prev.map((item) => (item.id === saved.id ? saved : item))
          );
          setStatusMessage(pt.updatedSuccess);
        } else {
          setProducts((prev) => [...prev, saved]);
          setStatusMessage(pt.addedSuccess);
        }
      }

      setEditingId(null);
      setForm(createEmptyProductForm());
    } catch {
      setErrorMessage(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (productId: string) => {
    setDeletingId(productId);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/vendor/products/${productId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setErrorMessage(t.errors.generic);
        return;
      }

      setProducts((prev) => prev.filter((item) => item.id !== productId));
      if (editingId === productId) {
        cancelEditing();
      }
      setConfirmDeleteId(null);
      setStatusMessage(pt.deletedSuccess);
    } catch {
      setErrorMessage(t.errors.generic);
    } finally {
      setDeletingId(null);
    }
  };

  const previewUrl = resolveVendorPhotoUrl(form.photoPath);

  return (
    <div className="space-y-6">
      {migrationRequired && (
        <div className="rounded-md border border-[#8C4A27] bg-[#FBF4EF] px-4 py-3 text-xs font-medium text-[#703619]">
          {t.errors.migrationRequired}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-md border border-[#DED8CC] bg-white p-6"
      >
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {editingId ? pt.editTitle : pt.addTitle}
          </h2>
          <p className="mt-1 text-sm text-[#4F544E]">{pt.subtitle}</p>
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
              htmlFor="product-title-en"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {pt.titleEnLabel} *
            </label>
            <input
              id="product-title-en"
              type="text"
              value={form.titleEn}
              onChange={(e) => updateField("titleEn", e.target.value)}
              placeholder={pt.titleEnPlaceholder}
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
              htmlFor="product-title-kn"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {pt.titleKnLabel}
            </label>
            <input
              id="product-title-kn"
              type="text"
              value={form.titleKn}
              onChange={(e) => updateField("titleKn", e.target.value)}
              placeholder={pt.titleKnPlaceholder}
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
              htmlFor="product-category"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.vendorDashboard.catalog.categoryOptional}
            </label>
            <select
              id="product-category"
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
              htmlFor="product-price"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {pt.priceLabel} *
            </label>
            <input
              id="product-price"
              type="number"
              min="0"
              step="1"
              value={form.price}
              onChange={(e) => updateField("price", e.target.value)}
              placeholder={pt.pricePlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 font-mono text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            />
            {fieldErrors.price && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.price]}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="product-description"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {pt.descriptionLabel}
            </label>
            <textarea
              id="product-description"
              rows={2}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder={pt.descriptionPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {t.errors[fieldErrors.description]}
              </p>
            )}
          </div>

          {/* Product Photo Upload */}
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
                    alt={form.titleEn || "Product"}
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

          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1A1D1B] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => updateField("isAvailable", e.target.checked)}
                className="h-4 w-4 rounded border-[#CFC8B8] accent-[#16422F]"
              />
              <span>{pt.availableLabel}</span>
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
                  ? pt.updatingButton
                  : pt.addingButton
                : editingId
                  ? pt.updateButton
                  : pt.addButton}
            </span>
          </button>
        </div>
      </form>

      <section className="rounded-md border border-[#DED8CC] bg-white p-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#DED8CC] pb-3">
          <h3 className="font-display text-xl font-bold text-[#1A1D1B]">
            {pt.heading}
          </h3>
          <span className="rounded-sm bg-[#F2EFE8] px-2.5 py-1 font-mono text-xs font-bold text-[#1A1D1B]">
            {products.length}
          </span>
        </div>

        {products.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-[#1A1D1B]">{pt.emptyTitle}</p>
            <p className="mt-1 text-xs text-[#4F544E]">{pt.emptyDesc}</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#DED8CC]">
            {products.map((prod) => {
              const primaryTitle =
                locale === "kn" && prod.title_kn ? prod.title_kn : prod.title_en;
              const imgUrl = resolveVendorPhotoUrl(prod.photo_path);
              const cat = categories.find((c) => c.id === prod.category_id);

              return (
                <li
                  key={prod.id}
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
                            prod.is_available
                              ? "bg-[#E8F0EC] text-[#16422F]"
                              : "bg-[#F2EFE8] text-[#4F544E]"
                          }`}
                        >
                          {prod.is_available
                            ? t.directory.profile.inStock
                            : t.directory.profile.outOfStock}
                        </span>
                        {cat && (
                          <span className="rounded-sm bg-[#FBF4EF] px-2 py-0.5 text-[11px] font-semibold text-[#8C4A27]">
                            {locale === "kn" ? cat.name_kn : cat.name_en}
                          </span>
                        )}
                      </div>
                      {prod.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                          {prod.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
                    <span className="font-mono text-sm font-bold text-[#1A1D1B]">
                      ₹{prod.price}
                    </span>

                    {confirmDeleteId === prod.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#991B1B]">
                          {pt.confirmDelete}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(prod.id)}
                          disabled={deletingId === prod.id}
                          className="rounded border border-[#E4B8B8] bg-[#FDF2F2] px-2.5 py-1 text-xs font-bold text-[#991B1B] cursor-pointer"
                        >
                          {deletingId === prod.id
                            ? t.vendorDashboard.services.deletingAction
                            : t.vendorDashboard.services.deleteAction}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border border-[#CFC8B8] bg-white px-2.5 py-1 text-xs font-semibold text-[#1A1D1B] cursor-pointer"
                        >
                          {t.vendorDashboard.services.cancelEdit}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(prod)}
                          className="inline-flex items-center gap-1 rounded border border-[#CFC8B8] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F] cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>{t.vendorDashboard.services.editAction}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(prod.id)}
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
