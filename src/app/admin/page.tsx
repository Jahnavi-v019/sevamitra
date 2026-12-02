import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";
import { fetchAdminVendorsData } from "@/lib/supabase/adminData";
import { getActiveCategories } from "@/lib/supabase/categories";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

async function AdminDashboardLoader() {
  const guard = await requireAdmin();

  if (!guard.ok) {
    if (guard.status === 401) {
      redirect("/admin/login");
    }
    // Authenticated non-admin (e.g., vendor) must never access /admin
    redirect("/vendor/dashboard");
  }

  const [vendorData, categories] = await Promise.all([
    fetchAdminVendorsData(guard.supabase),
    getActiveCategories(),
  ]);

  return (
    <AdminDashboardView
      adminUser={guard.adminUser}
      initialVendors={vendorData.vendors}
      categories={categories}
      initialMigrationRequired={vendorData.migrationRequired}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <AdminDashboardLoader />
    </Suspense>
  );
}
