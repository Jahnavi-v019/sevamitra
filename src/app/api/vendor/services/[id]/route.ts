import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validators/vendorAuth";
import {
  validateVendorServiceInput,
  type VendorServiceInput,
} from "@/lib/validators/vendorServices";

const BASE_SERVICE_SELECT =
  "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit, is_active, sort_order, created_at, updated_at";

const FULL_SERVICE_SELECT =
  "id, vendor_id, category_id, title_en, title_kn, description, price_min, price_max, price_unit, photo_path, home_visit_available, is_active, sort_order, created_at, updated_at";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function isMissingColumn(err: { code?: string; message?: string } | null) {
  if (!err) return false;
  const msg = (err.message ?? "").toLowerCase();
  return (
    err.code === "42703" ||
    msg.includes("home_visit_available") ||
    msg.includes("photo_path") ||
    msg.includes("category_id")
  );
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ errorCode: "unauthorized" }, { status: 401 });
  }

  const { data: vendor, error: vendorErr } = await supabase
    .from("vendors")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (vendorErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  if (!vendor) {
    return NextResponse.json({ errorCode: "forbidden" }, { status: 403 });
  }

  let body: Partial<VendorServiceInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const { fieldErrors, sanitized } = validateVendorServiceInput(body);
  if (!sanitized || Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { errorCode: "validation", fieldErrors },
      { status: 400 }
    );
  }

  const fullUpdate = await supabase
    .from("services")
    .update({
      category_id: sanitized.categoryId,
      title_en: sanitized.titleEn,
      title_kn: sanitized.titleKn,
      description: sanitized.description,
      price_min: sanitized.priceMin,
      price_max: sanitized.priceMax,
      price_unit: sanitized.priceUnit,
      photo_path: sanitized.photoPath,
      home_visit_available: sanitized.homeVisitAvailable,
      is_active: sanitized.isActive,
    })
    .eq("id", id)
    .eq("vendor_id", vendor.id)
    .select(FULL_SERVICE_SELECT)
    .maybeSingle();

  if (fullUpdate.error && isMissingColumn(fullUpdate.error)) {
    const baseUpdate = await supabase
      .from("services")
      .update({
        title_en: sanitized.titleEn,
        title_kn: sanitized.titleKn,
        description: sanitized.description,
        price_min: sanitized.priceMin,
        price_max: sanitized.priceMax,
        price_unit: sanitized.priceUnit,
        is_active: sanitized.isActive,
      })
      .eq("id", id)
      .eq("vendor_id", vendor.id)
      .select(BASE_SERVICE_SELECT)
      .maybeSingle();

    if (baseUpdate.error) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    if (!baseUpdate.data) {
      return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
    }
    return NextResponse.json({
      service: baseUpdate.data,
      migrationRequired: true,
    });
  }

  if (fullUpdate.error) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  if (!fullUpdate.data) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
  }

  return NextResponse.json({ service: fullUpdate.data });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ errorCode: "unauthorized" }, { status: 401 });
  }

  const { data: vendor, error: vendorErr } = await supabase
    .from("vendors")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (vendorErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  if (!vendor) {
    return NextResponse.json({ errorCode: "forbidden" }, { status: 403 });
  }

  const { data: deletedRows, error: deleteErr } = await supabase
    .from("services")
    .delete()
    .eq("id", id)
    .eq("vendor_id", vendor.id)
    .select("id");

  if (deleteErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  if (!deletedRows || deletedRows.length === 0) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
  }

  return NextResponse.json({ deletedId: id });
}
