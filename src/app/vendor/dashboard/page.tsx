import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  VendorDashboardView,
  type SafeVendorInfo,
} from "@/components/vendor/VendorDashboardView";
import { getActiveCategories } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/server";
import type { ProductRow, ServiceRow } from "@/types/database";

const BASE_VENDOR_SELECT =
  "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, verification_proof_path, verification_status, rejection_reason, qr_slug";

const FULL_VENDOR_SELECT =
  "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, shop_photos, google_maps_url, latitude, longitude, verification_proof_path, verification_status, rejection_reason, qr_slug";

async function DashboardLoader() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const [{ data: userProfile }, categories] = await Promise.all([
    supabase
      .from("users")
      .select("id, email, full_name, phone, role, preferred_language")
      .eq("id", user.id)
      .maybeSingle(),
    getActiveCategories(),
  ]);

  if (userProfile?.role === "admin") {
    redirect("/admin");
  }

  let vendorProfile: SafeVendorInfo | null = null;
  let migrationRequired = false;

  const fullVendorTry = await supabase
    .from("vendors")
    .select(FULL_VENDOR_SELECT)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fullVendorTry.error?.code === "42703") {
    migrationRequired = true;
    const baseVendorTry = await supabase
      .from("vendors")
      .select(BASE_VENDOR_SELECT)
      .eq("user_id", user.id)
      .maybeSingle();

    if (baseVendorTry.data) {
      vendorProfile = {
        ...baseVendorTry.data,
        shop_photos: baseVendorTry.data.photo_path
          ? [baseVendorTry.data.photo_path]
          : [],
        google_maps_url: "",
        latitude: null,
        longitude: null,
      };
    }
  } else if (fullVendorTry.data) {
    const raw = fullVendorTry.data;
    vendorProfile = {
      ...raw,
      shop_photos:
        Array.isArray(raw.shop_photos) && raw.shop_photos.length > 0
          ? raw.shop_photos
          : raw.photo_path
            ? [raw.photo_path]
            : [],
      google_maps_url: raw.google_maps_url ?? "",
      latitude: raw.latitude ?? null,
      longitude: raw.longitude ?? null,
    };
  }

  let vendorServices: ServiceRow[] = [];
  let vendorProducts: ProductRow[] = [];
  let extraCategoryIds: string[] = vendorProfile ? [vendorProfile.category_id] : [];

  if (vendorProfile?.id) {
    const [svcFull, prodTry, vcTry] = await Promise.all([
      supabase
        .from("services")
        .select(
          "id, vendor_id, category_id, title_en, title_kn, description, price_min, price_max, price_unit, photo_path, home_visit_available, is_active, sort_order, created_at, updated_at"
        )
        .eq("vendor_id", vendorProfile.id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("products")
        .select(
          "id, vendor_id, category_id, title_en, title_kn, description, price, photo_path, is_available, sort_order, created_at, updated_at"
        )
        .eq("vendor_id", vendorProfile.id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("vendor_categories")
        .select("category_id")
        .eq("vendor_id", vendorProfile.id),
    ]);

    if (svcFull.error?.code === "42703") {
      migrationRequired = true;
      const svcBase = await supabase
        .from("services")
        .select(
          "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit, is_active, sort_order, created_at, updated_at"
        )
        .eq("vendor_id", vendorProfile.id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      vendorServices = (svcBase.data ?? []) as ServiceRow[];
    } else {
      vendorServices = (svcFull.data ?? []) as ServiceRow[];
    }

    if (prodTry.error?.code === "42P01") {
      migrationRequired = true;
    } else if (prodTry.data) {
      vendorProducts = prodTry.data;
    }

    if (vcTry.error?.code === "42P01") {
      migrationRequired = true;
    } else if (vcTry.data && vcTry.data.length > 0) {
      extraCategoryIds = Array.from(
        new Set([
          vendorProfile.category_id,
          ...vcTry.data.map((r) => r.category_id),
        ])
      );
    }
  }

  const safeUser = userProfile ?? {
    id: user.id,
    email: user.email ?? "",
    full_name:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : "Vendor",
    phone:
      typeof user.user_metadata?.phone === "string"
        ? user.user_metadata.phone
        : null,
    role: "vendor" as const,
    preferred_language: "en" as const,
  };

  return (
    <VendorDashboardView
      user={safeUser}
      initialVendor={vendorProfile}
      initialExtraCategoryIds={extraCategoryIds}
      initialServices={vendorServices}
      initialProducts={vendorProducts}
      categories={categories}
      initialMigrationRequired={migrationRequired}
    />
  );
}

export default function VendorDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
