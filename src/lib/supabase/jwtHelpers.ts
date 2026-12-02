/**
 * Extracts the `amr` (Authentication Methods References) claim from a Supabase
 * access token payload AFTER Supabase has already verified the session.
 * Used strictly for routing recovery sessions to /reset-password.
 */
export function isRecoveryAccessToken(accessToken: string | undefined | null): boolean {
  if (!accessToken) return false;
  const parts = accessToken.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json) as {
      amr?: Array<{ method?: string }>;
    };
    return Array.isArray(payload.amr)
      ? payload.amr.some((entry) => entry?.method === "recovery")
      : false;
  } catch {
    return false;
  }
}
