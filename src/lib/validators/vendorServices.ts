import type { ServicePriceUnit } from "@/types/database";
import { isValidUuid } from "./vendorAuth";

export type ServiceValidationErrorKey =
  | "requiredField"
  | "invalidServiceTitle"
  | "descriptionTooLong"
  | "invalidPrice"
  | "invalidPriceRange"
  | "invalidPriceUnit";

export type VendorServiceInput = {
  categoryId?: string | null;
  titleEn: string;
  titleKn: string;
  description: string;
  priceMin: string | number;
  priceMax?: string | number | null;
  priceUnit: ServicePriceUnit;
  photoPath?: string | null;
  homeVisitAvailable?: boolean;
  isActive?: boolean;
};

export type SanitizedVendorServiceInput = {
  categoryId: string | null;
  titleEn: string;
  titleKn: string;
  description: string;
  priceMin: number;
  priceMax: number | null;
  priceUnit: ServicePriceUnit;
  photoPath: string | null;
  homeVisitAvailable: boolean;
  isActive: boolean;
};

export type VendorProductInput = {
  categoryId?: string | null;
  titleEn: string;
  titleKn: string;
  description: string;
  price: string | number;
  photoPath?: string | null;
  isAvailable?: boolean;
};

export type SanitizedVendorProductInput = {
  categoryId: string | null;
  titleEn: string;
  titleKn: string;
  description: string;
  price: number;
  photoPath: string | null;
  isAvailable: boolean;
};

const VALID_UNITS = new Set<ServicePriceUnit>([
  "fixed",
  "starting_from",
  "per_hour",
  "per_visit",
]);

function sanitizePhotoPath(rawPath: string | null | undefined): string | null {
  const clean = String(rawPath ?? "").trim();
  if (!clean || clean.length > 300) return null;
  return clean;
}

export function validateVendorServiceInput(raw: Partial<VendorServiceInput>): {
  fieldErrors: Partial<Record<keyof VendorServiceInput, ServiceValidationErrorKey>>;
  sanitized?: SanitizedVendorServiceInput;
} {
  const fieldErrors: Partial<
    Record<keyof VendorServiceInput, ServiceValidationErrorKey>
  > = {};

  const titleEn = String(raw.titleEn ?? "").trim();
  const titleKn = String(raw.titleKn ?? "").trim();
  const description = String(raw.description ?? "").trim();

  if (!titleEn) {
    fieldErrors.titleEn = "requiredField";
  } else if (titleEn.length < 2 || titleEn.length > 100) {
    fieldErrors.titleEn = "invalidServiceTitle";
  }

  if (titleKn.length > 100) {
    fieldErrors.titleKn = "invalidServiceTitle";
  }

  if (description.length > 300) {
    fieldErrors.description = "descriptionTooLong";
  }

  const rawMin = String(raw.priceMin ?? "").trim();
  const priceMin = rawMin === "" ? NaN : Number(rawMin);
  if (!Number.isFinite(priceMin) || priceMin < 0 || priceMin > 1000000) {
    fieldErrors.priceMin = rawMin === "" ? "requiredField" : "invalidPrice";
  }

  const rawMax =
    raw.priceMax === null || raw.priceMax === undefined
      ? ""
      : String(raw.priceMax).trim();
  let priceMax: number | null = null;
  if (rawMax !== "") {
    const parsedMax = Number(rawMax);
    if (!Number.isFinite(parsedMax) || parsedMax < 0 || parsedMax > 1000000) {
      fieldErrors.priceMax = "invalidPrice";
    } else if (Number.isFinite(priceMin) && parsedMax < priceMin) {
      fieldErrors.priceMax = "invalidPriceRange";
    } else {
      priceMax = Math.round(parsedMax * 100) / 100;
    }
  }

  const unit = raw.priceUnit ?? "starting_from";
  if (!VALID_UNITS.has(unit)) {
    fieldErrors.priceUnit = "invalidPriceUnit";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const cleanCat =
    raw.categoryId && isValidUuid(String(raw.categoryId))
      ? String(raw.categoryId).trim()
      : null;

  return {
    fieldErrors: {},
    sanitized: {
      categoryId: cleanCat,
      titleEn,
      titleKn,
      description,
      priceMin: Math.round(priceMin * 100) / 100,
      priceMax,
      priceUnit: unit,
      photoPath: sanitizePhotoPath(raw.photoPath),
      homeVisitAvailable: Boolean(raw.homeVisitAvailable),
      isActive: raw.isActive ?? true,
    },
  };
}

export function validateVendorProductInput(raw: Partial<VendorProductInput>): {
  fieldErrors: Partial<Record<keyof VendorProductInput, ServiceValidationErrorKey>>;
  sanitized?: SanitizedVendorProductInput;
} {
  const fieldErrors: Partial<
    Record<keyof VendorProductInput, ServiceValidationErrorKey>
  > = {};

  const titleEn = String(raw.titleEn ?? "").trim();
  const titleKn = String(raw.titleKn ?? "").trim();
  const description = String(raw.description ?? "").trim();

  if (!titleEn) {
    fieldErrors.titleEn = "requiredField";
  } else if (titleEn.length < 2 || titleEn.length > 100) {
    fieldErrors.titleEn = "invalidServiceTitle";
  }

  if (titleKn.length > 100) {
    fieldErrors.titleKn = "invalidServiceTitle";
  }

  if (description.length > 300) {
    fieldErrors.description = "descriptionTooLong";
  }

  const rawPrice = String(raw.price ?? "").trim();
  const price = rawPrice === "" ? NaN : Number(rawPrice);
  if (!Number.isFinite(price) || price < 0 || price > 1000000) {
    fieldErrors.price = rawPrice === "" ? "requiredField" : "invalidPrice";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const cleanCat =
    raw.categoryId && isValidUuid(String(raw.categoryId))
      ? String(raw.categoryId).trim()
      : null;

  return {
    fieldErrors: {},
    sanitized: {
      categoryId: cleanCat,
      titleEn,
      titleKn,
      description,
      price: Math.round(price * 100) / 100,
      photoPath: sanitizePhotoPath(raw.photoPath),
      isAvailable: raw.isAvailable ?? true,
    },
  };
}
