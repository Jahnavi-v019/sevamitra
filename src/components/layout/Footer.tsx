"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SevaMitraLogo } from "./SevaMitraLogo";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="mt-auto border-t border-[#DED8CC] bg-[#12261D] text-[#E8F0EC]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
          {/* About Seva Mitra */}
          <div className="space-y-3 lg:col-span-4">
            <SevaMitraLogo variant="footer" />
            <p className="text-xs leading-relaxed text-[#CBD5CE]">
              {t.footer.aboutText}
            </p>
            <div className="pt-1">
              <LanguageSwitcher />
            </div>
          </div>

          {/* Important Navigation Links */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">
              {t.footer.quickLinksHeading}
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-[#CBD5CE]">
              <li>
                <Link href="/" className="hover:text-white hover:underline">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link
                  href="/vendors?type=street_vendor"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.findVendors}
                </Link>
              </li>
              <li>
                <Link
                  href="/registration-guide"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.registrationGuide}
                </Link>
              </li>
              <li>
                <Link
                  href="/learning"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.learningCentre}
                </Link>
              </li>
              <li>
                <Link
                  href="/vendors?type=service_provider"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.localServices}
                </Link>
              </li>
            </ul>
          </div>

          {/* Portal Access Links */}
          <div className="lg:col-span-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">
              {t.footer.vendorLinksHeading}
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-[#CBD5CE]">
              <li>
                <Link
                  href="/register"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.vendorRegister}
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.vendorLogin}
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="hover:text-white hover:underline"
                >
                  {t.nav.adminLogin}
                </Link>
              </li>
            </ul>
          </div>

          {/* Independent-Platform Disclaimer */}
          <div className="rounded-md border border-[#8C4A27] bg-[#1B3328] p-4 lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#F3D5C0]">
              {t.footer.disclaimerHeading}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#E8F0EC]">
              {t.footer.disclaimerText}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-5 text-xs text-[#A8B8AE]">
          © 2026 {t.footer.copyright}
        </div>
      </div>
    </footer>
  );
}
