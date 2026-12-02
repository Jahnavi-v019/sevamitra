import { normalizeIndianPhone } from "@/lib/validators/vendorAuth";
import type { Locale } from "@/lib/i18n/types";

export function formatPhoneDisplay(raw: string | null | undefined): string {
  const digits = normalizeIndianPhone(raw ?? "");
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return raw ?? "";
}

export function buildTelHref(raw: string | null | undefined): string | null {
  const digits = normalizeIndianPhone(raw ?? "");
  if (digits.length !== 10) return null;
  return `tel:+91${digits}`;
}

export function buildWhatsAppHref(params: {
  whatsappNumber?: string | null;
  phone?: string | null;
  businessName: string;
  locale: Locale;
}): string | null {
  const primary = normalizeIndianPhone(params.whatsappNumber ?? "");
  const fallback = normalizeIndianPhone(params.phone ?? "");
  const digits = primary.length === 10 ? primary : fallback;

  if (digits.length !== 10) return null;

  const message =
    params.locale === "kn"
      ? `ನಮಸ್ಕಾರ, ಸೇವಾ ಮಿತ್ರದಲ್ಲಿ ನಿಮ್ಮ (${params.businessName}) ಪ್ರೊಫೈಲ್ ನೋಡಿದೆ. ಸೇವೆಯ ಬಗ್ಗೆ ಮಾಹಿತಿ ಬೇಕಾಗಿದೆ.`
      : `Hello, I found your profile (${params.businessName}) on Seva Mitra and would like to enquire about your services.`;

  return `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;
}
