import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  validateVendorServiceInput,
  type VendorServiceInput,
} from "@/lib/validators/vendorServices";

const BASE_SERVICE_SELECT =
  "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit, is_active, sort_order, created_at, updated_at";

const FULL_SERVICE_SELECT =
  "id, vendor_id, category_id, title_en, title_kn, description, price_min, price_max, price_unit, photo_path, home_visit_available, is_active, sort_order, created_at, updated_at";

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

export async function GET() {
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
    return NextResponse.json({ services: [] });
  }

  const fullTry = await supabase
    .from("services")
    .select(FULL_SERVICE_SELECT)
    .eq("vendor_id", vendor.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (fullTry.error && isMissingColumn(fullTry.error)) {
    const baseTry = await supabase
      .from("services")
      .select(BASE_SERVICE_SELECT)
      .eq("vendor_id", vendor.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (baseTry.error) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    return NextResponse.json({ services: baseTry.data ?? [] });
  }

  if (fullTry.error) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ services: fullTry.data ?? [] });
}

export async function POST(request: NextRequest) {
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
    return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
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

  const fullInsert = await supabase
    .from("services")
    .insert({
      vendor_id: vendor.id,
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
      sort_order: 0,
    })
    .select(FULL_SERVICE_SELECT)
    .single();

  if (fullInsert.error && isMissingColumn(fullInsert.error)) {
    const baseInsert = await supabase
      .from("services")
      .insert({
        vendor_id: vendor.id,
        title_en: sanitized.titleEn,
        title_kn: sanitized.titleKn,
        description: sanitized.description,
        price_min: sanitized.priceMin,
        price_max: sanitized.priceMax,
        price_unit: sanitized.priceUnit,
        is_active: sanitized.isActive,
        sort_order: 0,
      })
      .select(BASE_SERVICE_SELECT)
      .single();

    if (baseInsert.error || !baseInsert.data) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    return NextResponse.json(
      { service: baseInsert.data, migrationRequired: true },
      { status: 201 }
    );
  }

  if (fullInsert.error || !fullInsert.data) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ service: fullInsert.data }, { status: 201 });
}
