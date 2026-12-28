import { Suspense } from "react";
import { HomeShell } from "@/components/home/HomeShell";
import { getActiveCategories } from "@/lib/supabase/categories";

async function HomePageLoader() {
  const categories = await getActiveCategories();
  return <HomeShell categories={categories} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeShell categories={[]} />}>
      <HomePageLoader />
    </Suspense>
  );
}
