import { NextResponse, type NextRequest } from "next/server";
import { extractCoordinatesFromMapsUrl } from "@/lib/search/serviceSearch";
import { createClient } from "@/lib/supabase/server";
import {
  generateQrSlug,
  isValidUuid,
  normalizeIndianPhone,
  validateVendorProfileUpdate,
  type VendorProfileUpdateInput,
} from "@/lib/validators/vendorAuth";
import type { VendorAvailabilityStatus, VendorType } from "@/types/database";

const BASE_PROFILE_SELECT =
  "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, verification_proof_path, verification_status, rejection_reason, qr_slug, created_at, updated_at";

const FULL_PROFILE_SELECT =
  "id, user_id, category_id, business_name, owner_name, bio_en, bio_kn, locality, address, city, phone, whatsapp_number, working_hours, availability_status, photo_path, shop_photos, google_maps_url, latitude, longitude, verification_proof_path, verification_status, rejection_reason, qr_slug, created_at, updated_at";

const VALID_AVAILABILITY = new Set<VendorAvailabilityStatus>([
  "available",
  "busy",
  "offline",
  "unavailable",
  "home_visits",
  "shop_only",
]);

function normalizeAvailability(raw: unknown): VendorAvailabilityStatus {
  const val = String(raw ?? "available") as VendorAvailabilityStatus;
  return VALID_AVAILABILITY.has(val) ? val : "available";
}

function legacyFallbackAvailability(
  status: VendorAvailabilityStatus
): "available" | "busy" | "offline" {
  if (status === "unavailable" || status === "offline") return "offline";
  if (status === "busy") return "busy";
  return "available";
}

function sanitizePhotoArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => String(item ?? "").trim())
    .filter((item) => item.length > 0 && item.length <= 300)
    .slice(0, 6);
}

function isMissingColumnOrTable(err: { code?: string; message?: string } | null) {
  if (!err) return false;
  const msg = (err.message ?? "").toLowerCase();
  return (
    err.code === "42703" ||
    err.code === "42P01" ||
    err.code === "23514" ||
    msg.includes("shop_photos") ||
    msg.includes("google_maps_url") ||
    msg.includes("vendor_categories") ||
    msg.includes("vendors_availability_status_check")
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

  const { data: userProfile } = await supabase
    .from("users")
    .select("id, email, full_name, phone, role, preferred_language, is_active")
    .eq("id", user.id)
    .maybeSingle();

  let vendorProfile = null;
  const fullTry = await supabase
    .from("vendors")
    .select(FULL_PROFILE_SELECT)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fullTry.error && isMissingColumnOrTable(fullTry.error)) {
    const baseTry = await supabase
      .from("vendors")
      .select(BASE_PROFILE_SELECT)
      .eq("user_id", user.id)
      .maybeSingle();
    if (baseTry.error) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    vendorProfile = baseTry.data;
  } else if (fullTry.error) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  } else {
    vendorProfile = fullTry.data;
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

  const googleMapsUrl = String(body.googleMapsUrl ?? "").trim();
  const extractedCoords = extractCoordinatesFromMapsUrl(googleMapsUrl);
  const rawLat =
    typeof body.latitude === "number" && Number.isFinite(body.latitude)
      ? body.latitude
      : extractedCoords.latitude;
  const rawLng =
    typeof body.longitude === "number" && Number.isFinite(body.longitude)
      ? body.longitude
      : extractedCoords.longitude;

  const shopPhotos = sanitizePhotoArray(body.shopPhotos);
  const verificationProofPath = body.verificationProofPath
    ? String(body.verificationProofPath).trim().slice(0, 300)
    : null;

  const extraCategoryIds = Array.isArray(body.extraCategoryIds)
    ? body.extraCategoryIds.filter((id) => isValidUuid(String(id)))
    : [];

  const vendorType =
    body.vendorType === "service_provider" || body.vendorType === "street_vendor"
      ? body.vendorType
      : undefined;

  const sanitized: VendorProfileUpdateInput = {
    vendorType,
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
    extraCategoryIds,
    workingHours: String(body.workingHours ?? "").trim(),
    availabilityStatus: normalizeAvailability(body.availabilityStatus),
    googleMapsUrl,
    latitude: rawLat,
    longitude: rawLng,
    shopPhotos,
    verificationProofPath,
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

  // Ensure chosen primary category exists and is active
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

  const { data: existingVendor } = await supabase
    .from("vendors")
    .select("id, photo_path, verification_proof_path")
    .eq("user_id", user.id)
    .maybeSingle();

  await supabase
    .from("users")
    .update({
      full_name: sanitized.ownerName,
      phone: sanitized.phone,
    })
    .eq("id", user.id);

  const coverPhoto =
    shopPhotos.length > 0
      ? shopPhotos[0]
      : (existingVendor?.photo_path ?? null);

  let migrationRequired = false;

  if (existingVendor) {
    const fullUpdate = await supabase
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
        photo_path: coverPhoto,
        shop_photos: shopPhotos,
        google_maps_url: sanitized.googleMapsUrl ?? "",
        latitude: sanitized.latitude ?? null,
        longitude: sanitized.longitude ?? null,
        verification_proof_path:
          verificationProofPath ?? existingVendor.verification_proof_path ?? null,
        bio_en: sanitized.bioEn,
        bio_kn: sanitized.bioKn,
      })
      .eq("user_id", user.id)
      .select(FULL_PROFILE_SELECT)
      .single();

    let savedVendor:
      | (NonNullable<typeof fullUpdate.data> & { vendor_type?: VendorType })
      | null = fullUpdate.data;

    if (fullUpdate.error && isMissingColumnOrTable(fullUpdate.error)) {
      migrationRequired = true;
      const baseUpdate = await supabase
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
          availability_status: legacyFallbackAvailability(
            sanitized.availabilityStatus
          ),
          photo_path: coverPhoto,
          verification_proof_path:
            verificationProofPath ?? existingVendor.verification_proof_path ?? null,
          bio_en: sanitized.bioEn,
          bio_kn: sanitized.bioKn,
        })
        .eq("user_id", user.id)
        .select(BASE_PROFILE_SELECT)
        .single();

      if (baseUpdate.error) {
        return NextResponse.json({ errorCode: "generic" }, { status: 500 });
      }
      savedVendor = {
        ...baseUpdate.data,
        shop_photos: shopPhotos,
        google_maps_url: sanitized.googleMapsUrl ?? "",
        latitude: sanitized.latitude ?? null,
        longitude: sanitized.longitude ?? null,
      };
    } else if (fullUpdate.error) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }

    // Sync vendor_categories cleanly (ignore safely if table is not migrated yet)
    const allCategoryIds = Array.from(
      new Set([sanitized.categoryId, ...extraCategoryIds])
    );
    const { error: delCatErr } = await supabase
      .from("vendor_categories")
      .delete()
      .eq("vendor_id", existingVendor.id);

    if (delCatErr && isMissingColumnOrTable(delCatErr)) {
      migrationRequired = true;
    } else if (!delCatErr && allCategoryIds.length > 0) {
      await supabase.from("vendor_categories").insert(
        allCategoryIds.map((catId) => ({
          vendor_id: existingVendor.id,
          category_id: catId,
        }))
      );
    }

    if (sanitized.vendorType && savedVendor) {
      const vtUpdate = await supabase
        .from("vendors")
        .update({ vendor_type: sanitized.vendorType })
        .eq("user_id", user.id);
      if (!vtUpdate.error) {
        savedVendor = { ...savedVendor, vendor_type: sanitized.vendorType };
      }
    }

    return NextResponse.json({ vendor: savedVendor, migrationRequired });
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
      availability_status: legacyFallbackAvailability(
        sanitized.availabilityStatus
      ),
      bio_en: sanitized.bioEn,
      bio_kn: sanitized.bioKn,
      photo_path: coverPhoto,
      verification_proof_path: verificationProofPath,
      qr_slug: generateQrSlug(sanitized.businessName, user.id),
    })
    .select(BASE_PROFILE_SELECT)
    .single();

  if (insertErr || !created) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ vendor: created, migrationRequired }, { status: 201 });
}
