import { NextResponse, type NextRequest } from "next/server";
import { deleteVendorRecord } from "@/lib/supabase/adminData";
import { requireAdmin } from "@/lib/supabase/requireAdmin";
import { isValidUuid } from "@/lib/validators/vendorAuth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ errorCode: "invalidVendorId" }, { status: 400 });
  }

  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  let note = "";
  try {
    const body = (await request.json()) as { note?: string };
    note = String(body?.note ?? "").trim().slice(0, 500);
  } catch {
    // Optional body for DELETE
  }

  const result = await deleteVendorRecord({
    supabase: guard.supabase,
    adminId: guard.adminUser.id,
    vendorId: id,
    note,
  });

  if (!result.ok) {
    return NextResponse.json(
      { errorCode: result.errorCode ?? "generic" },
      { status: result.status }
    );
  }

  return NextResponse.json({
    deletedId: id,
    softDeleted: result.softDeleted,
    migrationRequired: Boolean(result.migrationRequired),
  });
}
