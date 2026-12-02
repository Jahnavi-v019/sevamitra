"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n/LanguageContext";

interface SevaMitraLogoProps {
  variant?: "header" | "footer";
  onClick?: () => void;
}

export function SevaMitraLogo({ variant = "header", onClick }: SevaMitraLogoProps) {
  const { t } = useTranslation();
  const isFooter = variant === "footer";

  return (
    <Link
      href="/"
      onClick={onClick}
      className="group inline-flex items-center gap-3 rounded-md py-0.5 focus-visible:outline-2"
    >
      {/* Hand-crafted civic emblem: shelter arch + helping hands/craft keystone */}
      <svg
        viewBox="0 0 44 44"
        width={isFooter ? 38 : 42}
        height={isFooter ? 38 : 42}
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="42"
          height="42"
          rx="8"
          fill={isFooter ? "#1B4A35" : "#16422F"}
          stroke={isFooter ? "#4B7A62" : "#0F3022"}
          strokeWidth="1.5"
        />
        {/* Outer civic arch */}
        <path
          d="M11 31V20C11 13.925 15.925 9 22 9C28.075 9 33 13.925 33 20V31"
          fill="none"
          stroke="#FAF8F4"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Inner earthy keystone / workshop roof */}
        <path
          d="M16.5 28V20.5C16.5 17.462 18.962 15 22 15C25.038 15 27.5 17.462 27.5 20.5V28"
          fill="none"
          stroke="#E5B084"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Ground baseline */}
        <line
          x1="9"
          y1="33"
          x2="35"
          y2="33"
          stroke="#FAF8F4"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="22" cy="21" r="2.2" fill="#FAF8F4" />
      </svg>

      <span className="flex min-w-0 flex-col leading-tight">
        <span
          className={`font-display font-bold tracking-tight ${
            isFooter
              ? "text-lg text-white"
              : "text-xl sm:text-[1.35rem] text-[#1A1D1B] group-hover:text-[#16422F] transition-colors"
          }`}
        >
          {t.common.appName}
        </span>
        {!isFooter && (
          <span className="hidden 2xl:block text-[11px] font-medium tracking-wide text-[#4F544E]">
            {t.common.appTagline}
          </span>
        )}
      </span>
    </Link>
  );
}
