import type { Metadata } from "next";
import { Suspense } from "react";
import { LearningCentreView } from "@/components/learning/LearningCentreView";
import { getActiveLearningResources } from "@/lib/supabase/learningResources";

export const metadata: Metadata = {
  title: "Learning Centre | Seva Mitra",
  description:
    "Bilingual English and Kannada digital literacy guides, WhatsApp Business communication tips, QR code instructions, rate-card templates, and official videos.",
};

async function LearningCentreLoader() {
  const dbResources = await getActiveLearningResources();
  return <LearningCentreView dbResources={dbResources} />;
}

export default function LearningCentrePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 text-sm text-[#4F544E]">
          Loading...
        </div>
      }
    >
      <LearningCentreLoader />
    </Suspense>
  );
}
