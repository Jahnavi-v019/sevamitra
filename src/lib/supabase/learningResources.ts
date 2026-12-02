import { createClient } from "@/lib/supabase/server";
import type { LearningResourceRow } from "@/types/database";

/**
 * Fetches active educational PDFs and explainer videos from public.learning_resources.
 * Falls back cleanly to an empty list if Supabase env vars are missing or offline.
 */
export async function getActiveLearningResources(): Promise<
  LearningResourceRow[]
> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("learning_resources")
      .select(
        "id, resource_type, topic, language, title_en, title_kn, description_en, description_kn, resource_url, is_active, sort_order, created_at, updated_at"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    return data;
  } catch {
    return [];
  }
}
