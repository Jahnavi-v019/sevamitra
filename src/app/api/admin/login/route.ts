import { createClient as createStatelessSupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv, hasSupabasePublicEnv } from "@/lib/supabase/env";
import { isEmailAuthorizedForAdmin } from "@/lib/supabase/requireAdmin";
import { createClient as createServerCookieClient } from "@/lib/supabase/server";
import { isValidEmail } from "@/lib/validators/vendorAuth";
import type { Database } from "@/types/database";

export async function POST(request: NextRequest) {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!isValidEmail(email) || !password) {
    return NextResponse.json({ errorCode: "validation" }, { status: 400 });
  }

  // Authenticate using a stateless in-memory client first so an unsuccessful or
  // non-admin attempt NEVER clears or overwrites an existing vendor session cookie.
  const { url, anonKey } = getSupabasePublicEnv();
  const stateless = createStatelessSupabaseClient<Database>(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: authData, error: authError } =
    await stateless.auth.signInWithPassword({ email, password });

  if (authError) {
    const msg = authError.message.toLowerCase();
    if (msg.includes("email not confirmed")) {
      return NextResponse.json(
        { errorCode: "emailNotConfirmed" },
        { status: 403 }
      );
    }
    if (msg.includes("invalid login credentials")) {
      return NextResponse.json(
        { errorCode: "invalidCredentials" },
        { status: 401 }
      );
    }
    if (msg.includes("banned")) {
      return NextResponse.json({ errorCode: "inactive" }, { status: 403 });
    }
    if (msg.includes("rate limit") || authError.status === 429) {
      return NextResponse.json({ errorCode: "rateLimited" }, { status: 429 });
    }
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  if (!authData.user || !authData.session) {
    return NextResponse.json({ errorCode: "notAdmin" }, { status: 403 });
  }

  const verifiedEmail = (authData.user.email ?? "").trim().toLowerCase();
  if (!isEmailAuthorizedForAdmin(verifiedEmail)) {
    return NextResponse.json({ errorCode: "notAdmin" }, { status: 403 });
  }

  const { data: profile, error: profileError } = await stateless
    .from("users")
    .select("role, is_active, email")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return NextResponse.json({ errorCode: "notAdmin" }, { status: 403 });
  }

  if (!profile.is_active) {
    return NextResponse.json({ errorCode: "inactive" }, { status: 403 });
  }

  if (
    profile.role !== "admin" ||
    profile.email.trim().toLowerCase() !== verifiedEmail
  ) {
    return NextResponse.json(
      {
        errorCode: profile.role === "vendor" ? "vendorDenied" : "notAdmin",
      },
      { status: 403 }
    );
  }

  // Only after full server verification succeeds do we persist the Admin session cookie.
  const serverSupabase = await createServerCookieClient();
  const { error: setSessionError } = await serverSupabase.auth.setSession({
    access_token: authData.session.access_token,
    refresh_token: authData.session.refresh_token,
  });

  if (setSessionError) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
