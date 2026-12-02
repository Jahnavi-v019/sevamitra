import { redirect } from "next/navigation";
import { Suspense } from "react";
import { VendorDashboardView } from "@/components/vendor/VendorDashboardView";
import { getActiveCategories } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/server";
import type { ServiceRow } from "@/types/database";

async function DashboardLoader() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const [{ data: userProfile }, { data: vendorProfile }, categories] =
    await Promise.all([
      supabase
        .from("users")
        .select("id, email, full_name, phone, role, preferred_language")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("vendors")
        .select(
          "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, verification_status, rejection_reason, qr_slug"
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      getActiveCategories(),
    ]);

  if (userProfile?.role === "admin") {
    redirect("/admin");
  }

  let vendorServices: ServiceRow[] = [];
  if (vendorProfile?.id) {
    const { data: serviceRows } = await supabase
      .from("services")
      .select(
        "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit, is_active, sort_order, created_at, updated_at"
      )
      .eq("vendor_id", vendorProfile.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    vendorServices = serviceRows ?? [];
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
      initialVendor={vendorProfile ?? null}
      initialServices={vendorServices}
      categories={categories}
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
