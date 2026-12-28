import "server-only";

import { createClient } from "./server";
import type { UserRow } from "@/types/database";

export type AdminGuardResult =
  | {
      ok: true;
      supabase: Awaited<ReturnType<typeof createClient>>;
      adminUser: Pick<UserRow, "id" | "email" | "full_name" | "role" | "is_active">;
    }
  | {
      ok: false;
      status: 401 | 403;
      errorCode: "unauthorized" | "forbidden";
    };

/**
 * Returns explicitly allowlisted Admin emails from server-only AUTHORIZED_ADMIN_EMAIL.
 * Never exposed to client code. Empty array means database role ('admin') + is_active alone gates access.
 */
export function getAuthorizedAdminEmails(): string[] {
  const raw = process.env.AUTHORIZED_ADMIN_EMAIL ?? "";
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0 && entry.includes("@"));
}

export function isEmailAuthorizedForAdmin(
  email: string | null | undefined
): boolean {
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!cleanEmail) return false;

  const allowlist = getAuthorizedAdminEmails();
  if (allowlist.length === 0) {
    return true;
  }
  return allowlist.includes(cleanEmail);
}

/**
 * Verifies on the server that the caller is an active authenticated administrator.
 * Checks Supabase Auth JWT, public.users role + is_active, and optional AUTHORIZED_ADMIN_EMAIL allowlist.
 * Uses the user's Supabase session client (never bypasses RLS with service_role).
 */
export async function requireAdmin(): Promise<AdminGuardResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, status: 401, errorCode: "unauthorized" };
  }

  const verifiedEmail = (user.email ?? "").trim().toLowerCase();
  if (!verifiedEmail || !isEmailAuthorizedForAdmin(verifiedEmail)) {
    return { ok: false, status: 403, errorCode: "forbidden" };
  }

  const { data: userProfile, error: profileError } = await supabase
    .from("users")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (
    profileError ||
    !userProfile ||
    userProfile.role !== "admin" ||
    !userProfile.is_active ||
    userProfile.email.trim().toLowerCase() !== verifiedEmail
  ) {
    return { ok: false, status: 403, errorCode: "forbidden" };
  }

  return {
    ok: true,
    supabase,
    adminUser: userProfile,
  };
}
