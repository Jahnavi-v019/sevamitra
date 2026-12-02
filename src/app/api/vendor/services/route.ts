import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  validateVendorServiceInput,
  type VendorServiceInput,
} from "@/lib/validators/vendorServices";

const SERVICE_SELECT =
  "id, vendor_id, title_en, title_kn, description, price_min, price_max, price_unit, is_active, sort_order, created_at, updated_at";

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

  const { data: services, error: servicesErr } = await supabase
    .from("services")
    .select(SERVICE_SELECT)
    .eq("vendor_id", vendor.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (servicesErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ services: services ?? [] });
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

  const { data: createdService, error: insertErr } = await supabase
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
    .select(SERVICE_SELECT)
    .single();

  if (insertErr || !createdService) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ service: createdService }, { status: 201 });
}
