import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  generateQrSlug,
  normalizeIndianPhone,
  validateVendorProfileUpdate,
  type VendorProfileUpdateInput,
} from "@/lib/validators/vendorAuth";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ errorCode: "unauthorized" }, { status: 401 });
  }

  const [{ data: userProfile }, { data: vendorProfile, error: vendorErr }] =
    await Promise.all([
      supabase
        .from("users")
        .select("id, email, full_name, phone, role, preferred_language, is_active")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("vendors")
        .select(
          "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, verification_status, rejection_reason, qr_slug, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  if (vendorErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({
    user: userProfile,
    vendor: vendorProfile,
  });
}

export async function PUT(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ errorCode: "unauthorized" }, { status: 401 });
  }

  let body: Partial<VendorProfileUpdateInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const sanitized: VendorProfileUpdateInput = {
    ownerName: String(body.ownerName ?? "").trim(),
    businessName: String(body.businessName ?? "").trim(),
    phone: normalizeIndianPhone(String(body.phone ?? "")),
    whatsappNumber: body.whatsappNumber
      ? normalizeIndianPhone(String(body.whatsappNumber))
      : "",
    locality: String(body.locality ?? "").trim(),
    address: String(body.address ?? "").trim(),
    city: String(body.city ?? "Bengaluru").trim() || "Bengaluru",
    categoryId: String(body.categoryId ?? "").trim(),
    workingHours: String(body.workingHours ?? "").trim(),
    availabilityStatus:
      body.availabilityStatus === "busy" || body.availabilityStatus === "offline"
        ? body.availabilityStatus
        : "available",
    bioEn: String(body.bioEn ?? "").trim(),
    bioKn: String(body.bioKn ?? "").trim(),
  };

  const fieldErrors = validateVendorProfileUpdate(sanitized);
  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { errorCode: "validation", fieldErrors },
      { status: 400 }
    );
  }

  // Ensure chosen category exists and is active
  const { data: categoryRow } = await supabase
    .from("categories")
    .select("id")
    .eq("id", sanitized.categoryId)
    .eq("is_active", true)
    .maybeSingle();

  if (!categoryRow) {
    return NextResponse.json(
      { errorCode: "validation", fieldErrors: { categoryId: "selectCategory" } },
      { status: 400 }
    );
  }

  // Check if vendor profile exists for this authenticated user
  const { data: existingVendor } = await supabase
    .from("vendors")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  // Keep public.users name and phone synced (never touching role or is_active)
  await supabase
    .from("users")
    .update({
      full_name: sanitized.ownerName,
      phone: sanitized.phone,
    })
    .eq("id", user.id);

  if (existingVendor) {
    const { data: updated, error: updateErr } = await supabase
      .from("vendors")
      .update({
        category_id: sanitized.categoryId,
        business_name: sanitized.businessName,
        owner_name: sanitized.ownerName,
        phone: sanitized.phone,
        whatsapp_number: sanitized.whatsappNumber || null,
        locality: sanitized.locality,
        address: sanitized.address,
        city: sanitized.city,
        working_hours: sanitized.workingHours,
        availability_status: sanitized.availabilityStatus,
        bio_en: sanitized.bioEn,
        bio_kn: sanitized.bioKn,
      })
      .eq("user_id", user.id)
      .select(
        "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, verification_status, rejection_reason, qr_slug, created_at, updated_at"
      )
      .single();

    if (updateErr) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }

    return NextResponse.json({ vendor: updated });
  }

  // Fallback creation if user confirmed email without initial vendor row
  const { data: created, error: insertErr } = await supabase
    .from("vendors")
    .insert({
      user_id: user.id,
      category_id: sanitized.categoryId,
      business_name: sanitized.businessName,
      owner_name: sanitized.ownerName,
      phone: sanitized.phone,
      whatsapp_number: sanitized.whatsappNumber || null,
      locality: sanitized.locality,
      address: sanitized.address,
      city: sanitized.city,
      working_hours: sanitized.workingHours,
      availability_status: sanitized.availabilityStatus,
      bio_en: sanitized.bioEn,
      bio_kn: sanitized.bioKn,
      photo_path: null,
      verification_proof_path: null,
      qr_slug: generateQrSlug(sanitized.businessName, user.id),
    })
    .select(
      "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, verification_status, rejection_reason, qr_slug, created_at, updated_at"
    )
    .single();

  if (insertErr) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ vendor: created }, { status: 201 });
}
