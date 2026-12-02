import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { isRecoveryAccessToken } from "@/lib/supabase/jwtHelpers";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // If Supabase fell back to Site URL (/) with ?code=... or ?token_hash=...,
  // forward to /auth/callback so the session is exchanged cleanly.
  if (
    pathname === "/" &&
    (searchParams.has("code") || searchParams.has("token_hash"))
  ) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (!hasSupabasePublicEnv()) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtectedAdminRoute =
    pathname.startsWith("/admin") && pathname !== "/admin/login";

  if ((pathname.startsWith("/vendor") || isProtectedAdminRoute) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = isProtectedAdminRoute ? "/admin/login" : "/login";
    if (!isProtectedAdminRoute) {
      loginUrl.searchParams.set("redirectTo", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Never bounce a recovery session away from /reset-password or /login;
  // only redirect normal authenticated users away from login/register routes.
  if (
    (pathname === "/login" ||
      pathname === "/register" ||
      pathname === "/admin/login") &&
    user
  ) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!isRecoveryAccessToken(session?.access_token)) {
      const { data: userRow } = await supabase
        .from("users")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();

      if (pathname === "/admin/login") {
        if (userRow?.role === "admin" && userRow?.is_active) {
          const adminUrl = request.nextUrl.clone();
          adminUrl.pathname = "/admin";
          adminUrl.search = "";
          return NextResponse.redirect(adminUrl);
        }
      } else {
        const targetUrl = request.nextUrl.clone();
        targetUrl.pathname =
          userRow?.role === "admin" ? "/admin" : "/vendor/dashboard";
        targetUrl.search = "";
        return NextResponse.redirect(targetUrl);
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/vendor/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
