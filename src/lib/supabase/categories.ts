import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getCategoryGroupBySlug } from "@/lib/constants/vendorClassification";
import { getCanonicalCategoryBySlug } from "@/lib/constants/serviceTaxonomy";
import type { CategoryRow, Database, VendorType } from "@/types/database";
import { hasSupabasePublicEnv } from "./env";

export type CategoryOption = Pick<
  CategoryRow,
  | "id"
  | "slug"
  | "name_en"
  | "name_kn"
  | "description_en"
  | "description_kn"
  | "icon_name"
  | "subcategories"
  | "search_keywords"
  | "sort_order"
> & {
  category_group: VendorType;
};

function normalizeCategoryRow(row: {
  id: string;
  slug: string;
  name_en: string;
  name_kn: string;
  description_en: string;
  description_kn: string;
  icon_name?: string;
  category_group?: VendorType;
  subcategories?: unknown;
  search_keywords?: unknown;
  sort_order?: number;
}): CategoryOption {
  const canonical = getCanonicalCategoryBySlug(row.slug);
  const subs = Array.isArray(row.subcategories)
    ? row.subcategories.map((x) => String(x)).filter(Boolean)
    : canonical?.subcategories_en ?? [];
  const kws = Array.isArray(row.search_keywords)
    ? row.search_keywords.map((x) => String(x)).filter(Boolean)
    : canonical?.search_keywords ?? [];

  return {
    id: row.id,
    slug: row.slug,
    name_en: row.name_en,
    name_kn: row.name_kn,
    description_en: row.description_en,
    description_kn: row.description_kn,
    icon_name: row.icon_name || canonical?.icon_name || "wrench",
    category_group: getCategoryGroupBySlug(row.slug, row.category_group),
    subcategories: subs,
    search_keywords: kws,
    sort_order: row.sort_order ?? canonical?.sort_order ?? 0,
  };
}

/**
 * Loads active public service categories without needing user cookies.
 */
export async function getActiveCategories(): Promise<CategoryOption[]> {
  if (!hasSupabasePublicEnv()) {
    return [];
  }

  const supabase = createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  const fullTry = await supabase
    .from("categories")
    .select(
      "id, slug, name_en, name_kn, description_en, description_kn, icon_name, subcategories, search_keywords, sort_order"
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (fullTry.error?.code === "42703") {
    const baseTry = await supabase
      .from("categories")
      .select(
        "id, slug, name_en, name_kn, description_en, description_kn, sort_order"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (baseTry.error || !baseTry.data) {
      return [];
    }
    return baseTry.data.map(normalizeCategoryRow);
  }

  if (fullTry.error || !fullTry.data) {
    return [];
  }

  return fullTry.data.map(normalizeCategoryRow);
}
