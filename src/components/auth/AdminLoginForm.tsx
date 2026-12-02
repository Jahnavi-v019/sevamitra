"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/validators/vendorAuth";

export function AdminLoginForm() {
  const router = useRouter();
  const { t } = useTranslation();
  const al = t.auth.adminLogin;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isVendorDenied, setIsVendorDenied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setPasswordError(null);
    setServerError(null);
    setIsVendorDenied(false);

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

      if (!authData.user) {
        setServerError(al.notAdminError);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("role, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        setServerError(al.notAdminError);
        return;
      }

      if (!profile.is_active) {
        await supabase.auth.signOut();
        setServerError(al.inactiveError);
        return;
      }

      if (profile.role !== "admin") {
        await supabase.auth.signOut();
        setIsVendorDenied(true);
        setServerError(al.vendorDeniedError);
        return;
      }

      router.push("/admin");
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
        <div className="inline-flex items-center gap-1.5 rounded-sm bg-[#E8F0EC] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#16422F]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{al.eyebrow}</span>
        </div>
        <h1 className="mt-2.5 font-display text-3xl font-bold text-[#1A1D1B]">
          {al.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
          {al.subtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="overflow-hidden rounded-md border border-[#DED8CC] bg-white"
      >
        <div className="flex h-1.5 w-full">
          <span className="w-3/4 bg-[#16422F]" />
          <span className="w-1/4 bg-[#8C4A27]" />
        </div>

        <div className="p-5 sm:p-7">
          {serverError && (
            <div
              role="alert"
              className="mb-5 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
            >
              <p>{serverError}</p>
              {isVendorDenied && (
                <p className="mt-2">
                  <Link
                    href="/login"
                    className="font-bold text-[#16422F] underline"
                  >
                    {al.goToVendorLogin}
                  </Link>
                </p>
              )}
            </div>
          )}

          <div className="mb-5 rounded-md border border-[#E6C9B8] bg-[#FBF4EF] px-3.5 py-2.5 text-xs leading-relaxed text-[#703619]">
            {al.restrictedNotice}
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-sm font-semibold text-[#1A1D1B]"
              >
                {t.auth.fields.email}
              </label>
              <input
                id="admin-login-email"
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
                className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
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
                  htmlFor="admin-login-password"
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
                  id="admin-login-password"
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
                  className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2.5 pr-10 pl-3.5 text-sm text-[#1A1D1B] focus:border-[#16422F] focus:bg-white focus:outline-none"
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
            {isSubmitting ? al.submittingButton : al.submitButton}
          </button>

          <p className="mt-5 border-t border-[#DED8CC] pt-4 text-center text-sm text-[#4F544E]">
            {al.areYouVendor}{" "}
            <Link
              href="/login"
              className="font-semibold text-[#16422F] hover:underline"
            >
              {al.goToVendorLogin}
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
