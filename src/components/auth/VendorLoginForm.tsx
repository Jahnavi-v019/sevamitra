"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/validators/vendorAuth";

export function VendorLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const urlError = searchParams.get("error");
  const callbackErrorMessage =
    urlError === "verifier_missing"
      ? t.auth.resetErrorVerifierMissingDesc
      : urlError === "otp_expired"
        ? t.auth.resetErrorOtpExpiredDesc
        : urlError === "invalid_link" || urlError === "auth_callback_failed"
          ? t.errors.authCallbackFailed
          : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setPasswordError(null);
    setServerError(null);

    let hasError = false;
    if (!email.trim()) {
      setEmailError(t.errors.requiredField);
      hasError = true;
    } else if (!isValidEmail(email)) {
      setEmailError(t.errors.invalidEmail);
      hasError = true;
    }

    if (!password) {
      setPasswordError(t.errors.requiredField);
      hasError = true;
    }

    if (hasError) return;

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("email not confirmed")) {
          setServerError(t.errors.emailNotConfirmed);
        } else if (msg.includes("invalid login credentials")) {
          setServerError(t.errors.invalidCredentials);
        } else if (msg.includes("banned")) {
          setServerError(t.errors.accountDisabled);
        } else if (msg.includes("rate limit") || error.status === 429) {
          setServerError(t.errors.rateLimited);
        } else {
          setServerError(`${t.errors.generic} (${error.message})`);
        }
        return;
      }

      let isAdmin = false;
      let isActive = true;

      if (authData.user) {
        const { data: profile } = await supabase
          .from("users")
          .select("role, is_active")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (profile) {
          isAdmin = profile.role === "admin";
          isActive = profile.is_active;
        }
      }

      if (!isActive) {
        await supabase.auth.signOut();
        setServerError(t.errors.accountDisabled);
        return;
      }

      const redirectTo = searchParams.get("redirectTo");
      let safeTarget =
        redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : "";

      if (!safeTarget) {
        safeTarget = isAdmin ? "/admin" : "/vendor/dashboard";
      } else if (safeTarget === "/vendor/dashboard" && isAdmin) {
        safeTarget = "/admin";
      } else if (safeTarget.startsWith("/admin") && !isAdmin) {
        safeTarget = "/vendor/dashboard";
      }

      router.push(safeTarget);
      router.refresh();
    } catch {
      setServerError(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
          {t.auth.loginEyebrow}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#1A1D1B]">
          {t.auth.loginTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
          {t.auth.loginSubtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-md border border-[#DED8CC] bg-white p-5 sm:p-7"
      >
        {(serverError || callbackErrorMessage) && (
          <div
            role="alert"
            className="mb-5 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {serverError || callbackErrorMessage}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-semibold text-[#1A1D1B]"
            >
              {t.auth.fields.email}
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder={t.auth.fields.emailPlaceholder}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B]"
            />
            {emailError && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {emailError}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#1A1D1B]"
              >
                {t.auth.fields.password}
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#8C4A27] hover:underline"
              >
                {t.auth.forgotPasswordLink}
              </Link>
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError(null);
                }}
                placeholder={t.auth.fields.loginPasswordPlaceholder}
                className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#1A1D1B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword ? t.auth.hidePassword : t.auth.showPassword
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#4F544E] hover:text-[#1A1D1B] cursor-pointer"
              >
                {showPassword ? (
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
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#16422F] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? t.auth.submittingLogin : t.auth.submitLogin}
        </button>

        <p className="mt-5 border-t border-[#DED8CC] pt-4 text-center text-sm text-[#4F544E]">
          {t.auth.noAccountYet}{" "}
          <Link
            href="/register"
            className="font-semibold text-[#16422F] hover:underline"
          >
            {t.auth.createVendorAccount}
          </Link>
        </p>

        <p className="mt-2.5 text-center text-xs text-[#4F544E]">
          {t.auth.areYouAdmin}{" "}
          <Link
            href="/admin/login"
            className="font-semibold text-[#8C4A27] hover:underline"
          >
            {t.auth.adminLoginLink}
          </Link>
        </p>
      </form>
    </div>
  );
}
