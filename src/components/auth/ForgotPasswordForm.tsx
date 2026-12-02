"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/validators/vendorAuth";

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setServerError(null);
    setSent(false);

    if (!email.trim()) {
      setEmailError(t.errors.requiredField);
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError(t.errors.invalidEmail);
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/auth/callback`,
        }
      );

      if (error) {
        setServerError(
          error.status === 429
            ? t.errors.rateLimited
            : `${t.errors.generic} (${error.message})`
        );
        return;
      }

      setSent(true);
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
          {t.auth.forgotTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
          {t.auth.forgotSubtitle}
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

        {sent && (
          <div
            role="status"
            className="mb-5 rounded-md border border-[#16422F]/30 bg-[#E8F0EC] px-4 py-3 text-sm font-semibold text-[#16422F]"
          >
            {t.auth.resetSent}
          </div>
        )}

        <div>
          <label
            htmlFor="forgot-email"
            className="block text-sm font-semibold text-[#1A1D1B]"
          >
            {t.auth.fields.email}
          </label>
          <input
            id="forgot-email"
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

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-5 inline-flex w-full items-center justify-center rounded-md bg-[#16422F] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
        >
          {t.auth.sendResetLink}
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
