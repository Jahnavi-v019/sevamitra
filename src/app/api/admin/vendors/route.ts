import { NextResponse } from "next/server";
import { fetchAdminVendorsData } from "@/lib/supabase/adminData";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  const result = await fetchAdminVendorsData(guard.supabase);
  if (result.error) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({
    vendors: result.vendors,
    counts: result.counts,
    migrationRequired: result.migrationRequired,
  });
}
