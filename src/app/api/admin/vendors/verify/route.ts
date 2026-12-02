import { NextResponse, type NextRequest } from "next/server";
import { verifyVendorRecord } from "@/lib/supabase/adminData";
import { requireAdmin } from "@/lib/supabase/requireAdmin";
import {
  validateAdminVerifyInput,
  type AdminVerifyInput,
} from "@/lib/validators/adminVerify";

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  let body: Partial<AdminVerifyInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const validation = validateAdminVerifyInput(body);
  if (!validation.valid || !validation.sanitized) {
    return NextResponse.json(
      { errorCode: validation.errorKey ?? "generic" },
      { status: 400 }
    );
  }

  const result = await verifyVendorRecord({
    supabase: guard.supabase,
    adminId: guard.adminUser.id,
    input: validation.sanitized,
  });

  if (!result.ok) {
    return NextResponse.json(
      { errorCode: result.errorCode ?? "generic" },
      { status: result.status }
    );
  }

  return NextResponse.json({
    vendor: result.vendor,
    migrationRequired: Boolean(result.migrationRequired),
  });
}
