import { Suspense } from "react";
import { VendorRegisterForm } from "@/components/auth/VendorRegisterForm";
import { getActiveCategories } from "@/lib/supabase/categories";

async function RegisterContent() {
  const categories = await getActiveCategories();
  return <VendorRegisterForm categories={categories} />;
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
