"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { CategoryOption } from "@/lib/supabase/categories";

interface AdminCategoriesManagerProps {
  initialCategories: CategoryOption[];
}

export function AdminCategoriesManager({
  initialCategories,
}: AdminCategoriesManagerProps) {
  const { locale, t } = useTranslation();
  const cm = t.admin.categoriesManager;

  const [categoryList, setCategoryList] =
    useState<CategoryOption[]>(initialCategories);
  const [slug, setSlug] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameKn, setNameKn] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [subcategoriesRaw, setSubcategoriesRaw] = useState("");
  const [keywordsRaw, setKeywordsRaw] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    if (nameEn.trim().length < 2) {
      setErrorMessage(t.errors.invalidName);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim() || nameEn.trim(),
          nameEn: nameEn.trim(),
          nameKn: nameKn.trim() || nameEn.trim(),
          descriptionEn: descriptionEn.trim(),
          subcategories: subcategoriesRaw,
          searchKeywords: keywordsRaw,
          sortOrder: categoryList.length + 1,
          isActive: true,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.category) {
        setErrorMessage(t.errors.generic);
        return;
      }

      setCategoryList((prev) => [...prev, payload.category]);
      setSlug("");
      setNameEn("");
      setNameKn("");
      setDescriptionEn("");
      setSubcategoriesRaw("");
      setKeywordsRaw("");
      setStatusMessage(cm.savedMsg);
    } catch {
      setErrorMessage(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-7 space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-md border border-[#DED8CC] bg-white p-6"
      >
        <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
          {cm.addTitle}
        </h2>
        <p className="mt-1 text-sm text-[#4F544E]">{cm.subtitle}</p>

        {statusMessage && (
          <div className="mt-4 rounded-md border border-[#B7D4C3] bg-[#E8F0EC] px-4 py-2.5 text-sm font-semibold text-[#16422F]">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mt-4 rounded-md border border-[#E4B8B8] bg-[#FDF2F2] px-4 py-2.5 text-sm font-medium text-[#991B1B]">
            {errorMessage}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cat-name-en"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {cm.nameEnLabel} *
            </label>
            <input
              id="cat-name-en"
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            />
          </div>

          <div>
            <label
              htmlFor="cat-name-kn"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {cm.nameKnLabel}
            </label>
            <input
              id="cat-name-kn"
              type="text"
              value={nameKn}
              onChange={(e) => setNameKn(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            />
          </div>

          <div>
            <label
              htmlFor="cat-slug"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {cm.slugLabel}
            </label>
            <input
              id="cat-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g., pest-control"
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 font-mono text-sm text-[#1A1D1B]"
            />
          </div>

          <div>
            <label
              htmlFor="cat-desc-en"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {cm.descEnLabel}
            </label>
            <input
              id="cat-desc-en"
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            />
          </div>

          <div>
            <label
              htmlFor="cat-subcats"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {cm.subcategoriesLabel}
            </label>
            <input
              id="cat-subcats"
              type="text"
              value={subcategoriesRaw}
              onChange={(e) => setSubcategoriesRaw(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            />
          </div>

          <div>
            <label
              htmlFor="cat-keywords"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {cm.keywordsLabel}
            </label>
            <input
              id="cat-keywords"
              type="text"
              value={keywordsRaw}
              onChange={(e) => setKeywordsRaw(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-[#DED8CC] pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-md bg-[#16422F] px-5 py-2 text-sm font-bold text-white hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? t.common.saving : cm.addBtn}</span>
          </button>
        </div>
      </form>

      <section className="rounded-md border border-[#DED8CC] bg-white p-6">
        <h3 className="font-display text-lg font-bold text-[#1A1D1B]">
          {cm.heading} ({categoryList.length})
        </h3>
        <div className="mt-4 divide-y divide-[#DED8CC]">
          {categoryList.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-bold text-[#16422F]">
                  {locale === "kn" ? cat.name_kn : cat.name_en}
                </p>
                <p className="text-xs text-[#4F544E]">
                  {locale === "kn" ? cat.description_kn : cat.description_en}
                </p>
              </div>
              <span className="self-start rounded-sm bg-[#F2EFE8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4F544E]">
                {cat.slug}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
