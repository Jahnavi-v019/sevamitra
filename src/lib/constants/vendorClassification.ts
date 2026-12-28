import type { VendorType } from "@/types/database";

export type CategoryGroup = VendorType;

const STREET_VENDOR_CATEGORY_SLUGS = new Set([
  "fruits-vegetables",
  "street-food-beverages",
  "flowers-puja",
  "street-garments-goods",
  "home-decor-handicrafts",
]);

const SERVICE_PROVIDER_CATEGORY_SLUGS = new Set([
  "plumber",
  "electrician",
  "cobbler",
  "tailor",
  "carpenter",
  "bicycle-repair",
  "home-appliance-repair",
  "cleaning-services",
  "laundry-ironing",
  "mobile-electronics",
  "printing-stationery",
  "gardening-plant-care",
]);

export function getCategoryGroupBySlug(
  slug: string,
  explicitGroup?: CategoryGroup | null
): CategoryGroup {
  if (explicitGroup === "street_vendor" || explicitGroup === "service_provider") {
    return explicitGroup;
  }
  const clean = slug.trim().toLowerCase();
  if (STREET_VENDOR_CATEGORY_SLUGS.has(clean)) {
    return "street_vendor";
  }
  if (SERVICE_PROVIDER_CATEGORY_SLUGS.has(clean)) {
    return "service_provider";
  }
  return "street_vendor";
}

export function resolveVendorType(params: {
  explicitVendorType?: VendorType | null;
  primaryCategorySlug?: string | null;
  productsCount?: number;
  servicesCount?: number;
}): VendorType {
  if (
    params.explicitVendorType === "street_vendor" ||
    params.explicitVendorType === "service_provider"
  ) {
    return params.explicitVendorType;
  }

  const slug = (params.primaryCategorySlug ?? "").trim().toLowerCase();
  if (STREET_VENDOR_CATEGORY_SLUGS.has(slug)) {
    return "street_vendor";
  }
  if (SERVICE_PROVIDER_CATEGORY_SLUGS.has(slug)) {
    return "service_provider";
  }

  if ((params.productsCount ?? 0) > 0 && (params.servicesCount ?? 0) === 0) {
    return "street_vendor";
  }
  if ((params.servicesCount ?? 0) > 0 && (params.productsCount ?? 0) === 0) {
    return "service_provider";
  }

  return "street_vendor";
}
