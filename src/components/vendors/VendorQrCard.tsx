"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, QrCode } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { resolvePublicProfileUrl } from "@/lib/utils/siteUrl";
import type { VendorVerificationStatus } from "@/types/database";

interface VendorQrCardProps {
  qrSlug: string;
  businessName: string;
  categoryLabel?: string;
  verificationStatus?: VendorVerificationStatus;
  variant?: "dashboard" | "public";
}

export function VendorQrCard({
  qrSlug,
  businessName,
  categoryLabel,
  verificationStatus,
  variant = "public",
}: VendorQrCardProps) {
  const { t } = useTranslation();
  const [profileUrl, setProfileUrl] = useState<string>(() =>
    `/vendors/${encodeURIComponent(qrSlug)}`
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const resolvedUrl = resolvePublicProfileUrl(qrSlug);

    QRCode.toDataURL(resolvedUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: "#16422F",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "M",
    })
      .then((dataUrl) => {
        if (cancelled) return;
        setProfileUrl(resolvedUrl);
        setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (cancelled) return;
        setProfileUrl(resolvedUrl);
        setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [qrSlug]);

  const handleCopyLink = async () => {
    if (!profileUrl) return;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-secure contexts; ignore silently
    }
  };

  const handleDownloadQrCard = () => {
    if (!qrDataUrl) return;

    const triggerDownload = (href: string) => {
      const link = document.createElement("a");
      link.href = href;
      link.download = `sevamitra-${qrSlug}-qr.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      triggerDownload(qrDataUrl);
      return;
    }

    const img = new Image();
    img.onload = () => {
      // Warm off-white background
      ctx.fillStyle = "#FAF8F4";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Outer border
      ctx.strokeStyle = "#DED8CC";
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

      // Forest green top banner
      ctx.fillStyle = "#16422F";
      ctx.fillRect(12, 12, canvas.width - 24, 112);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 32px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("SEVA MITRA", canvas.width / 2, 62);

      ctx.fillStyle = "#E8F0EC";
      ctx.font = "600 16px sans-serif";
      ctx.fillText("LOCAL SERVICE VENDOR PROFILE", canvas.width / 2, 96);

      // QR frame
      const qrBoxSize = 380;
      const qrBoxX = (canvas.width - qrBoxSize) / 2;
      const qrBoxY = 160;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
      ctx.strokeStyle = "#DED8CC";
      ctx.lineWidth = 2;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      ctx.drawImage(img, qrBoxX + 16, qrBoxY + 16, qrBoxSize - 32, qrBoxSize - 32);

      // Vendor details
      ctx.fillStyle = "#1A1D1B";
      ctx.font = "bold 26px Georgia, serif";
      const trimmedName =
        businessName.length > 34
          ? `${businessName.slice(0, 31)}...`
          : businessName;
      ctx.fillText(trimmedName, canvas.width / 2, 598);

      if (categoryLabel) {
        ctx.fillStyle = "#8C4A27";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText(categoryLabel.toUpperCase(), canvas.width / 2, 634);
      }

      ctx.fillStyle = "#4F544E";
      ctx.font = "16px monospace";
      const shortUrl =
        profileUrl.length > 52 ? `${profileUrl.slice(0, 49)}...` : profileUrl;
      ctx.fillText(shortUrl, canvas.width / 2, 690);

      ctx.fillStyle = "#16422F";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(
        "Scan to view services, rate card & contact details",
        canvas.width / 2,
        742
      );

      triggerDownload(canvas.toDataURL("image/png"));
    };
    img.onerror = () => triggerDownload(qrDataUrl);
    img.src = qrDataUrl;
  };

  const heading =
    variant === "dashboard"
      ? t.vendorDashboard.qr.heading
      : t.directory.profile.qrHeading;
  const subtext =
    variant === "dashboard"
      ? t.vendorDashboard.qr.subtitle
      : t.directory.profile.qrSubtext;

  return (
    <section className="rounded-md border border-[#DED8CC] bg-white p-6">
      <div className="flex items-start gap-2.5">
        <QrCode
          className="mt-0.5 h-5 w-5 shrink-0 text-[#16422F]"
          aria-hidden="true"
        />
        <div>
          <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
            {heading}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
            {subtext}
          </p>
        </div>
      </div>

      {variant === "dashboard" &&
        verificationStatus &&
        verificationStatus !== "approved" && (
          <div className="mt-4 rounded-md border border-[#E6C9B8] bg-[#FBF4EF] px-4 py-3 text-xs leading-relaxed text-[#703619]">
            {t.vendorDashboard.qr.pendingNotice}
          </div>
        )}

      <div
        className={`mt-5 flex flex-col gap-5 ${
          variant === "dashboard" ? "sm:flex-row sm:items-center" : "items-center"
        }`}
      >
        <div className="flex h-48 w-48 shrink-0 items-center justify-center rounded-md border border-[#DED8CC] bg-white p-3">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={`${businessName} QR Code`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-xs text-[#4F544E]">
              <QrCode className="h-8 w-8 text-[#16422F]/50" />
              <span>...</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3 w-full">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#4F544E]">
              {t.vendorDashboard.qr.profileUrlLabel}
            </p>
            <p className="mt-1 break-all rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-3 py-2 font-mono text-xs text-[#1A1D1B]">
              {profileUrl}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadQrCard}
              disabled={!qrDataUrl}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16422F] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.vendorDashboard.qr.downloadQr}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-xs font-semibold text-[#1A1D1B] transition-colors hover:border-[#16422F] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16422F]" aria-hidden="true" />
                  <span className="text-[#16422F]">
                    {t.vendorDashboard.qr.copiedLink}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.vendorDashboard.qr.copyLink}</span>
                </>
              )}
            </button>

            {variant === "dashboard" && (
              <Link
                href={`/vendors/${encodeURIComponent(qrSlug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#16422F] bg-[#E8F0EC] px-3.5 py-2.5 text-xs font-bold text-[#16422F] transition-colors hover:bg-[#d8e7df]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.vendorDashboard.qr.openProfile}</span>
              </Link>
            )}
          </div>

          {variant === "dashboard" && (
            <p className="text-xs leading-relaxed text-[#4F544E]">
              {t.vendorDashboard.qr.deploymentNote}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
