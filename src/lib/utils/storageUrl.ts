/**
 * Resolves a stored image path inside Supabase Storage ("vendor-photos" bucket)
 * or an already-qualified HTTPS URL into a renderable URL without exposing secrets.
 */
export function resolveVendorPhotoUrl(
  pathOrUrl: string | null | undefined
): string | null {
  if (!pathOrUrl) return null;
  const clean = pathOrUrl.trim();
  if (!clean) return null;

  if (clean.startsWith("https://") || clean.startsWith("http://")) {
    return clean;
  }

  const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");

  if (!baseUrl) return null;

  const trimmedPath = clean.replace(/^\/+/, "");
  return `${baseUrl}/storage/v1/object/public/vendor-photos/${trimmedPath}`;
}
