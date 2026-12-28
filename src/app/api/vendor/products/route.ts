import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  validateVendorProductInput,
  type VendorProductInput,
} from "@/lib/validators/vendorServices";

const PRODUCT_SELECT =
  "id, vendor_id, category_id, title_en, title_kn, description, price, photo_path, is_available, sort_order, created_at, updated_at";

function isMissingProductsTable(err: { code?: string; message?: string } | null) {
  if (!err) return false;
  return err.code === "42P01" || (err.message ?? "").toLowerCase().includes("products");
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
    return NextResponse.json({ products: [] });
  }

  const { data: products, error: prodErr } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("vendor_id", vendor.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (prodErr && isMissingProductsTable(prodErr)) {
    return NextResponse.json({ products: [], migrationRequired: true });
  }

  if (prodErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ products: products ?? [] });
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

  let body: Partial<VendorProductInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const { fieldErrors, sanitized } = validateVendorProductInput(body);
  if (!sanitized || Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { errorCode: "validation", fieldErrors },
      { status: 400 }
    );
  }

  const { data: created, error: insertErr } = await supabase
    .from("products")
    .insert({
      vendor_id: vendor.id,
      category_id: sanitized.categoryId,
      title_en: sanitized.titleEn,
      title_kn: sanitized.titleKn,
      description: sanitized.description,
      price: sanitized.price,
      photo_path: sanitized.photoPath,
      is_available: sanitized.isAvailable,
      sort_order: 0,
    })
    .select(PRODUCT_SELECT)
    .single();

  if (insertErr && isMissingProductsTable(insertErr)) {
    return NextResponse.json(
      { errorCode: "migrationRequired" },
      { status: 503 }
    );
  }

  if (insertErr || !created) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ product: created }, { status: 201 });
}
