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

  // Keep /login, /register, and /admin/login directly reachable so users can
  // switch between portals without being forced to log out first.
  if (pathname === "/reset-password" && user) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!isRecoveryAccessToken(session?.access_token)) {
      return response;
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
