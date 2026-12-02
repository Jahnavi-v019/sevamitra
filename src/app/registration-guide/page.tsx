import type { Metadata } from "next";
import { RegistrationGuideView } from "@/components/guides/RegistrationGuideView";

export const metadata: Metadata = {
  title: "Government Registration Guide | Seva Mitra",
  description:
    "Plain-language guide to official street vendor registration, document preparation checklist, and verified Indian and Karnataka government portals.",
};

export default function RegistrationGuidePage() {
  return <RegistrationGuideView />;
}
