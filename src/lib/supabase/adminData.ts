import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminVerifyInput } from "@/lib/validators/adminVerify";
import type {
  CategoryRow,
  Database,
  ServiceRow,
  VendorAvailabilityStatus,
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
>;

export type AdminVendorListItem = {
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
  verification_status: VendorVerificationStatus;
  rejection_reason: string | null;
  admin_note?: string | null;
  verified_by: string | null;
  verified_at: string | null;
  qr_slug: string;
  created_at: string;
  updated_at: string;
  users?: { email?: string; is_active?: boolean } | null;
  categories?: Pick<CategoryRow, "id" | "slug" | "name_en" | "name_kn"> | null;
  services?: AdminVendorServiceItem[] | null;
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
  verification_status,
  rejection_reason,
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

function normalizeVendorRows(rows: RawVendorQueryRow[]): AdminVendorListItem[] {
  return rows.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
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
  }));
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
    if (firstTry.error.code === "42703" || msg.includes("admin_note")) {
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

  const vendors = normalizeVendorRows(rawRows ?? []);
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
      "id, verification_status, rejection_reason, admin_note, verified_by, verified_at, updated_at"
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

  return {
    ok: true,
    status: 200,
    vendor: firstUpdate.data,
  };
}
