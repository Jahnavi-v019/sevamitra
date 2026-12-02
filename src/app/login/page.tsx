import { Suspense } from "react";
import { VendorLoginForm } from "@/components/auth/VendorLoginForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <VendorLoginForm />
    </Suspense>
  );
}
