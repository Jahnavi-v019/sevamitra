import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";
import { isValidUuid } from "@/lib/validators/vendorAuth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 400 });
  }

  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  let body: { isActive?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  if (typeof body.isActive !== "boolean") {
    return NextResponse.json({ errorCode: "validation" }, { status: 400 });
  }

  if (id === guard.adminUser.id) {
    return NextResponse.json({ errorCode: "cannotEditSelf" }, { status: 400 });
  }

  const { data: targetUser, error: lookupError } = await guard.supabase
    .from("users")
    .select("id, role")
    .eq("id", id)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }
  if (!targetUser) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
  }
  if (targetUser.role === "admin") {
    return NextResponse.json({ errorCode: "forbidden" }, { status: 403 });
  }

  const { data: updated, error: updateError } = await guard.supabase
    .from("users")
    .update({ is_active: body.isActive })
    .eq("id", id)
    .select("id, email, full_name, role, is_active, updated_at")
    .maybeSingle();

  if (updateError || !updated) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ user: updated });
}
