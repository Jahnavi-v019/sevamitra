import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/auth/AdminLoginForm";

export const metadata: Metadata = {
  title: "Administrator Login | Seva Mitra",
  description:
    "Restricted Seva Mitra administrator login portal for verifying and managing vendor profiles.",
};

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
