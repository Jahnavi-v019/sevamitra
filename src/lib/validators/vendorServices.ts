import type { ServicePriceUnit } from "@/types/database";

export type ServiceValidationErrorKey =
  | "requiredField"
  | "invalidServiceTitle"
  | "descriptionTooLong"
  | "invalidPrice"
  | "invalidPriceRange"
  | "invalidPriceUnit";

export type VendorServiceInput = {
  titleEn: string;
  titleKn: string;
  description: string;
  priceMin: string | number;
  priceMax?: string | number | null;
  priceUnit: ServicePriceUnit;
  isActive?: boolean;
};

export type SanitizedVendorServiceInput = {
  titleEn: string;
  titleKn: string;
  description: string;
  priceMin: number;
  priceMax: number | null;
  priceUnit: ServicePriceUnit;
  isActive: boolean;
};

const VALID_UNITS = new Set<ServicePriceUnit>([
  "fixed",
  "starting_from",
  "per_hour",
  "per_visit",
]);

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

  return {
    fieldErrors: {},
    sanitized: {
      titleEn,
      titleKn,
      description,
      priceMin: Math.round(priceMin * 100) / 100,
      priceMax,
      priceUnit: unit,
      isActive: raw.isActive ?? true,
    },
  };
}
