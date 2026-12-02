import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicVendorProfileView } from "@/components/vendors/PublicVendorProfileView";
import { fetchPublicVendorByIdOrSlug } from "@/lib/supabase/publicVendors";

interface VendorProfilePageProps {
  params: Promise<{
    id: string;
  }>;
}

async function VendorProfileLoader({ params }: VendorProfilePageProps) {
  const { id } = await params;
  const vendor = await fetchPublicVendorByIdOrSlug(id);

  if (!vendor) {
    notFound();
  }

  return <PublicVendorProfileView vendor={vendor} />;
}

export default function VendorProfilePage(props: VendorProfilePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <VendorProfileLoader params={props.params} />
    </Suspense>
  );
}
