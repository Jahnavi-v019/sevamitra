"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { createClient } from "@/lib/supabase/client";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SevaMitraLogo } from "./SevaMitraLogo";

interface NavItem {
  key:
    | "home"
    | "findVendors"
    | "registrationGuide"
    | "learningCentre"
    | "localServices";
  href: string;
  secondary?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: "home", href: "/" },
  { key: "findVendors", href: "/vendors?type=street_vendor" },
  { key: "registrationGuide", href: "/registration-guide" },
  { key: "learningCentre", href: "/learning" },
  { key: "localServices", href: "/vendors?type=service_provider", secondary: true },
];

function NavbarContent({
  pathname,
  searchType,
}: {
  pathname: string;
  searchType: string;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [userRole, setUserRole] = useState<"vendor" | "admin" | null>(null);

  const openDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setDrawerOpen(true);
    }
  };

  const closeDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setDrawerOpen(false);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setDrawerOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  useEffect(() => {
    if (!hasSupabasePublicEnv()) return;
    const supabase = createClient();

    const syncUser = async (userId: string | undefined) => {
      if (!userId) {
        setIsSignedIn(false);
        setUserRole(null);
        return;
      }
      setIsSignedIn(true);
      const { data: roleRow } = await supabase
        .from("users")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      setUserRole(roleRow?.role === "admin" ? "admin" : "vendor");
    };

    const handleCustomAuthEvent = () => {
      supabase.auth.getUser().then(({ data }) => {
        syncUser(data.user?.id);
      });
    };

    supabase.auth.getUser().then(({ data }) => {
      syncUser(data.user?.id);
    });

    window.addEventListener("sevamitra-auth-change", handleCustomAuthEvent);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncUser(session?.user?.id);
    });

    return () => {
      window.removeEventListener("sevamitra-auth-change", handleCustomAuthEvent);
      subscription.unsubscribe();
    };
  }, [pathname]);

  const handleLogout = async () => {
    const targetLogin = userRole === "admin" ? "/admin/login" : "/login";
    const supabase = createClient();
    await supabase.auth.signOut();
    closeDrawer();
    router.push(targetLogin);
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DED8CC] bg-[#FAF8F4]">
      {/* Grounded civic disclaimer bar */}
      <div className="bg-[#16422F] px-3 py-1.5 text-center text-[11px] sm:text-xs font-medium leading-snug text-[#E8F0EC]">
        {t.common.disclaimerBanner}
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Prominent Brand Identity */}
        <div className="shrink-0">
          <SevaMitraLogo variant="header" />
        </div>

        {/* Desktop Navigation */}
        <nav
          aria-label={t.nav.primaryLabel}
          className="hidden lg:flex items-center justify-center gap-0.5 xl:gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isCurrent =
              item.key === "home"
                ? pathname === "/"
                : item.key === "findVendors"
                  ? pathname.startsWith("/vendors") &&
                    searchType !== "service_provider"
                  : item.key === "localServices"
                    ? pathname.startsWith("/vendors") &&
                      searchType === "service_provider"
                    : pathname.startsWith(item.href);

            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`rounded-md px-2 xl:px-2.5 py-2 whitespace-nowrap transition-colors ${
                  item.secondary ? "text-xs" : "text-[13px] xl:text-sm"
                } ${
                  isCurrent
                    ? "border-b-2 border-[#16422F] font-semibold text-[#16422F]"
                    : item.secondary
                      ? "font-medium text-[#6B7069] hover:bg-[#F2EFE8] hover:text-[#1A1D1B]"
                      : "font-medium text-[#4F544E] hover:bg-[#F2EFE8] hover:text-[#1A1D1B]"
                }`}
              >
                {t.nav[item.key]}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Language Switcher + Vendor Auth/Dashboard + Mobile Drawer */}
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />

          <div className="hidden lg:flex items-center gap-1.5 border-l border-[#DED8CC] pl-2.5">
            {isSignedIn ? (
              <>
                <Link
                  href={userRole === "admin" ? "/admin" : "/vendor/dashboard"}
                  aria-current={
                    (userRole === "admin" && pathname.startsWith("/admin") && pathname !== "/admin/login") ||
                      (userRole !== "admin" && pathname.startsWith("/vendor"))
                      ? "page"
                      : undefined
                  }
                  className="rounded-md bg-[#16422F] px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0F3022]"
                >
                  {userRole === "admin"
                    ? t.nav.adminPortal
                    : t.nav.vendorDashboard}
                </Link>
                <Link
                  href={userRole === "admin" ? "/login" : "/admin/login"}
                  className="rounded-md border border-[#8C4A27]/40 bg-[#FBF4EF] px-3 py-2 text-xs font-semibold whitespace-nowrap text-[#703619] transition-colors hover:bg-[#f4e5dc]"
                >
                  {userRole === "admin" ? t.nav.vendorLogin : t.nav.adminLogin}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-[#DED8CC] bg-white px-3 py-2 text-sm font-semibold whitespace-nowrap text-[#1A1D1B] transition-colors hover:bg-[#F2EFE8] cursor-pointer"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  aria-current={pathname === "/login" ? "page" : undefined}
                  className={`rounded-md px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${pathname === "/login"
                    ? "bg-[#E8F0EC] text-[#16422F]"
                    : "text-[#16422F] hover:bg-[#E8F0EC]"
                    }`}
                >
                  {t.nav.vendorLogin}
                </Link>
                <Link
                  href="/register"
                  aria-current={pathname === "/register" ? "page" : undefined}
                  className="rounded-md bg-[#16422F] px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0F3022]"
                >
                  {t.nav.vendorRegister}
                </Link>
                <Link
                  href="/admin/login"
                  aria-current={pathname === "/admin/login" ? "page" : undefined}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${pathname === "/admin/login"
                    ? "border-[#8C4A27] bg-[#8C4A27] text-white"
                    : "border-[#8C4A27]/40 bg-[#FBF4EF] text-[#703619] hover:bg-[#f4e5dc]"
                    }`}
                >
                  {t.nav.adminLogin}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={openDrawer}
            aria-controls="mobile-nav-drawer"
            aria-expanded={drawerOpen}
            aria-label={t.nav.menu}
            className="inline-flex lg:hidden items-center justify-center rounded-md border border-[#DED8CC] bg-white p-2 text-[#1A1D1B] hover:bg-[#F2EFE8] cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Native <dialog> Collapsible Mobile Navigation Drawer */}
      <dialog
        id="mobile-nav-drawer"
        ref={dialogRef}
        aria-label={t.nav.primaryLabel}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeDrawer();
        }}
        className="mobile-nav-dialog"
      >
        <div className="flex h-full flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#DED8CC] pb-4">
              <SevaMitraLogo variant="header" onClick={closeDrawer} />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label={t.nav.closeMenu}
                className="rounded-md p-2 text-[#4F544E] hover:bg-[#F2EFE8] hover:text-[#1A1D1B] cursor-pointer"
                autoFocus
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#4F544E]">
                {t.common.languageLabel}
              </span>
              <LanguageSwitcher />
            </div>

            <ul className="mt-5 divide-y divide-[#DED8CC] border-y border-[#DED8CC]">
              {NAV_ITEMS.map((item) => {
                const isCurrent =
                  item.key === "home"
                    ? pathname === "/"
                    : item.key === "findVendors"
                      ? pathname.startsWith("/vendors") &&
                        searchType !== "service_provider"
                      : item.key === "localServices"
                        ? pathname.startsWith("/vendors") &&
                          searchType === "service_provider"
                        : pathname.startsWith(item.href);
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      onClick={closeDrawer}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`block px-2 py-3 text-sm font-semibold transition-colors ${isCurrent
                        ? "border-l-4 border-[#16422F] bg-[#E8F0EC] pl-3 text-[#16422F]"
                        : "text-[#1A1D1B] hover:bg-[#F2EFE8]"
                        }`}
                    >
                      {t.nav[item.key]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-2.5 border-t border-[#DED8CC] pt-4">
            {isSignedIn ? (
              <>
                <Link
                  href={userRole === "admin" ? "/admin" : "/vendor/dashboard"}
                  onClick={closeDrawer}
                  className="block w-full rounded-md bg-[#16422F] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#0F3022]"
                >
                  {userRole === "admin"
                    ? t.nav.adminPortal
                    : t.nav.vendorDashboard}
                </Link>
                <Link
                  href={userRole === "admin" ? "/login" : "/admin/login"}
                  onClick={closeDrawer}
                  className="block w-full rounded-md border border-[#8C4A27]/40 bg-[#FBF4EF] px-4 py-2 text-center text-xs font-semibold text-[#703619] hover:bg-[#f4e5dc]"
                >
                  {userRole === "admin" ? t.nav.vendorLogin : t.nav.adminLogin}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full rounded-md border border-[#DED8CC] bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#1A1D1B] hover:bg-[#F2EFE8] cursor-pointer"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={closeDrawer}
                  className="block w-full rounded-md border border-[#16422F] bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#16422F] hover:bg-[#E8F0EC]"
                >
                  {t.nav.vendorLogin}
                </Link>
                <Link
                  href="/register"
                  onClick={closeDrawer}
                  className="block w-full rounded-md bg-[#16422F] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#0F3022]"
                >
                  {t.nav.vendorRegister}
                </Link>
                <Link
                  href="/admin/login"
                  onClick={closeDrawer}
                  className="block w-full pt-1 text-center text-xs font-semibold text-[#8C4A27] hover:underline"
                >
                  {t.nav.adminLogin}
                </Link>
              </>
            )}
          </div>
        </div>
      </dialog>
    </header>
  );
}

function NavbarWithPathname() {
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const searchType = searchParams.get("type") ?? "";
  return <NavbarContent pathname={pathname} searchType={searchType} />;
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarContent pathname="" searchType="" />}>
      <NavbarWithPathname />
    </Suspense>
  );
}
