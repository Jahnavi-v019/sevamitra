import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminAccessDeniedView } from "@/components/admin/AdminAccessDeniedView";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";
import {
  fetchAdminUsersData,
  fetchAdminVendorsData,
} from "@/lib/supabase/adminData";
import { getActiveCategories } from "@/lib/supabase/categories";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

async function AdminDashboardLoader() {
  const guard = await requireAdmin();

  if (!guard.ok) {
    if (guard.status === 401) {
      redirect("/admin/login");
    }
    // Authenticated non-admin (vendor or normal user) gets explicit Access Denied
    // without touching their existing session cookie.
    return <AdminAccessDeniedView />;
  }

  const [vendorData, userData, categories] = await Promise.all([
    fetchAdminVendorsData(guard.supabase),
    fetchAdminUsersData(guard.supabase),
    getActiveCategories(),
  ]);

  return (
    <AdminDashboardView
      adminUser={guard.adminUser}
      initialVendors={vendorData.vendors}
      initialUsers={userData.users}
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
