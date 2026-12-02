import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isRecoveryAccessToken } from "@/lib/supabase/jwtHelpers";
import type { Database } from "@/types/database";

export type CallbackErrorReason =
  | "verifier_missing"
  | "otp_expired"
  | "invalid_link";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
  "email",
]);

function classifyAuthError(params: {
  errorCode?: string | null;
  errorName?: string | null;
  errorMessage?: string | null;
}): CallbackErrorReason {
  const code = (params.errorCode ?? "").toLowerCase();
  const name = (params.errorName ?? "").toLowerCase();
  const msg = (params.errorMessage ?? "").toLowerCase();

  if (
    name.includes("pkcecodeverifiermissing") ||
    code.includes("pkce_code_verifier") ||
    msg.includes("code verifier") ||
    msg.includes("pkce")
  ) {
    return "verifier_missing";
  }

  if (
    code === "otp_expired" ||
    msg.includes("expired") ||
    msg.includes("otp_expired")
  ) {
    return "otp_expired";
  }

  return "invalid_link";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const errorParam = searchParams.get("error");
  const errorCodeParam = searchParams.get("error_code");
  const errorDescParam = searchParams.get("error_description");
  const next = searchParams.get("next");

  // Only allow safe internal relative redirects
  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//")
      ? next
      : null;

  const isExplicitRecovery =
    typeParam === "recovery" || safeNext === "/reset-password";

  const buildFailureRedirect = (reason: CallbackErrorReason) =>
    isExplicitRecovery
      ? `${origin}/reset-password?error=${reason}`
      : `${origin}/login?error=${reason}`;

  if (errorParam) {
    const reason = classifyAuthError({
      errorCode: errorCodeParam,
      errorMessage: errorDescParam ?? errorParam,
    });
    return NextResponse.redirect(buildFailureRedirect(reason));
  }

  // Collect cookies set during exchangeCodeForSession / verifyOtp so we can
  // attach them directly onto the final NextResponse.redirect response.
  const cookiesToApply: Array<{
    name: string;
    value: string;
    options: CookieOptions;
  }> = [];

  const { url, anonKey } = getSupabasePublicEnv();
  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach((c) => cookiesToApply.push(c));
      },
    },
  });

  const buildSuccessRedirect = async (
    accessToken: string | undefined,
    userId: string | undefined
  ) => {
    const recovery =
      isExplicitRecovery || isRecoveryAccessToken(accessToken);

    let targetPath = safeNext ?? "/vendor/dashboard";
    if (recovery) {
      targetPath = "/reset-password";
    } else if (!safeNext && userId) {
      const { data: userRow } = await supabase
        .from("users")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      if (userRow?.role === "admin") {
        targetPath = "/admin";
      }
    }

    const response = NextResponse.redirect(`${origin}${targetPath}`);
    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });
    return response;
  };

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      return buildSuccessRedirect(
        data.session.access_token,
        data.session.user?.id
      );
    }
    const reason = classifyAuthError({
      errorCode: error && "code" in error ? String(error.code) : null,
      errorName: error?.name,
      errorMessage: error?.message,
    });
    return NextResponse.redirect(buildFailureRedirect(reason));
  }

  if (
    tokenHash &&
    typeParam &&
    ALLOWED_OTP_TYPES.has(typeParam as EmailOtpType)
  ) {
    const { data, error } = await supabase.auth.verifyOtp({
      type: typeParam as EmailOtpType,
      token_hash: tokenHash,
    });
    if (!error && data.session) {
      return buildSuccessRedirect(
        data.session.access_token,
        data.session.user?.id
      );
    }
    const reason = classifyAuthError({
      errorCode: error && "code" in error ? String(error.code) : null,
      errorName: error?.name,
      errorMessage: error?.message,
    });
    return NextResponse.redirect(buildFailureRedirect(reason));
  }

  return NextResponse.redirect(buildFailureRedirect("invalid_link"));
}
