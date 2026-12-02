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
 * Verifies on the server that the caller is an active authenticated administrator.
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

  const { data: userProfile, error: profileError } = await supabase
    .from("users")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (
    profileError ||
    !userProfile ||
    userProfile.role !== "admin" ||
    !userProfile.is_active
  ) {
    return { ok: false, status: 403, errorCode: "forbidden" };
  }

  return {
    ok: true,
    supabase,
    adminUser: userProfile,
  };
}
