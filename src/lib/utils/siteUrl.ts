/**
 * Resolves the deployment-safe base URL for shareable vendor profile links
 * and QR codes. Uses the live browser origin when available (so production
 * deployments automatically use their HTTPS domain), falling back to
 * NEXT_PUBLIC_SITE_URL.
 */
export function resolvePublicProfileUrl(vendorIdOrSlug: string): string {
  const cleanSlug = encodeURIComponent(vendorIdOrSlug.trim());
  const configuredSite = (process.env.NEXT_PUBLIC_SITE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");

  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = window.location.origin.replace(/\/+$/, "");
    // Prefer configured public HTTPS site URL if running on localhost while
    // NEXT_PUBLIC_SITE_URL was already updated to a production domain.
    if (
      configuredSite &&
      configuredSite.startsWith("https://") &&
      origin.includes("localhost")
    ) {
      return `${configuredSite}/vendors/${cleanSlug}`;
    }
    return `${origin}/vendors/${cleanSlug}`;
  }

  if (configuredSite) {
    return `${configuredSite}/vendors/${cleanSlug}`;
  }

  return `/vendors/${cleanSlug}`;
}
