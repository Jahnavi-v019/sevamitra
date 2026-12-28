import type { VendorAvailabilityStatus, VendorType } from "@/types/database";
import { isValidGoogleMapsUrl } from "@/lib/search/serviceSearch";

export type ValidationErrorKey =
  | "requiredField"
  | "invalidName"
  | "invalidEmail"
  | "invalidPhone"
  | "invalidLocality"
  | "selectCategory"
  | "passwordTooShort"
  | "passwordsDoNotMatch"
  | "descriptionTooLong"
  | "invalidMapsUrl";

export interface VendorRegisterInput {
  vendorType?: VendorType;
  fullName: string;
  businessName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
  locality: string;
  categoryId: string;
  serviceDescription: string;
}

export interface VendorProfileUpdateInput {
  vendorType?: VendorType;
  ownerName: string;
  businessName: string;
  phone: string;
  whatsappNumber: string;
  locality: string;
  address: string;
  city: string;
  categoryId: string;
  extraCategoryIds?: string[];
  workingHours: string;
  availabilityStatus: VendorAvailabilityStatus;
  googleMapsUrl?: string;
  latitude?: number | null;
  longitude?: number | null;
  shopPhotos?: string[];
  verificationProofPath?: string | null;
  bioEn: string;
  bioKn: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id.trim());
}

export function validateVendorRegistration(
  input: VendorRegisterInput
): Partial<Record<keyof VendorRegisterInput, ValidationErrorKey>> {
  const errors: Partial<Record<keyof VendorRegisterInput, ValidationErrorKey>> = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = input.fullName.trim() ? "invalidName" : "requiredField";
  }

  const normalizedPhone = normalizeIndianPhone(input.phone);
  if (!normalizedPhone) {
    errors.phone = "requiredField";
  } else if (!PHONE_REGEX.test(normalizedPhone)) {
    errors.phone = "invalidPhone";
  }

  if (!input.email.trim()) {
    errors.email = "requiredField";
  } else if (!isValidEmail(input.email)) {
    errors.email = "invalidEmail";
  }

  if (!input.password) {
    errors.password = "requiredField";
  } else if (input.password.length < 8) {
    errors.password = "passwordTooShort";
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = "requiredField";
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = "passwordsDoNotMatch";
  }

  if (input.locality.trim().length < 2) {
    errors.locality = input.locality.trim() ? "invalidLocality" : "requiredField";
  }

  if (!input.categoryId || !isValidUuid(input.categoryId)) {
    errors.categoryId = "selectCategory";
  }

  if (input.serviceDescription.trim().length > 500) {
    errors.serviceDescription = "descriptionTooLong";
  }

  return errors;
}

export function validateVendorProfileUpdate(
  input: VendorProfileUpdateInput
): Partial<Record<keyof VendorProfileUpdateInput, ValidationErrorKey>> {
  const errors: Partial<
    Record<keyof VendorProfileUpdateInput, ValidationErrorKey>
  > = {};

  if (input.ownerName.trim().length < 2) {
    errors.ownerName = input.ownerName.trim() ? "invalidName" : "requiredField";
  }

  if (input.businessName.trim().length < 2) {
    errors.businessName = input.businessName.trim()
      ? "invalidName"
      : "requiredField";
  }

  const phone = normalizeIndianPhone(input.phone);
  if (!phone) {
    errors.phone = "requiredField";
  } else if (!PHONE_REGEX.test(phone)) {
    errors.phone = "invalidPhone";
  }

  if (input.whatsappNumber.trim()) {
    const wa = normalizeIndianPhone(input.whatsappNumber);
    if (!PHONE_REGEX.test(wa)) {
      errors.whatsappNumber = "invalidPhone";
    }
  }

  if (input.locality.trim().length < 2) {
    errors.locality = input.locality.trim()
      ? "invalidLocality"
      : "requiredField";
  }

  if (!input.categoryId || !isValidUuid(input.categoryId)) {
    errors.categoryId = "selectCategory";
  }

  if (input.bioEn.trim().length > 600) {
    errors.bioEn = "descriptionTooLong";
  }

  if (input.bioKn.trim().length > 600) {
    errors.bioKn = "descriptionTooLong";
  }

  if (input.googleMapsUrl && !isValidGoogleMapsUrl(input.googleMapsUrl)) {
    errors.googleMapsUrl = "invalidMapsUrl";
  }

  return errors;
}

export function generateQrSlug(businessName: string, userId: string): string {
  const clean = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const prefix = clean.length >= 2 ? clean.slice(0, 36) : "vendor";
  const suffix = userId.replace(/-/g, "").slice(0, 8);
  return `${prefix}-${suffix}`;
}
