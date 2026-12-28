"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export function AdminAccessDeniedView() {
  const { t } = useTranslation();
  const al = t.auth.adminLogin;

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6 sm:py-20">
      <div className="overflow-hidden rounded-md border border-[#DED8CC] bg-white">
        <div className="flex h-1.5 w-full">
          <span className="w-3/4 bg-[#991B1B]" />
          <span className="w-1/4 bg-[#8C4A27]" />
        </div>
        <div className="p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-sm bg-[#FEF2F2] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#991B1B]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>{al.accessDeniedBadge}</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#1A1D1B] sm:text-3xl">
            {al.accessDeniedTitle}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#4F544E]">
            {al.accessDeniedDesc}
          </p>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-[#DED8CC] pt-5">
            <Link
              href="/vendor/dashboard"
              className="inline-flex items-center justify-center rounded-md bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F3022]"
            >
              {t.nav.vendorDashboard}
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center justify-center rounded-md border border-[#8C4A27]/40 bg-[#FBF4EF] px-4 py-2.5 text-sm font-semibold text-[#703619] hover:bg-[#f4e5dc]"
            >
              {t.nav.adminLogin}
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-md border border-[#DED8CC] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1D1B] hover:bg-[#FAF8F4]"
            >
              {t.nav.home}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
