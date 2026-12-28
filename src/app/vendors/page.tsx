import { Suspense } from "react";
import { VendorDirectoryView } from "@/components/vendors/VendorDirectoryView";
import { fetchPublicDirectoryData } from "@/lib/supabase/publicVendors";

interface VendorsPageProps {
  searchParams: Promise<{
    category?: string;
    locality?: string;
    q?: string;
    type?: string;
  }>;
}

async function VendorsDirectoryLoader({ searchParams }: VendorsPageProps) {
  const params = await searchParams;
  const categorySlug = (params.category ?? "").trim().toLowerCase();
  const locality = (params.locality ?? "").trim();
  const query = (params.q ?? "").trim();
  const rawType = (params.type ?? "").trim().toLowerCase();
  const initialVendorType =
    rawType === "street_vendor" || rawType === "service_provider"
      ? rawType
      : "all";

  const data = await fetchPublicDirectoryData({
    categorySlug,
    locality,
    query,
  });

  return (
    <VendorDirectoryView
      key={`${categorySlug}|${locality}|${query}|${initialVendorType}`}
      categories={data.categories}
      vendors={data.vendors}
      initialCategorySlug={categorySlug}
      initialLocality={locality}
      initialQuery={query}
      initialVendorType={initialVendorType}
      loadError={data.error}
    />
  );
}

export default function VendorsPage(props: VendorsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <VendorsDirectoryLoader searchParams={props.searchParams} />
    </Suspense>
  );
}
