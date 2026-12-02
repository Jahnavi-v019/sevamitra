import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type {
  CategoryRow,
  Database,
  PublicVendorViewRow,
  ServiceRow,
} from "@/types/database";
import { isValidUuid } from "@/lib/validators/vendorAuth";
import { hasSupabasePublicEnv } from "./env";

export type PublicCategory = Pick<
  CategoryRow,
  "id" | "slug" | "name_en" | "name_kn" | "description_en" | "description_kn"
>;

export type PublicServiceItem = Pick<
  ServiceRow,
  | "id"
  | "vendor_id"
  | "title_en"
  | "title_kn"
  | "description"
  | "price_min"
  | "price_max"
  | "price_unit"
>;

export type PublicVendorCard = PublicVendorViewRow & {
  category: PublicCategory | null;
};

export type PublicVendorDetail = PublicVendorViewRow & {
  category: PublicCategory | null;
  services: PublicServiceItem[];
};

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
    return { categories: [], vendors: [], error: false };
  }

  const supabase = createAnonymousPublicClient();

  const { data: categoriesData, error: catError } = await supabase
    .from("categories")
    .select("id, slug, name_en, name_kn, description_en, description_kn")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (catError) {
    return { categories: [], vendors: [], error: true };
  }

  const categories = categoriesData ?? [];
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  let vendorQuery = supabase
    .from("public_vendors")
    .select(
      "id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, verification_status, qr_slug, created_at"
    )
    .eq("verification_status", "approved")
    .order("created_at", { ascending: false });

  const slug = filters?.categorySlug?.trim().toLowerCase();
  if (slug) {
    const matchedCategory = categories.find((c) => c.slug === slug);
    if (matchedCategory) {
      vendorQuery = vendorQuery.eq("category_id", matchedCategory.id);
    } else {
      return { categories, vendors: [], error: false };
    }
  }

  const locality = filters?.locality?.trim();
  if (locality) {
    vendorQuery = vendorQuery.ilike("locality", `%${locality}%`);
  }

  const { data: vendorsData, error: vendorError } = await vendorQuery;

  if (vendorError) {
    return { categories, vendors: [], error: true };
  }

  let vendors: PublicVendorCard[] = (vendorsData ?? []).map((v) => ({
    ...v,
    category: categoryById.get(v.category_id) ?? null,
  }));

  const q = filters?.query?.trim().toLowerCase();
  if (q) {
    vendors = vendors.filter(
      (v) =>
        v.business_name.toLowerCase().includes(q) ||
        v.owner_name.toLowerCase().includes(q) ||
        v.locality.toLowerCase().includes(q) ||
        v.bio_en.toLowerCase().includes(q) ||
        v.bio_kn.toLowerCase().includes(q)
    );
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
    .select(
      "id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, verification_status, qr_slug, created_at"
    )
    .eq("verification_status", "approved");

  vendorQuery = isValidUuid(clean)
    ? vendorQuery.eq("id", clean)
    : vendorQuery.eq("qr_slug", clean);

  const { data: vendor, error: vendorError } = await vendorQuery.maybeSingle();

  if (vendorError || !vendor) {
    return null;
  }

  const [{ data: category }, { data: services }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, slug, name_en, name_kn, description_en, description_kn")
      .eq("id", vendor.category_id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("services")
      .select(
        "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit"
      )
      .eq("vendor_id", vendor.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  return {
    ...vendor,
    category: category ?? null,
    services: services ?? [],
  };
}
