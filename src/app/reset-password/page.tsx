import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { createClient } from "@/lib/supabase/server";

export type ResetLinkErrorCode =
  | "verifier_missing"
  | "otp_expired"
  | "invalid_link";

interface ResetPasswordPageProps {
  searchParams: Promise<{
    code?: string;
    token_hash?: string;
    type?: string;
    error?: string;
    error_code?: string;
  }>;
}

function normalizeResetError(
  error?: string,
  errorCode?: string
): ResetLinkErrorCode | null {
  if (!error && !errorCode) return null;
  if (error === "verifier_missing") return "verifier_missing";
  if (error === "otp_expired" || errorCode === "otp_expired") {
    return "otp_expired";
  }
  return "invalid_link";
}

async function ResetPasswordLoader({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;

  // If Supabase routed directly to /reset-password with PKCE code or token_hash,
  // forward to /auth/callback so session cookies are exchanged in a Route Handler.
  if (params.code) {
    redirect(
      `/auth/callback?code=${encodeURIComponent(params.code)}&next=/reset-password`
    );
  }
  if (params.token_hash && params.type) {
    redirect(
      `/auth/callback?token_hash=${encodeURIComponent(params.token_hash)}&type=${encodeURIComponent(params.type)}&next=/reset-password`
    );
  }

  const normalizedError = normalizeResetError(params.error, params.error_code);
  if (normalizedError) {
    return (
      <ResetPasswordForm
        initialHasValidSession={false}
        initialErrorCode={normalizedError}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  return (
    <ResetPasswordForm
      initialHasValidSession={Boolean(user && !error)}
      initialErrorCode={null}
    />
  );
}

export default function ResetPasswordPage(props: ResetPasswordPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <ResetPasswordLoader searchParams={props.searchParams} />
    </Suspense>
  );
}
