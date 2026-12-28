import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  CANONICAL_SERVICE_CATEGORIES,
  getCanonicalCategoryBySlug,
} from "@/lib/constants/serviceTaxonomy";
import {
  getCategoryGroupBySlug,
  resolveVendorType,
} from "@/lib/constants/vendorClassification";
import { vendorMatchesSearch } from "@/lib/search/serviceSearch";
import type {
  CategoryRow,
  Database,
  ProductRow,
  PublicVendorViewRow,
  ServiceRow,
  VendorType,
} from "@/types/database";
import { isValidUuid } from "@/lib/validators/vendorAuth";
import { hasSupabasePublicEnv } from "./env";

export type PublicCategory = Pick<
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

export type PublicServiceItem = Pick<
  ServiceRow,
  | "id"
  | "vendor_id"
  | "category_id"
  | "title_en"
  | "title_kn"
  | "description"
  | "price_min"
  | "price_max"
  | "price_unit"
  | "photo_path"
  | "home_visit_available"
>;

export type PublicProductItem = Pick<
  ProductRow,
  | "id"
  | "vendor_id"
  | "category_id"
  | "title_en"
  | "title_kn"
  | "description"
  | "price"
  | "photo_path"
  | "is_available"
>;

export type PublicVendorCard = PublicVendorViewRow & {
  vendor_type: VendorType;
  category: PublicCategory | null;
  categories: PublicCategory[];
  services: PublicServiceItem[];
  products: PublicProductItem[];
};

export type PublicVendorDetail = PublicVendorViewRow & {
  vendor_type: VendorType;
  category: PublicCategory | null;
  categories: PublicCategory[];
  services: PublicServiceItem[];
  products: PublicProductItem[];
};

const BASE_PUBLIC_VENDOR_SELECT =
  "id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, verification_status, qr_slug, created_at";

const FULL_PUBLIC_VENDOR_SELECT =
  "id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, shop_photos, google_maps_url, latitude, longitude, verification_status, qr_slug, created_at";

function createAnonymousPublicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

function normalizePublicCategory(row: {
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
}): PublicCategory {
  const canonical = getCanonicalCategoryBySlug(row.slug);
  return {
    id: row.id,
    slug: row.slug,
    name_en: row.name_en,
    name_kn: row.name_kn,
    description_en: row.description_en,
    description_kn: row.description_kn,
    icon_name: row.icon_name || canonical?.icon_name || "wrench",
    category_group: getCategoryGroupBySlug(row.slug, row.category_group),
    subcategories: Array.isArray(row.subcategories)
      ? row.subcategories.map(String).filter(Boolean)
      : canonical?.subcategories_en ?? [],
    search_keywords: Array.isArray(row.search_keywords)
      ? row.search_keywords.map(String).filter(Boolean)
      : canonical?.search_keywords ?? [],
    sort_order: row.sort_order ?? canonical?.sort_order ?? 0,
  };
}

/**
 * Ensures all 14 canonical service categories remain discoverable cleanly
 * alongside any extra admin-defined categories in the database.
 */
function mergeDiscoveryCategories(dbCategories: PublicCategory[]): PublicCategory[] {
  const bySlug = new Map(dbCategories.map((c) => [c.slug, c]));
  const merged: PublicCategory[] = [];

  for (const spec of CANONICAL_SERVICE_CATEGORIES) {
    const existing = bySlug.get(spec.slug);
    if (existing) {
      merged.push(existing);
      bySlug.delete(spec.slug);
    } else {
      merged.push({
        id: `virtual-${spec.slug}`,
        slug: spec.slug,
        name_en: spec.name_en,
        name_kn: spec.name_kn,
        description_en: spec.description_en,
        description_kn: spec.description_kn,
        icon_name: spec.icon_name,
        category_group: getCategoryGroupBySlug(spec.slug),
        subcategories: spec.subcategories_en,
        search_keywords: spec.search_keywords,
        sort_order: spec.sort_order,
      });
    }
  }

  for (const extra of bySlug.values()) {
    merged.push(extra);
  }

  return merged.sort((a, b) => a.sort_order - b.sort_order);
}

export async function fetchPublicDirectoryData(filters?: {
  categorySlug?: string;
  locality?: string;
  query?: string;
}): Promise<{
  categories: PublicCategory[];
  vendors: PublicVendorCard[];
  error: boolean;
}> {
  if (!hasSupabasePublicEnv()) {
    return {
      categories: mergeDiscoveryCategories([]),
      vendors: [],
      error: false,
    };
  }

  const supabase = createAnonymousPublicClient();

  let dbCategories: PublicCategory[] = [];
  const catFullTry = await supabase
    .from("categories")
    .select(
      "id, slug, name_en, name_kn, description_en, description_kn, icon_name, subcategories, search_keywords, sort_order"
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (catFullTry.error?.code === "42703") {
    const catBaseTry = await supabase
      .from("categories")
      .select(
        "id, slug, name_en, name_kn, description_en, description_kn, sort_order"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (catBaseTry.error) {
      return { categories: [], vendors: [], error: true };
    }
    dbCategories = (catBaseTry.data ?? []).map(normalizePublicCategory);
  } else if (catFullTry.error) {
    return { categories: [], vendors: [], error: true };
  } else {
    dbCategories = (catFullTry.data ?? []).map(normalizePublicCategory);
  }

  const categories = mergeDiscoveryCategories(dbCategories);
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  let vendorsData: PublicVendorViewRow[] = [];
  let vendorQuery = supabase
    .from("public_vendors")
    .select(FULL_PUBLIC_VENDOR_SELECT)
    .eq("verification_status", "approved")
    .order("created_at", { ascending: false });

  const locality = filters?.locality?.trim();
  if (locality) {
    vendorQuery = vendorQuery.ilike("locality", `%${locality}%`);
  }

  const vFullTry = await vendorQuery;
  if (vFullTry.error?.code === "42703") {
    let baseQ = supabase
      .from("public_vendors")
      .select(BASE_PUBLIC_VENDOR_SELECT)
      .eq("verification_status", "approved")
      .order("created_at", { ascending: false });
    if (locality) {
      baseQ = baseQ.ilike("locality", `%${locality}%`);
    }
    const vBaseTry = await baseQ;
    if (vBaseTry.error) {
      return { categories, vendors: [], error: true };
    }
    vendorsData = (vBaseTry.data ?? []) as PublicVendorViewRow[];
  } else if (vFullTry.error) {
    return { categories, vendors: [], error: true };
  } else {
    vendorsData = (vFullTry.data ?? []) as PublicVendorViewRow[];
  }

  const vendorIds = vendorsData.map((v) => v.id);
  const servicesByVendor = new Map<string, PublicServiceItem[]>();
  const productsByVendor = new Map<string, PublicProductItem[]>();
  const categoriesByVendor = new Map<string, PublicCategory[]>();

  if (vendorIds.length > 0) {
    // Load services (fallback cleanly if new columns aren't migrated yet)
    const svcFull = await supabase
      .from("services")
      .select(
        "id, vendor_id, category_id, title_en, title_kn, description, price_min, price_max, price_unit, photo_path, home_visit_available"
      )
      .in("vendor_id", vendorIds)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    let svcRows: PublicServiceItem[] = [];
    if (svcFull.error?.code === "42703") {
      const svcBase = await supabase
        .from("services")
        .select(
          "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit"
        )
        .in("vendor_id", vendorIds)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      svcRows = (svcBase.data ?? []) as PublicServiceItem[];
    } else {
      svcRows = (svcFull.data ?? []) as PublicServiceItem[];
    }

    for (const s of svcRows) {
      const arr = servicesByVendor.get(s.vendor_id) ?? [];
      arr.push(s);
      servicesByVendor.set(s.vendor_id, arr);
    }

    // Load products (ignore cleanly if products table isn't migrated yet)
    const prodTry = await supabase
      .from("products")
      .select(
        "id, vendor_id, category_id, title_en, title_kn, description, price, photo_path, is_available"
      )
      .in("vendor_id", vendorIds)
      .eq("is_available", true)
      .order("sort_order", { ascending: true });

    if (!prodTry.error && prodTry.data) {
      for (const p of prodTry.data) {
        const arr = productsByVendor.get(p.vendor_id) ?? [];
        arr.push(p);
        productsByVendor.set(p.vendor_id, arr);
      }
    }

    // Load vendor_categories (ignore cleanly if join table isn't migrated yet)
    const vcTry = await supabase
      .from("vendor_categories")
      .select("vendor_id, category_id")
      .in("vendor_id", vendorIds);

    if (!vcTry.error && vcTry.data) {
      for (const vc of vcTry.data) {
        const cat = categoryById.get(vc.category_id);
        if (cat) {
          const arr = categoriesByVendor.get(vc.vendor_id) ?? [];
          if (!arr.some((x) => x.id === cat.id)) arr.push(cat);
          categoriesByVendor.set(vc.vendor_id, arr);
        }
      }
    }
  }

  let vendors: PublicVendorCard[] = vendorsData.map((v) => {
    const primaryCat = categoryById.get(v.category_id) ?? null;
    const assignedCats = categoriesByVendor.get(v.id) ?? [];
    if (primaryCat && !assignedCats.some((x) => x.id === primaryCat.id)) {
      assignedCats.unshift(primaryCat);
    }
    const vendorServices = servicesByVendor.get(v.id) ?? [];
    const vendorProducts = productsByVendor.get(v.id) ?? [];
    const vendorType = resolveVendorType({
      explicitVendorType: v.vendor_type,
      primaryCategorySlug: primaryCat?.slug,
      productsCount: vendorProducts.length,
      servicesCount: vendorServices.length,
    });

    return {
      ...v,
      vendor_type: vendorType,
      shop_photos:
        Array.isArray(v.shop_photos) && v.shop_photos.length > 0
          ? v.shop_photos
          : v.photo_path
            ? [v.photo_path]
            : [],
      google_maps_url: v.google_maps_url ?? "",
      latitude: v.latitude ?? null,
      longitude: v.longitude ?? null,
      category: primaryCat,
      categories: assignedCats,
      services: vendorServices,
      products: vendorProducts,
    };
  });

  // Category filter (supports primary category, secondary categories, item categories, or virtual canonical matching)
  const slug = filters?.categorySlug?.trim().toLowerCase();
  if (slug) {
    const matchedCat = categories.find((c) => c.slug === slug);
    if (!matchedCat) {
      return { categories, vendors: [], error: false };
    }

    vendors = vendors.filter((v) => {
      const hasAssignedCat = v.categories.some((c) => c.slug === slug);
      const hasServiceCat = v.services.some((s) => s.category_id === matchedCat.id);
      const hasProductCat = v.products.some((p) => p.category_id === matchedCat.id);
      if (hasAssignedCat || hasServiceCat || hasProductCat) {
        return true;
      }
      // If category is a virtual pre-migration canonical category, match via keywords/subcategories
      if (matchedCat.id.startsWith("virtual-")) {
        return vendorMatchesSearch(v, matchedCat.name_en);
      }
      return false;
    });
  }

  const q = filters?.query?.trim();
  if (q) {
    vendors = vendors.filter((v) => vendorMatchesSearch(v, q));
  }

  return { categories, vendors, error: false };
}

export async function fetchPublicVendorByIdOrSlug(
  idOrSlug: string
): Promise<PublicVendorDetail | null> {
  if (!hasSupabasePublicEnv()) {
    return null;
  }

  const clean = idOrSlug.trim();
  if (!clean) return null;

  const supabase = createAnonymousPublicClient();

  let vendorQuery = supabase
    .from("public_vendors")
    .select(FULL_PUBLIC_VENDOR_SELECT)
    .eq("verification_status", "approved");

  vendorQuery = isValidUuid(clean)
    ? vendorQuery.eq("id", clean)
    : vendorQuery.eq("qr_slug", clean);

  let vendor: PublicVendorViewRow | null = null;
  const fullVendorTry = await vendorQuery.maybeSingle();

  if (fullVendorTry.error?.code === "42703") {
    let baseQ = supabase
      .from("public_vendors")
      .select(BASE_PUBLIC_VENDOR_SELECT)
      .eq("verification_status", "approved");
    baseQ = isValidUuid(clean) ? baseQ.eq("id", clean) : baseQ.eq("qr_slug", clean);
    const baseTry = await baseQ.maybeSingle();
    if (baseTry.error || !baseTry.data) return null;
    vendor = baseTry.data as PublicVendorViewRow;
  } else if (fullVendorTry.error || !fullVendorTry.data) {
    return null;
  } else {
    vendor = fullVendorTry.data as PublicVendorViewRow;
  }

  const [allCats, vcTry, svcFull, prodTry] = await Promise.all([
    supabase
      .from("categories")
      .select(
        "id, slug, name_en, name_kn, description_en, description_kn, sort_order"
      )
      .eq("is_active", true),
    supabase
      .from("vendor_categories")
      .select("category_id")
      .eq("vendor_id", vendor.id),
    supabase
      .from("services")
      .select(
        "id, vendor_id, category_id, title_en, title_kn, description, price_min, price_max, price_unit, photo_path, home_visit_available"
      )
      .eq("vendor_id", vendor.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, vendor_id, category_id, title_en, title_kn, description, price, photo_path, is_available"
      )
      .eq("vendor_id", vendor.id)
      .eq("is_available", true)
      .order("sort_order", { ascending: true }),
  ]);

  const catList = (allCats.data ?? []).map(normalizePublicCategory);
  const catById = new Map(catList.map((c) => [c.id, c]));
  const primaryCat = catById.get(vendor.category_id) ?? null;

  const assignedCats: PublicCategory[] = [];
  if (primaryCat) assignedCats.push(primaryCat);
  if (!vcTry.error && vcTry.data) {
    for (const row of vcTry.data) {
      const cat = catById.get(row.category_id);
      if (cat && !assignedCats.some((x) => x.id === cat.id)) {
        assignedCats.push(cat);
      }
    }
  }

  let services: PublicServiceItem[] = [];
  if (svcFull.error?.code === "42703") {
    const svcBase = await supabase
      .from("services")
      .select(
        "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit"
      )
      .eq("vendor_id", vendor.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    services = (svcBase.data ?? []) as PublicServiceItem[];
  } else {
    services = (svcFull.data ?? []) as PublicServiceItem[];
  }

  const products: PublicProductItem[] =
    !prodTry.error && prodTry.data ? prodTry.data : [];

  const vendorType = resolveVendorType({
    explicitVendorType: vendor.vendor_type,
    primaryCategorySlug: primaryCat?.slug,
    productsCount: products.length,
    servicesCount: services.length,
  });

  return {
    ...vendor,
    vendor_type: vendorType,
    shop_photos:
      Array.isArray(vendor.shop_photos) && vendor.shop_photos.length > 0
        ? vendor.shop_photos
        : vendor.photo_path
          ? [vendor.photo_path]
          : [],
    google_maps_url: vendor.google_maps_url ?? "",
    latitude: vendor.latitude ?? null,
    longitude: vendor.longitude ?? null,
    category: primaryCat,
    categories: assignedCats,
    services,
    products,
  };
}
