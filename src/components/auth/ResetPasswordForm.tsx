"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { ResetLinkErrorCode } from "@/app/reset-password/page";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { createClient } from "@/lib/supabase/client";

function subscribeHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function getHashErrorCodeSnapshot(): ResetLinkErrorCode | null {
  const raw = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : "";
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const error = params.get("error");
  const errorCode = params.get("error_code");
  if (!error && !errorCode) return null;
  if (errorCode === "otp_expired") return "otp_expired";
  return "invalid_link";
}

function getHashErrorServerSnapshot(): ResetLinkErrorCode | null {
  return null;
}

interface ResetPasswordFormProps {
  initialHasValidSession: boolean;
  initialErrorCode: ResetLinkErrorCode | null;
}

export function ResetPasswordForm({
  initialHasValidSession,
  initialErrorCode,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const hashErrorCode = useSyncExternalStore(
    subscribeHash,
    getHashErrorCodeSnapshot,
    getHashErrorServerSnapshot
  );

  const [hasValidSession, setHasValidSession] = useState(
    initialHasValidSession && !initialErrorCode
  );
  const [runtimeErrorCode, setRuntimeErrorCode] =
    useState<ResetLinkErrorCode | null>(initialErrorCode);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatedSuccess, setUpdatedSuccess] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    // Support implicit-flow hash recovery tokens if Supabase ever delivers them
    const rawHash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : "";
    if (rawHash) {
      const hashParams = new URLSearchParams(rawHash);
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      if (accessToken && refreshToken) {
        supabase.auth
          .setSession({ access_token: accessToken, refresh_token: refreshToken })
          .then(({ data, error }) => {
            if (!error && data.session) {
              setHasValidSession(true);
              setRuntimeErrorCode(null);
              window.history.replaceState(null, "", "/reset-password");
            } else {
              setRuntimeErrorCode("invalid_link");
              setHasValidSession(false);
            }
          });
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setHasValidSession(true);
        setRuntimeErrorCode(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setConfirmError(null);
    setServerError(null);

    let hasError = false;
    if (!newPassword) {
      setPasswordError(t.errors.requiredField);
      hasError = true;
    } else if (newPassword.length < 8) {
      setPasswordError(t.errors.passwordTooShort);
      hasError = true;
    }

    if (!confirmPassword) {
      setConfirmError(t.errors.requiredField);
      hasError = true;
    } else if (newPassword !== confirmPassword) {
      setConfirmError(t.errors.passwordsDoNotMatch);
      hasError = true;
    }

    if (hasError) return;

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("same password") || msg.includes("different from")) {
          setServerError(t.errors.samePassword);
        } else if (
          msg.includes("session") ||
          msg.includes("expired") ||
          error.status === 401 ||
          error.status === 403
        ) {
          setRuntimeErrorCode("otp_expired");
          setHasValidSession(false);
        } else if (error.status === 429) {
          setServerError(t.errors.rateLimited);
        } else {
          setServerError(`${t.errors.generic} (${error.message})`);
        }
        return;
      }

      // Sign out of the temporary recovery session so Vendor Login opens cleanly
      await supabase.auth.signOut();
      setUpdatedSuccess(true);
      router.refresh();
    } catch {
      setServerError(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (updatedSuccess) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-md border border-[#16422F]/35 bg-white p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-wider text-[#16422F]">
            {t.auth.resetEyebrow}
          </p>
          <div
            role="status"
            className="mt-4 rounded-md border border-[#16422F]/30 bg-[#E8F0EC] px-4 py-3 text-sm font-semibold leading-relaxed text-[#16422F]"
          >
            {t.auth.passwordUpdatedSuccess}
          </div>
          <Link
            href="/login"
            className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#16422F] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022]"
          >
            {t.auth.goToVendorLogin}
          </Link>
        </div>
      </div>
    );
  }

  const effectiveErrorCode = hashErrorCode ?? runtimeErrorCode;

  if (effectiveErrorCode || !hasValidSession) {
    const errorTitle =
      effectiveErrorCode === "verifier_missing"
        ? t.auth.resetErrorVerifierMissingTitle
        : effectiveErrorCode === "otp_expired"
          ? t.auth.resetErrorOtpExpiredTitle
          : effectiveErrorCode === "invalid_link"
            ? t.auth.resetErrorInvalidLinkTitle
            : t.auth.resetInvalidTitle;

    const errorDesc =
      effectiveErrorCode === "verifier_missing"
        ? t.auth.resetErrorVerifierMissingDesc
        : effectiveErrorCode === "otp_expired"
          ? t.auth.resetErrorOtpExpiredDesc
          : effectiveErrorCode === "invalid_link"
            ? t.auth.resetErrorInvalidLinkDesc
            : t.auth.resetInvalidDesc;

    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-md border border-[#DED8CC] bg-white p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
            {t.auth.resetEyebrow}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-[#1A1D1B]">
            {errorTitle}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#4F544E]">
            {errorDesc}
          </p>

          <div className="mt-6 space-y-3">
            <Link
              href="/forgot-password"
              className="inline-flex w-full items-center justify-center rounded-md bg-[#16422F] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022]"
            >
              {t.auth.requestNewResetLink}
            </Link>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-5 py-2.5 text-sm font-semibold text-[#1A1D1B] transition-colors hover:bg-[#F2EFE8]"
            >
              {t.auth.backToLogin}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
          {t.auth.resetEyebrow}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#1A1D1B]">
          {t.auth.resetTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
          {t.auth.resetSubtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-md border border-[#DED8CC] bg-white p-5 sm:p-7"
      >
        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {serverError}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label
              htmlFor="reset-new-password"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.newPassword}
            </label>
            <div className="relative mt-1.5">
              <input
                id="reset-new-password"
                name="newPassword"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (passwordError) setPasswordError(null);
                }}
                placeholder={t.auth.newPasswordPlaceholder}
                className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#1A1D1B]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                aria-label={
                  showNewPassword ? t.auth.hidePassword : t.auth.showPassword
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#4F544E] hover:text-[#1A1D1B] cursor-pointer"
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {passwordError && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {passwordError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.confirmNewPassword}
            </label>
            <div className="relative mt-1.5">
              <input
                id="reset-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmError) setConfirmError(null);
                }}
                placeholder={t.auth.confirmNewPasswordPlaceholder}
                className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#1A1D1B]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={
                  showConfirmPassword
                    ? t.auth.hidePassword
                    : t.auth.showPassword
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#4F544E] hover:text-[#1A1D1B] cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {confirmError && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {confirmError}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#16422F] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting
            ? t.auth.updatingPasswordBtn
            : t.auth.updatePasswordBtn}
        </button>

        <p className="mt-5 border-t border-[#DED8CC] pt-4 text-center text-sm">
          <Link
            href="/login"
            className="font-semibold text-[#16422F] hover:underline"
          >
            {t.auth.backToLogin}
          </Link>
        </p>
      </form>
    </div>
  );
}
