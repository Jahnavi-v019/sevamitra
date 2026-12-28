import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveVendorType } from "@/lib/constants/vendorClassification";
import type { AdminVerifyInput } from "@/lib/validators/adminVerify";
import type {
  CategoryRow,
  Database,
  ProductRow,
  ServiceRow,
  VendorAvailabilityStatus,
  VendorType,
  VendorVerificationStatus,
} from "@/types/database";

export type AdminVendorServiceItem = Pick<
  ServiceRow,
  | "id"
  | "title_en"
  | "title_kn"
  | "description"
  | "price_min"
  | "price_max"
  | "price_unit"
  | "is_active"
  | "photo_path"
  | "home_visit_available"
>;

export type AdminVendorProductItem = Pick<
  ProductRow,
  | "id"
  | "title_en"
  | "title_kn"
  | "description"
  | "price"
  | "photo_path"
  | "is_available"
>;

export type AdminVendorListItem = {
  id: string;
  user_id: string;
  category_id: string;
  extra_category_ids: string[];
  vendor_type: VendorType;
  business_name: string;
  owner_name: string;
  bio_en: string;
  bio_kn: string;
  locality: string;
  address: string;
  city: string;
  phone: string;
  whatsapp_number: string | null;
  working_hours: string;
  availability_status: VendorAvailabilityStatus;
  photo_path: string | null;
  shop_photos: string[];
  google_maps_url: string;
  verification_proof_path: string | null;
  verification_proof_signed_url: string | null;
  verification_status: VendorVerificationStatus;
  rejection_reason: string | null;
  admin_note: string;
  verified_by: string | null;
  verified_at: string | null;
  qr_slug: string;
  created_at: string;
  updated_at: string;
  user_email: string;
  user_is_active: boolean;
  category: Pick<CategoryRow, "id" | "slug" | "name_en" | "name_kn"> | null;
  services: AdminVendorServiceItem[];
  products: AdminVendorProductItem[];
};

export type AdminVendorCounts = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

type RawVendorQueryRow = {
  id: string;
  user_id: string;
  category_id: string;
  business_name: string;
  owner_name: string;
  bio_en: string;
  bio_kn: string;
  locality: string;
  address: string;
  city: string;
  phone: string;
  whatsapp_number: string | null;
  working_hours: string;
  availability_status: VendorAvailabilityStatus;
  photo_path: string | null;
  shop_photos?: string[] | null;
  google_maps_url?: string | null;
  verification_proof_path?: string | null;
  verification_status: VendorVerificationStatus;
  rejection_reason: string | null;
  admin_note?: string | null;
  verified_by: string | null;
  verified_at: string | null;
  is_deleted?: boolean;
  qr_slug: string;
  created_at: string;
  updated_at: string;
  users?: { email?: string; is_active?: boolean } | null;
  categories?: Pick<CategoryRow, "id" | "slug" | "name_en" | "name_kn"> | null;
  services?: AdminVendorServiceItem[] | null;
  products?: AdminVendorProductItem[] | null;
  vendor_categories?: { category_id: string }[] | null;
  vendor_type?: VendorType | null;
};

const BASE_VENDOR_SELECT = `
  id,
  user_id,
  category_id,
  business_name,
  owner_name,
  bio_en,
  bio_kn,
  locality,
  address,
  city,
  phone,
  whatsapp_number,
  working_hours,
  availability_status,
  photo_path,
  verification_proof_path,
  verification_status,
  rejection_reason,
  admin_note,
  verified_by,
  verified_at,
  qr_slug,
  created_at,
  updated_at,
  users!vendors_user_id_fkey ( email, is_active ),
  categories!vendors_category_id_fkey ( id, slug, name_en, name_kn ),
  services ( id, title_en, title_kn, description, price_min, price_max, price_unit, is_active )
`;

const FULL_VENDOR_SELECT = `
  id,
  user_id,
  category_id,
  business_name,
  owner_name,
  bio_en,
  bio_kn,
  locality,
  address,
  city,
  phone,
  whatsapp_number,
  working_hours,
  availability_status,
  photo_path,
  shop_photos,
  google_maps_url,
  verification_proof_path,
  verification_status,
  rejection_reason,
  admin_note,
  verified_by,
  verified_at,
  is_deleted,
  qr_slug,
  created_at,
  updated_at,
  users!vendors_user_id_fkey ( email, is_active ),
  categories!vendors_category_id_fkey ( id, slug, name_en, name_kn ),
  services ( id, title_en, title_kn, description, price_min, price_max, price_unit, is_active, photo_path, home_visit_available ),
  products ( id, title_en, title_kn, description, price, photo_path, is_available ),
  vendor_categories ( category_id )
`;

async function attachProofSignedUrls(
  supabase: SupabaseClient<Database>,
  rows: RawVendorQueryRow[]
): Promise<AdminVendorListItem[]> {
  const proofPaths = Array.from(
    new Set(
      rows
        .map((r) => r.verification_proof_path?.trim() ?? "")
        .filter((p) => p.length > 0 && !p.startsWith("http"))
    )
  );

  const signedUrlMap = new Map<string, string>();
  if (proofPaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("vendor-verification")
      .createSignedUrls(proofPaths, 3600);
    if (Array.isArray(signedList)) {
      for (const entry of signedList) {
        if (entry.path && entry.signedUrl) {
          signedUrlMap.set(entry.path, entry.signedUrl);
        }
      }
    }
  }

  return rows
    .filter((row) => !row.is_deleted)
    .map((row) => {
      const proofPath = row.verification_proof_path ?? null;
      const signedUrl =
        proofPath && proofPath.startsWith("http")
          ? proofPath
          : proofPath
            ? (signedUrlMap.get(proofPath) ?? null)
            : null;

      const servicesList = Array.isArray(row.services) ? row.services : [];
      const productsList = Array.isArray(row.products) ? row.products : [];

      return {
        id: row.id,
        user_id: row.user_id,
        category_id: row.category_id,
        extra_category_ids: Array.isArray(row.vendor_categories)
          ? row.vendor_categories.map((vc) => vc.category_id)
          : [row.category_id],
        vendor_type: resolveVendorType({
          explicitVendorType: row.vendor_type,
          primaryCategorySlug: row.categories?.slug,
          productsCount: productsList.length,
          servicesCount: servicesList.length,
        }),
        business_name: row.business_name,
        owner_name: row.owner_name,
        bio_en: row.bio_en,
        bio_kn: row.bio_kn,
        locality: row.locality,
        address: row.address,
        city: row.city,
        phone: row.phone,
        whatsapp_number: row.whatsapp_number,
        working_hours: row.working_hours,
        availability_status: row.availability_status,
        photo_path: row.photo_path,
        shop_photos:
          Array.isArray(row.shop_photos) && row.shop_photos.length > 0
            ? row.shop_photos
            : row.photo_path
              ? [row.photo_path]
              : [],
        google_maps_url: row.google_maps_url ?? "",
        verification_proof_path: proofPath,
        verification_proof_signed_url: signedUrl,
        verification_status: row.verification_status,
        rejection_reason: row.rejection_reason,
        admin_note: row.admin_note ?? "",
        verified_by: row.verified_by,
        verified_at: row.verified_at,
        qr_slug: row.qr_slug,
        created_at: row.created_at,
        updated_at: row.updated_at,
        user_email: row.users?.email ?? "",
        user_is_active: row.users?.is_active ?? true,
        category: row.categories ?? null,
        services: Array.isArray(row.services) ? row.services : [],
        products: Array.isArray(row.products) ? row.products : [],
      };
    });
}

export function computeVendorCounts(
  vendors: Pick<AdminVendorListItem, "verification_status">[]
): AdminVendorCounts {
  return vendors.reduce<AdminVendorCounts>(
    (acc, item) => {
      acc.total += 1;
      if (item.verification_status === "pending") acc.pending += 1;
      else if (item.verification_status === "approved") acc.approved += 1;
      else if (item.verification_status === "rejected") acc.rejected += 1;
      return acc;
    },
    { total: 0, pending: 0, approved: 0, rejected: 0 }
  );
}

export async function fetchAdminVendorsData(
  supabase: SupabaseClient<Database>
): Promise<{
  vendors: AdminVendorListItem[];
  counts: AdminVendorCounts;
  migrationRequired: boolean;
  error: boolean;
}> {
  let migrationRequired = false;

  const firstTry = await supabase
    .from("vendors")
    .select(FULL_VENDOR_SELECT)
    .order("created_at", { ascending: false });

  let rawRows: RawVendorQueryRow[] | null =
    (firstTry.data as unknown as RawVendorQueryRow[] | null) ?? null;

  if (firstTry.error) {
    const msg = firstTry.error.message.toLowerCase();
    if (
      firstTry.error.code === "42703" ||
      firstTry.error.code === "PGRST200" ||
      msg.includes("shop_photos") ||
      msg.includes("products") ||
      msg.includes("vendor_categories") ||
      msg.includes("is_deleted")
    ) {
      migrationRequired = true;
      const fallbackTry = await supabase
        .from("vendors")
        .select(BASE_VENDOR_SELECT)
        .order("created_at", { ascending: false });

      if (fallbackTry.error) {
        return {
          vendors: [],
          counts: { total: 0, pending: 0, approved: 0, rejected: 0 },
          migrationRequired,
          error: true,
        };
      }
      rawRows = (fallbackTry.data as unknown as RawVendorQueryRow[] | null) ?? [];
    } else {
      return {
        vendors: [],
        counts: { total: 0, pending: 0, approved: 0, rejected: 0 },
        migrationRequired: false,
        error: true,
      };
    }
  }

  const vendors = await attachProofSignedUrls(supabase, rawRows ?? []);
  return {
    vendors,
    counts: computeVendorCounts(vendors),
    migrationRequired,
    error: false,
  };
}

export async function verifyVendorRecord(params: {
  supabase: SupabaseClient<Database>;
  adminId: string;
  input: AdminVerifyInput;
}): Promise<{
  ok: boolean;
  status: number;
  errorCode?: string;
  vendor?: Partial<AdminVendorListItem>;
  migrationRequired?: boolean;
}> {
  const { supabase, adminId, input } = params;
  const nowIso = new Date().toISOString();

  const updatePayload = {
    verification_status: input.decision,
    rejection_reason:
      input.decision === "rejected" ? input.rejectionReason : null,
    admin_note: input.adminNote,
    verified_by: adminId,
    verified_at: nowIso,
  };

  const firstUpdate = await supabase
    .from("vendors")
    .update(updatePayload)
    .eq("id", input.vendorId)
    .select(
      "id, business_name, owner_name, user_id, verification_status, rejection_reason, admin_note, verified_by, verified_at, updated_at"
    )
    .maybeSingle();

  if (firstUpdate.error) {
    const msg = firstUpdate.error.message.toLowerCase();
    if (firstUpdate.error.code === "42703" || msg.includes("admin_note")) {
      const fallbackUpdate = await supabase
        .from("vendors")
        .update({
          verification_status: input.decision,
          rejection_reason:
            input.decision === "rejected"
              ? input.rejectionReason
              : input.adminNote || null,
          verified_by: adminId,
          verified_at: nowIso,
        })
        .eq("id", input.vendorId)
        .select(
          "id, verification_status, rejection_reason, verified_by, verified_at, updated_at"
        )
        .maybeSingle();

      if (fallbackUpdate.error) {
        return { ok: false, status: 500, errorCode: "generic" };
      }
      if (!fallbackUpdate.data) {
        return { ok: false, status: 404, errorCode: "notFound" };
      }

      return {
        ok: true,
        status: 200,
        migrationRequired: true,
        vendor: {
          ...fallbackUpdate.data,
          admin_note: input.adminNote,
        },
      };
    }

    return { ok: false, status: 500, errorCode: "generic" };
  }

  if (!firstUpdate.data) {
    return { ok: false, status: 404, errorCode: "notFound" };
  }

  // Record audit log entry (ignore gracefully if audit table isn't migrated yet)
  await supabase.from("admin_vendor_audit").insert({
    vendor_id: firstUpdate.data.id,
    user_id: firstUpdate.data.user_id,
    action: input.decision,
    business_name: firstUpdate.data.business_name,
    owner_name: firstUpdate.data.owner_name,
    note:
      input.decision === "rejected" ? input.rejectionReason : input.adminNote,
    acted_by: adminId,
  });

  return {
    ok: true,
    status: 200,
    vendor: firstUpdate.data,
  };
}

export async function deleteVendorRecord(params: {
  supabase: SupabaseClient<Database>;
  adminId: string;
  vendorId: string;
  note: string;
}): Promise<{
  ok: boolean;
  status: number;
  softDeleted: boolean;
  errorCode?: string;
  migrationRequired?: boolean;
}> {
  const { supabase, adminId, vendorId, note } = params;

  const { data: existingVendor, error: fetchErr } = await supabase
    .from("vendors")
    .select(
      "id, user_id, business_name, owner_name, phone, locality, city, verification_status, qr_slug"
    )
    .eq("id", vendorId)
    .maybeSingle();

  if (fetchErr) {
    return { ok: false, status: 500, softDeleted: false, errorCode: "generic" };
  }
  if (!existingVendor) {
    return { ok: false, status: 404, softDeleted: false, errorCode: "notFound" };
  }

  // Preserve administrative audit snapshot cleanly
  await supabase.from("admin_vendor_audit").insert({
    vendor_id: existingVendor.id,
    user_id: existingVendor.user_id,
    action: "deleted",
    business_name: existingVendor.business_name,
    owner_name: existingVendor.owner_name,
    note,
    snapshot: existingVendor as unknown as Record<string, unknown>,
    acted_by: adminId,
  });

  const nowIso = new Date().toISOString();
  const softUpdate = await supabase
    .from("vendors")
    .update({
      is_deleted: true,
      deleted_at: nowIso,
      deleted_by: adminId,
      verification_status: "rejected",
      rejection_reason: note || "Removed by administrator",
    })
    .eq("id", vendorId)
    .select("id")
    .maybeSingle();

  if (!softUpdate.error && softUpdate.data) {
    // Deactivate associated services & products cleanly
    await Promise.all([
      supabase
        .from("services")
        .update({ is_active: false })
        .eq("vendor_id", vendorId),
      supabase
        .from("products")
        .update({ is_available: false })
        .eq("vendor_id", vendorId),
    ]);

    return { ok: true, status: 200, softDeleted: true };
  }

  // Fallback before migration: hard-delete vendor row (cascades services)
  const hardDelete = await supabase
    .from("vendors")
    .delete()
    .eq("id", vendorId)
    .select("id");

  if (hardDelete.error) {
    return { ok: false, status: 500, softDeleted: false, errorCode: "generic" };
  }

  return {
    ok: true,
    status: 200,
    softDeleted: false,
    migrationRequired: true,
  };
}

export type AdminManagedUserItem = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: "vendor" | "admin";
  preferred_language: "en" | "kn";
  is_active: boolean;
  created_at: string;
  vendor_business_name: string | null;
  vendor_status: VendorVerificationStatus | null;
};

export async function fetchAdminUsersData(
  supabase: SupabaseClient<Database>
): Promise<{ users: AdminManagedUserItem[]; error: boolean }> {
  const [{ data: users, error: usersError }, { data: vendors }] =
    await Promise.all([
      supabase
        .from("users")
        .select(
          "id, email, full_name, phone, role, preferred_language, is_active, created_at"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("vendors")
        .select("user_id, business_name, verification_status"),
    ]);

  if (usersError) {
    return { users: [], error: true };
  }

  const vendorByUserId = new Map(
    (vendors ?? []).map((v) => [
      v.user_id,
      {
        business_name: v.business_name,
        verification_status: v.verification_status,
      },
    ])
  );

  return {
    users: (users ?? []).map((u) => {
      const linked = vendorByUserId.get(u.id);
      return {
        id: u.id,
        email: u.email,
        full_name: u.full_name,
        phone: u.phone,
        role: u.role,
        preferred_language: u.preferred_language,
        is_active: u.is_active,
        created_at: u.created_at,
        vendor_business_name: linked?.business_name ?? null,
        vendor_status: linked?.verification_status ?? null,
      };
    }),
    error: false,
  };
}
